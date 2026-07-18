/* ============================================
   EXIT — Exit Gate UI Logic
   ============================================ */

const ExitPage = {
  currentStep: 1,
  currentTicketId: null,
  isLostTicket: false,
  currentBill: null,

  init() {
    this.bindEvents();
    this.resetForm();
  },

  bindEvents() {
    // Lookup ticket button
    document.getElementById('exit-lookup-btn')?.addEventListener('click', () => {
      this.lookupTicket();
    });

    // Ticket ID input — enter key
    document.getElementById('exit-ticket-id')?.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') this.lookupTicket();
    });

    // Lost ticket toggle
    document.getElementById('exit-lost-toggle')?.addEventListener('change', (e) => {
      this.isLostTicket = e.target.checked;
      const ticketIdGroup = document.getElementById('exit-ticket-group');
      const vehicleGroup = document.getElementById('exit-vehicle-group');

      if (this.isLostTicket) {
        ticketIdGroup.style.display = 'none';
        vehicleGroup.style.display = 'flex';
      } else {
        ticketIdGroup.style.display = 'flex';
        vehicleGroup.style.display = 'none';
      }
    });

    // Process payment button
    document.getElementById('exit-pay-btn')?.addEventListener('click', () => {
      this.processPayment();
    });

    // New exit button
    document.getElementById('exit-new-btn')?.addEventListener('click', () => {
      this.resetForm();
    });
  },

  lookupTicket() {
    if (this.isLostTicket) {
      this.lookupLostTicket();
      return;
    }

    const ticketId = document.getElementById('exit-ticket-id')?.value.trim().toUpperCase();
    if (!ticketId) {
      Utils.showToast('Please enter a ticket ID', 'warning');
      return;
    }

    const ticket = Store.getTicketById(ticketId);
    if (!ticket) {
      Utils.showToast('Ticket not found', 'error');
      return;
    }
    if (ticket.status === 'closed') {
      Utils.showToast('This ticket has already been processed', 'error');
      return;
    }

    this.currentTicketId = ticketId;
    this.showBill();
  },

  lookupLostTicket() {
    const vehicleNumber = document.getElementById('exit-vehicle-number')?.value.trim();
    if (!vehicleNumber) {
      Utils.showToast('Please enter the vehicle number', 'warning');
      return;
    }

    const result = Parking.handleLostTicket(vehicleNumber);
    if (!result) {
      Utils.showToast('No active ticket found for this vehicle', 'error');
      return;
    }

    this.currentTicketId = result.ticket.id;
    Utils.showToast('Vehicle found! Lost ticket penalty applied.', 'warning');
    this.showBill();
  },

  showBill() {
    const bill = Parking.calculateBill(this.currentTicketId);
    if (!bill) return;

    this.currentBill = bill;

    const container = document.getElementById('exit-bill-display');
    if (!container) return;

    container.innerHTML = `
      <div class="bill-card animate-fade-in-up">
        <div style="text-align:center;margin-bottom:var(--space-5)">
          <h3 style="font-size:var(--text-lg)">Bill Summary</h3>
          <span class="mono" style="font-size:var(--text-sm);color:var(--color-primary-light)">${bill.ticketId}</span>
        </div>
        
        <div class="bill-rows">
          <div class="bill-row">
            <span class="bill-label">Vehicle Type</span>
            <span class="bill-value">${Utils.vehicleIcons[bill.vehicleType]} ${Utils.vehicleLabels[bill.vehicleType]}</span>
          </div>
          <div class="bill-row">
            <span class="bill-label">Entry Time</span>
            <span class="bill-value">${Utils.formatDateTime(bill.entryTime)}</span>
          </div>
          <div class="bill-row">
            <span class="bill-label">Exit Time</span>
            <span class="bill-value">${Utils.formatDateTime(bill.exitTime)}</span>
          </div>
          <div class="bill-row">
            <span class="bill-label">Duration</span>
            <span class="bill-value">${bill.durationDisplay} (${bill.hours}h billed)</span>
          </div>
          <div class="divider" style="margin:var(--space-3) 0"></div>
          <div class="bill-row">
            <span class="bill-label">Base (${Utils.formatCurrency(bill.baseRate)}/hr × ${bill.hours}h)</span>
            <span class="bill-value">${Utils.formatCurrency(bill.baseCost)}</span>
          </div>
          ${bill.isVIP ? `
          <div class="bill-row">
            <span class="bill-label">⭐ VIP Premium</span>
            <span class="bill-value" style="color:var(--color-warning)">+${Utils.formatCurrency(bill.vipCost)}</span>
          </div>` : ''}
          ${bill.evCharging ? `
          <div class="bill-row">
            <span class="bill-label">⚡ EV Charging</span>
            <span class="bill-value" style="color:var(--color-ev)">+${Utils.formatCurrency(bill.evCost)}</span>
          </div>` : ''}
          ${bill.isLost ? `
          <div class="bill-row">
            <span class="bill-label">🎫 Lost Ticket Penalty</span>
            <span class="bill-value" style="color:var(--color-danger)">+${Utils.formatCurrency(bill.lostPenalty)}</span>
          </div>` : ''}
        </div>
        
        <div class="bill-total">
          <span>Total Amount</span>
          <span class="bill-amount">${Utils.formatCurrency(bill.total)}</span>
        </div>
      </div>
    `;

    this.goToStep(2);
  },

  processPayment() {
    if (!this.currentTicketId) return;

    const bill = Parking.processExit(this.currentTicketId);
    if (!bill) {
      Utils.showToast('Error processing payment', 'error');
      return;
    }

    // Show success
    const container = document.getElementById('exit-success-display');
    if (container) {
      container.innerHTML = `
        <div class="success-animation">
          <div class="success-check">✓</div>
          <div class="success-text">Payment Successful!</div>
          <div class="success-sub" style="margin-bottom:var(--space-4)">
            Amount paid: <strong>${Utils.formatCurrency(bill.total)}</strong>
          </div>
          <p style="font-size:var(--text-sm);color:var(--color-text-muted)">
            Slot ${Store.getTicketById(this.currentTicketId)?.slotId || ''} is now free. Thank you!
          </p>
        </div>
      `;
    }

    this.goToStep(3);
    Utils.showToast('Payment processed! Slot freed.', 'success');

    // Refresh other pages
    if (typeof DashboardPage !== 'undefined') DashboardPage.refresh();
    if (typeof ParkingMap !== 'undefined') ParkingMap.refresh();
    if (typeof EntryPage !== 'undefined') EntryPage.renderAvailability();
  },

  goToStep(step) {
    this.currentStep = step;

    document.querySelectorAll('#page-exit .gate-step').forEach(s => s.classList.remove('active'));
    const target = document.getElementById(`exit-step-${step}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('#page-exit .step-dot').forEach((dot, i) => {
      dot.classList.remove('active', 'completed');
      if (i + 1 === step) dot.classList.add('active');
      else if (i + 1 < step) dot.classList.add('completed');
    });
  },

  resetForm() {
    this.currentStep = 1;
    this.currentTicketId = null;
    this.isLostTicket = false;
    this.currentBill = null;

    const ticketInput = document.getElementById('exit-ticket-id');
    if (ticketInput) ticketInput.value = '';

    const vehicleInput = document.getElementById('exit-vehicle-number');
    if (vehicleInput) vehicleInput.value = '';

    const lostToggle = document.getElementById('exit-lost-toggle');
    if (lostToggle) lostToggle.checked = false;

    const ticketGroup = document.getElementById('exit-ticket-group');
    const vehicleGroup = document.getElementById('exit-vehicle-group');
    if (ticketGroup) ticketGroup.style.display = 'flex';
    if (vehicleGroup) vehicleGroup.style.display = 'none';

    const billDisplay = document.getElementById('exit-bill-display');
    if (billDisplay) billDisplay.innerHTML = '';

    const successDisplay = document.getElementById('exit-success-display');
    if (successDisplay) successDisplay.innerHTML = '';

    this.goToStep(1);
  }
};
