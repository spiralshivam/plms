/* ============================================
   PARKING — Core allocation & billing logic
   ============================================ */

const Parking = {
  /**
   * Allocate the nearest available slot for a vehicle type
   * @returns {Object|null} The allocated slot or null if full
   */
  allocateSlot(vehicleType, vehicleNumber, isVIP = false) {
    // For VIP: try VIP slots first, then fall back to regular
    let availableSlots;

    if (isVIP) {
      availableSlots = Store.getAvailableSlots(vehicleType, true);
      if (availableSlots.length === 0) {
        // Fall back to regular slots
        availableSlots = Store.getAvailableSlots(vehicleType, false);
      }
    } else {
      // Regular: only non-VIP slots first, then any
      const slots = Store.getSlots();
      availableSlots = slots.filter(s =>
        s.type === vehicleType &&
        s.status === 'available' &&
        !s.isVIP
      );
      if (availableSlots.length === 0) {
        // Try VIP slots if regular is full
        availableSlots = Store.getAvailableSlots(vehicleType, false);
      }
    }

    if (availableSlots.length === 0) return null;

    // Nearest = lowest ID (sorted by slot number)
    availableSlots.sort((a, b) => {
      const numA = parseInt(a.id.split('-')[1]);
      const numB = parseInt(b.id.split('-')[1]);
      return numA - numB;
    });

    const slot = availableSlots[0];
    const now = new Date().toISOString();
    const ticketId = 'TKT-' + Utils.generateId(8);

    // Update slot
    Store.updateSlot(slot.id, {
      status: 'occupied',
      ticketId: ticketId,
      vehicleNumber: vehicleNumber.toUpperCase(),
      entryTime: now
    });

    // Create ticket
    const ticket = {
      id: ticketId,
      vehicleType: vehicleType,
      vehicleNumber: vehicleNumber.toUpperCase(),
      slotId: slot.id,
      floor: slot.floor,
      entryTime: now,
      exitTime: null,
      duration: null,
      amount: null,
      status: 'active',
      isVIP: isVIP,
      isLost: false,
      evCharging: vehicleType === 'ev',
      billBreakdown: null
    };

    Store.addTicket(ticket);
    return { slot: { ...slot, status: 'occupied', ticketId }, ticket };
  },

  /**
   * Calculate the bill for a ticket
   */
  calculateBill(ticketId, exitTime = null) {
    const ticket = Store.getTicketById(ticketId);
    if (!ticket) return null;

    const config = Store.getConfig();
    const exit = exitTime || new Date().toISOString();
    const hours = Utils.getDurationHours(ticket.entryTime, exit);

    const baseRate = config.rates[ticket.vehicleType] || 40;
    let baseCost = hours * baseRate;

    // VIP multiplier
    let vipCost = 0;
    if (ticket.isVIP) {
      vipCost = baseCost * (config.vipMultiplier - 1);
    }

    // EV charging surcharge
    let evCost = 0;
    if (ticket.evCharging) {
      evCost = hours * config.evChargingFee;
    }

    // Lost ticket penalty
    let lostPenalty = 0;
    if (ticket.isLost) {
      lostPenalty = config.lostTicketPenalty;
    }

    const total = baseCost + vipCost + evCost + lostPenalty;

    return {
      ticketId: ticket.id,
      vehicleType: ticket.vehicleType,
      entryTime: ticket.entryTime,
      exitTime: exit,
      hours: hours,
      durationDisplay: Utils.formatDuration(new Date(exit) - new Date(ticket.entryTime)),
      baseRate: baseRate,
      baseCost: baseCost,
      isVIP: ticket.isVIP,
      vipCost: vipCost,
      evCharging: ticket.evCharging,
      evCost: evCost,
      isLost: ticket.isLost,
      lostPenalty: lostPenalty,
      total: total
    };
  },

  /**
   * Process exit: close ticket, free slot, return bill
   */
  processExit(ticketId) {
    const ticket = Store.getTicketById(ticketId);
    if (!ticket || ticket.status !== 'active') return null;

    const exitTime = new Date().toISOString();
    const bill = this.calculateBill(ticketId, exitTime);

    // Update ticket
    Store.updateTicket(ticketId, {
      exitTime: exitTime,
      duration: bill.hours,
      amount: bill.total,
      status: 'closed',
      billBreakdown: bill
    });

    // Free the slot
    Store.updateSlot(ticket.slotId, {
      status: 'available',
      ticketId: null,
      vehicleNumber: null,
      entryTime: null
    });

    return bill;
  },

  /**
   * Handle lost ticket scenario
   */
  handleLostTicket(vehicleNumber) {
    const ticket = Store.findTicketByVehicle(vehicleNumber);
    if (!ticket) return null;

    // Mark as lost
    Store.updateTicket(ticket.id, { isLost: true });

    // Calculate bill with penalty
    return {
      ticket: { ...ticket, isLost: true },
      bill: this.calculateBill(ticket.id)
    };
  },

  /**
   * Get availability summary for the entry page
   */
  getAvailabilitySummary() {
    const config = Store.getConfig();
    const types = ['bike', 'car', 'suv', 'ev'];
    const summary = {};

    types.forEach(type => {
      const available = Store.getAvailableSlots(type);
      const total = config.slotCounts[type];
      summary[type] = {
        available: available.length,
        total: total,
        rate: config.rates[type],
        isFull: available.length === 0
      };
    });

    return summary;
  }
};
