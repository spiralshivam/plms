/* ============================================
   ENTRY — Entry Gate UI Logic
   ============================================ */

const EntryPage = {
  currentStep: 1,
  selectedType: null,
  isVIP: false,
  vehicleNumber: '',

  init() {
    this.renderAvailability();
    this.bindEvents();
    this.resetForm();
  },

  bindEvents() {
    // Vehicle type selection
    document.getElementById('entry-vehicle-grid')?.addEventListener('click', (e) => {
      const card = e.target.closest('.vehicle-type-card');
      if (!card) return;

      document.querySelectorAll('#entry-vehicle-grid .vehicle-type-card').forEach(c =>
        c.classList.remove('selected')
      );
      card.classList.add('selected');
      this.selectedType = card.dataset.type;
    });

    // VIP toggle
    document.getElementById('entry-vip-toggle')?.addEventListener('change', (e) => {
      this.isVIP = e.target.checked;
    });

    // Vehicle number input
    document.getElementById('entry-vehicle-number')?.addEventListener('input', (e) => {
      this.vehicleNumber = e.target.value;
    });

    // Generate ticket button
    document.getElementById('entry-generate-btn')?.addEventListener('click', () => {
      this.generateTicket();
    });

    // New entry button (after ticket generated)
    document.getElementById('entry-new-btn')?.addEventListener('click', () => {
      this.resetForm();
    });
  },

  renderAvailability() {
    const grid = document.getElementById('entry-vehicle-grid');
    if (!grid) return;

    const summary = Parking.getAvailabilitySummary();
    const types = ['bike', 'car', 'suv', 'ev'];

    grid.innerHTML = types.map(type => {
      const info = summary[type];
      return `
        <div class="vehicle-type-card ${info.isFull ? 'disabled' : ''}" 
             data-type="${type}" 
             ${info.isFull ? 'style="opacity:0.5;pointer-events:none"' : ''}>
          <span class="vehicle-icon">${Utils.vehicleIcons[type]}</span>
          <span class="vehicle-label">${Utils.vehicleLabels[type]}</span>
          <span class="vehicle-rate">${Utils.formatCurrency(info.rate)}/hr</span>
          <span class="badge ${info.isFull ? 'badge-occupied' : 'badge-available'} badge-dot" style="margin-top:4px">
            ${info.available}/${info.total} free
          </span>
        </div>
      `;
    }).join('');
  },

  generateTicket() {
    // Validation
    if (!this.selectedType) {
      Utils.showToast('Please select a vehicle type', 'warning');
      return;
    }

    const vehicleNum = this.vehicleNumber.trim();
    if (!vehicleNum) {
      Utils.showToast('Please enter the vehicle number', 'warning');
      return;
    }

    // Check for duplicate active vehicle
    const existing = Store.findTicketByVehicle(vehicleNum);
    if (existing) {
      Utils.showToast('This vehicle is already parked!', 'error');
      return;
    }

    // Allocate slot
    const result = Parking.allocateSlot(this.selectedType, vehicleNum, this.isVIP);
    if (!result) {
      Utils.showToast(`No ${this.isVIP ? 'VIP ' : ''}slots available for ${Utils.vehicleLabels[this.selectedType]}`, 'error');
      return;
    }

    // Show ticket
    this.showTicket(result.ticket, result.slot);
    Utils.showToast('Ticket generated successfully!', 'success');

    // Refresh availability
    this.renderAvailability();

    // Notify dashboard
    if (typeof DashboardPage !== 'undefined') DashboardPage.refresh();
    if (typeof ParkingMap !== 'undefined') ParkingMap.refresh();
  },

  showTicket(ticket, slot) {
    const container = document.getElementById('entry-ticket-display');
    if (!container) return;

    container.innerHTML = `
      <div class="ticket-card animate-bounce-in">
        <div class="ticket-header">
          <div style="font-size:var(--text-xs);color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:var(--space-2)">ParkEase</div>
          <div class="ticket-id">${ticket.id}</div>
          ${ticket.isVIP ? '<span class="badge badge-vip" style="margin-top:var(--space-2)">⭐ VIP</span>' : ''}
        </div>
        <div class="ticket-body">
          <div class="ticket-row">
            <span class="label">Vehicle Type</span>
            <span class="value">${Utils.vehicleIcons[ticket.vehicleType]} ${Utils.vehicleLabels[ticket.vehicleType]}</span>
          </div>
          <div class="ticket-row">
            <span class="label">Vehicle No.</span>
            <span class="value" style="font-family:var(--font-mono)">${ticket.vehicleNumber}</span>
          </div>
          <div class="ticket-row">
            <span class="label">Slot</span>
            <span class="value" style="font-family:var(--font-mono)">${ticket.slotId}</span>
          </div>
          <div class="ticket-row">
            <span class="label">Floor</span>
            <span class="value">Floor ${ticket.floor}</span>
          </div>
          <div class="ticket-row">
            <span class="label">Entry Time</span>
            <span class="value">${Utils.formatDateTime(ticket.entryTime)}</span>
          </div>
        </div>
        <div class="ticket-footer">
          <p style="font-size:var(--text-xs);color:var(--color-text-muted);">Please keep this ticket safe for exit</p>
        </div>
      </div>
    `;

    // Switch to step 2
    this.goToStep(2);
  },

  goToStep(step) {
    this.currentStep = step;

    document.querySelectorAll('#page-entry .gate-step').forEach(s => s.classList.remove('active'));
    const target = document.getElementById(`entry-step-${step}`);
    if (target) target.classList.add('active');

    // Update step indicators
    document.querySelectorAll('#page-entry .step-dot').forEach((dot, i) => {
      dot.classList.remove('active', 'completed');
      if (i + 1 === step) dot.classList.add('active');
      else if (i + 1 < step) dot.classList.add('completed');
    });
  },

  resetForm() {
    this.currentStep = 1;
    this.selectedType = null;
    this.isVIP = false;
    this.vehicleNumber = '';

    const vehicleInput = document.getElementById('entry-vehicle-number');
    if (vehicleInput) vehicleInput.value = '';

    const vipToggle = document.getElementById('entry-vip-toggle');
    if (vipToggle) vipToggle.checked = false;

    document.querySelectorAll('#entry-vehicle-grid .vehicle-type-card').forEach(c =>
      c.classList.remove('selected')
    );

    const ticketDisplay = document.getElementById('entry-ticket-display');
    if (ticketDisplay) ticketDisplay.innerHTML = '';

    this.goToStep(1);
    this.renderAvailability();
  }
};
