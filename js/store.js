/* ============================================
   STORE — localStorage Data Layer
   ============================================ */

const Store = {
  KEYS: {
    CONFIG: 'parkease_config',
    SLOTS: 'parkease_slots',
    TICKETS: 'parkease_tickets'
  },

  /* ---- Default Configuration ---- */
  DEFAULT_CONFIG: {
    slotCounts: {
      bike: 50,
      car: 100,
      suv: 30,
      ev: 20
    },
    rates: {
      bike: 20,
      car: 40,
      suv: 60,
      ev: 50
    },
    evChargingFee: 30,       // per hour surcharge
    vipMultiplier: 2,        // 2x regular rate
    lostTicketPenalty: 500,  // flat penalty
    floors: 3,
    vipSlotsPerType: {       // how many slots per type are reserved VIP
      bike: 5,
      car: 10,
      suv: 5,
      ev: 3
    }
  },

  /* ---- Initialization ---- */
  init() {
    if (!this.getConfig()) {
      this.saveConfig(this.DEFAULT_CONFIG);
    }
    if (!this.getSlots()) {
      this.initializeSlots();
    }
    if (!this.getTickets()) {
      this.saveTickets([]);
    }
  },

  /**
   * Initialize all parking slots based on config
   */
  initializeSlots() {
    const config = this.getConfig();
    const slots = [];
    const types = ['bike', 'car', 'suv', 'ev'];
    const floors = config.floors || 3;

    types.forEach(type => {
      const total = config.slotCounts[type];
      const vipCount = config.vipSlotsPerType[type] || 0;
      const perFloor = Math.ceil(total / floors);

      for (let i = 0; i < total; i++) {
        const floor = Math.floor(i / perFloor) + 1;
        const slotNumber = i + 1;
        const isVIP = slotNumber <= vipCount;

        slots.push({
          id: `${type.toUpperCase()}-${String(slotNumber).padStart(3, '0')}`,
          floor: Math.min(floor, floors),
          type: type,
          status: 'available', // available | occupied | reserved
          isVIP: isVIP,
          ticketId: null,
          vehicleNumber: null,
          entryTime: null
        });
      }
    });

    this.saveSlots(slots);
    return slots;
  },

  /* ---- CRUD: Config ---- */
  getConfig() {
    const data = localStorage.getItem(this.KEYS.CONFIG);
    return data ? JSON.parse(data) : null;
  },

  saveConfig(config) {
    localStorage.setItem(this.KEYS.CONFIG, JSON.stringify(config));
  },

  updateConfig(updates) {
    const config = this.getConfig();
    Object.assign(config, updates);
    this.saveConfig(config);
    return config;
  },

  /* ---- CRUD: Slots ---- */
  getSlots() {
    const data = localStorage.getItem(this.KEYS.SLOTS);
    return data ? JSON.parse(data) : null;
  },

  saveSlots(slots) {
    localStorage.setItem(this.KEYS.SLOTS, JSON.stringify(slots));
  },

  getSlotById(slotId) {
    const slots = this.getSlots();
    return slots.find(s => s.id === slotId);
  },

  updateSlot(slotId, updates) {
    const slots = this.getSlots();
    const index = slots.findIndex(s => s.id === slotId);
    if (index !== -1) {
      Object.assign(slots[index], updates);
      this.saveSlots(slots);
      return slots[index];
    }
    return null;
  },

  /* ---- CRUD: Tickets ---- */
  getTickets() {
    const data = localStorage.getItem(this.KEYS.TICKETS);
    return data ? JSON.parse(data) : null;
  },

  saveTickets(tickets) {
    localStorage.setItem(this.KEYS.TICKETS, JSON.stringify(tickets));
  },

  getTicketById(ticketId) {
    const tickets = this.getTickets();
    return tickets.find(t => t.id === ticketId);
  },

  addTicket(ticket) {
    const tickets = this.getTickets();
    tickets.push(ticket);
    this.saveTickets(tickets);
    return ticket;
  },

  updateTicket(ticketId, updates) {
    const tickets = this.getTickets();
    const index = tickets.findIndex(t => t.id === ticketId);
    if (index !== -1) {
      Object.assign(tickets[index], updates);
      this.saveTickets(tickets);
      return tickets[index];
    }
    return null;
  },

  /* ---- Queries ---- */

  /**
   * Get available slots for a vehicle type, optionally VIP-only
   */
  getAvailableSlots(vehicleType, vipOnly = false) {
    const slots = this.getSlots();
    return slots.filter(s =>
      s.type === vehicleType &&
      s.status === 'available' &&
      (!vipOnly || s.isVIP)
    );
  },

  /**
   * Get all occupied slots
   */
  getOccupiedSlots() {
    const slots = this.getSlots();
    return slots.filter(s => s.status === 'occupied');
  },

  /**
   * Get active (open) tickets
   */
  getActiveTickets() {
    const tickets = this.getTickets();
    return tickets.filter(t => t.status === 'active');
  },

  /**
   * Get closed tickets (history)
   */
  getClosedTickets() {
    const tickets = this.getTickets();
    return tickets.filter(t => t.status === 'closed');
  },

  /**
   * Find active ticket by vehicle number
   */
  findTicketByVehicle(vehicleNumber) {
    const tickets = this.getTickets();
    const normalized = vehicleNumber.replace(/\s/g, '').toUpperCase();
    return tickets.find(t =>
      t.status === 'active' &&
      t.vehicleNumber.replace(/\s/g, '').toUpperCase() === normalized
    );
  },

  /**
   * Get slots grouped by floor and type
   */
  getSlotsByFloor(floor) {
    const slots = this.getSlots();
    return slots.filter(s => s.floor === floor);
  },

  /**
   * Get occupancy statistics
   */
  getStats() {
    const slots = this.getSlots();
    const tickets = this.getTickets();
    const config = this.getConfig();
    const today = Utils.getStartOfToday();

    const totalSlots = slots.length;
    const occupiedSlots = slots.filter(s => s.status === 'occupied').length;
    const availableSlots = totalSlots - occupiedSlots;

    // Per-type stats
    const types = ['bike', 'car', 'suv', 'ev'];
    const perType = {};
    types.forEach(type => {
      const typeSlots = slots.filter(s => s.type === type);
      const typeOccupied = typeSlots.filter(s => s.status === 'occupied').length;
      perType[type] = {
        total: typeSlots.length,
        occupied: typeOccupied,
        available: typeSlots.length - typeOccupied,
        percentage: typeSlots.length > 0 ? Math.round((typeOccupied / typeSlots.length) * 100) : 0
      };
    });

    // Today's stats
    const todayTickets = tickets.filter(t => new Date(t.entryTime).getTime() >= today);
    const todayRevenue = todayTickets
      .filter(t => t.status === 'closed' && t.amount)
      .reduce((sum, t) => sum + t.amount, 0);
    const todayEntries = todayTickets.length;
    const todayExits = todayTickets.filter(t => t.status === 'closed').length;

    // Total revenue
    const totalRevenue = tickets
      .filter(t => t.status === 'closed' && t.amount)
      .reduce((sum, t) => sum + t.amount, 0);

    // EV charging active
    const evCharging = slots.filter(s => s.type === 'ev' && s.status === 'occupied').length;

    // VIP occupied
    const vipOccupied = slots.filter(s => s.isVIP && s.status === 'occupied').length;

    return {
      totalSlots,
      occupiedSlots,
      availableSlots,
      occupancyPercentage: totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0,
      perType,
      todayRevenue,
      todayEntries,
      todayExits,
      totalRevenue,
      evCharging,
      vipOccupied,
      activeTickets: tickets.filter(t => t.status === 'active').length
    };
  },

  /**
   * Get recent activity (last N entry/exit events)
   */
  getRecentActivity(limit = 15) {
    const tickets = this.getTickets();
    const activities = [];

    tickets.forEach(t => {
      activities.push({
        type: 'entry',
        ticketId: t.id,
        vehicleType: t.vehicleType,
        vehicleNumber: t.vehicleNumber,
        slotId: t.slotId,
        time: t.entryTime,
        isVIP: t.isVIP
      });

      if (t.status === 'closed' && t.exitTime) {
        activities.push({
          type: 'exit',
          ticketId: t.id,
          vehicleType: t.vehicleType,
          vehicleNumber: t.vehicleNumber,
          slotId: t.slotId,
          time: t.exitTime,
          amount: t.amount,
          isVIP: t.isVIP
        });
      }
    });

    // Sort newest first
    activities.sort((a, b) => new Date(b.time) - new Date(a.time));
    return activities.slice(0, limit);
  },

  /**
   * Get filtered history for reports
   */
  getHistory(filters = {}) {
    let tickets = this.getTickets().filter(t => t.status === 'closed');

    if (filters.vehicleType && filters.vehicleType !== 'all') {
      tickets = tickets.filter(t => t.vehicleType === filters.vehicleType);
    }

    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom).getTime();
      tickets = tickets.filter(t => new Date(t.entryTime).getTime() >= from);
    }

    if (filters.dateTo) {
      const to = new Date(filters.dateTo).setHours(23, 59, 59, 999);
      tickets = tickets.filter(t => new Date(t.entryTime).getTime() <= to);
    }

    if (filters.isVIP !== undefined && filters.isVIP !== 'all') {
      const vip = filters.isVIP === 'true' || filters.isVIP === true;
      tickets = tickets.filter(t => t.isVIP === vip);
    }

    // Sort newest first
    tickets.sort((a, b) => new Date(b.exitTime) - new Date(a.exitTime));

    return tickets;
  },

  /**
   * Reset all data
   */
  resetAll() {
    localStorage.removeItem(this.KEYS.CONFIG);
    localStorage.removeItem(this.KEYS.SLOTS);
    localStorage.removeItem(this.KEYS.TICKETS);
    this.init();
  }
};
