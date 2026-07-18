/* ============================================
   CONFIG — Admin Configuration Panel
   ============================================ */

const ConfigPage = {
  init() {
    this.render();
    this.bindEvents();
  },

  bindEvents() {
    // Save rates button
    document.getElementById('config-save-rates')?.addEventListener('click', () => {
      this.saveRates();
    });

    // Save slots button
    document.getElementById('config-save-slots')?.addEventListener('click', () => {
      this.saveSlots();
    });

    // Save other settings
    document.getElementById('config-save-other')?.addEventListener('click', () => {
      this.saveOtherSettings();
    });

    // Reset all button
    document.getElementById('config-reset-btn')?.addEventListener('click', () => {
      this.showResetModal();
    });

    // Reset confirm
    document.getElementById('reset-confirm-btn')?.addEventListener('click', () => {
      this.resetAllData();
    });

    // Reset cancel
    document.getElementById('reset-cancel-btn')?.addEventListener('click', () => {
      this.hideResetModal();
    });

    // Modal overlay click
    document.getElementById('reset-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'reset-modal') this.hideResetModal();
    });
  },

  render() {
    const config = Store.getConfig();
    this.renderRates(config);
    this.renderSlotCounts(config);
    this.renderOtherSettings(config);
  },

  renderRates(config) {
    const container = document.getElementById('config-rates-grid');
    if (!container) return;

    const types = ['bike', 'car', 'suv', 'ev'];

    container.innerHTML = types.map(type => `
      <div class="rate-card">
        <div class="rate-type">
          <span class="rate-icon">${Utils.vehicleIcons[type]}</span>
          <span>${Utils.vehicleLabels[type]}</span>
        </div>
        <div class="form-group">
          <label class="form-label">Rate per hour (₹)</label>
          <input type="number" class="form-input" id="rate-${type}" 
                 value="${config.rates[type]}" min="0" step="5">
        </div>
      </div>
    `).join('');
  },

  renderSlotCounts(config) {
    const container = document.getElementById('config-slots-grid');
    if (!container) return;

    const types = ['bike', 'car', 'suv', 'ev'];

    container.innerHTML = types.map(type => `
      <div class="rate-card">
        <div class="rate-type">
          <span class="rate-icon">${Utils.vehicleIcons[type]}</span>
          <span>${Utils.vehicleLabels[type]}</span>
        </div>
        <div class="form-group">
          <label class="form-label">Total Slots</label>
          <input type="number" class="form-input" id="slots-${type}" 
                 value="${config.slotCounts[type]}" min="1" step="1">
        </div>
        <div class="form-group">
          <label class="form-label">VIP Slots</label>
          <input type="number" class="form-input" id="vip-slots-${type}" 
                 value="${config.vipSlotsPerType[type]}" min="0" step="1">
        </div>
      </div>
    `).join('');
  },

  renderOtherSettings(config) {
    const evFeeInput = document.getElementById('config-ev-fee');
    if (evFeeInput) evFeeInput.value = config.evChargingFee;

    const vipMultInput = document.getElementById('config-vip-mult');
    if (vipMultInput) vipMultInput.value = config.vipMultiplier;

    const lostPenInput = document.getElementById('config-lost-penalty');
    if (lostPenInput) lostPenInput.value = config.lostTicketPenalty;

    const floorsInput = document.getElementById('config-floors');
    if (floorsInput) floorsInput.value = config.floors;
  },

  saveRates() {
    const config = Store.getConfig();
    const types = ['bike', 'car', 'suv', 'ev'];

    types.forEach(type => {
      const input = document.getElementById(`rate-${type}`);
      if (input) {
        config.rates[type] = Math.max(0, parseInt(input.value) || 0);
      }
    });

    Store.saveConfig(config);
    Utils.showToast('Rates updated successfully!', 'success');
  },

  saveSlots() {
    const config = Store.getConfig();
    const types = ['bike', 'car', 'suv', 'ev'];
    let changed = false;

    types.forEach(type => {
      const slotsInput = document.getElementById(`slots-${type}`);
      const vipInput = document.getElementById(`vip-slots-${type}`);

      if (slotsInput) {
        const newCount = Math.max(1, parseInt(slotsInput.value) || 1);
        if (newCount !== config.slotCounts[type]) changed = true;
        config.slotCounts[type] = newCount;
      }
      if (vipInput) {
        const newVip = Math.max(0, parseInt(vipInput.value) || 0);
        config.vipSlotsPerType[type] = Math.min(newVip, config.slotCounts[type]);
      }
    });

    Store.saveConfig(config);

    if (changed) {
      // Reinitialize slots (warning: clears current parking data)
      const activeTickets = Store.getActiveTickets();
      if (activeTickets.length > 0) {
        Utils.showToast('Cannot change slot counts while vehicles are parked!', 'error');
        return;
      }
      Store.initializeSlots();
      Utils.showToast('Slot configuration updated! Parking map has been reset.', 'success');
    } else {
      // Just update VIP assignments
      const slots = Store.getSlots();
      types.forEach(type => {
        const typeSlots = slots.filter(s => s.type === type);
        const vipCount = config.vipSlotsPerType[type];
        typeSlots.forEach((slot, i) => {
          slot.isVIP = i < vipCount;
        });
      });
      Store.saveSlots(slots);
      Utils.showToast('Slot configuration updated!', 'success');
    }

    // Refresh pages
    if (typeof DashboardPage !== 'undefined') DashboardPage.refresh();
    if (typeof ParkingMap !== 'undefined') ParkingMap.refresh();
  },

  saveOtherSettings() {
    const config = Store.getConfig();

    const evFee = document.getElementById('config-ev-fee');
    if (evFee) config.evChargingFee = Math.max(0, parseInt(evFee.value) || 0);

    const vipMult = document.getElementById('config-vip-mult');
    if (vipMult) config.vipMultiplier = Math.max(1, parseFloat(vipMult.value) || 1);

    const lostPen = document.getElementById('config-lost-penalty');
    if (lostPen) config.lostTicketPenalty = Math.max(0, parseInt(lostPen.value) || 0);

    const floors = document.getElementById('config-floors');
    if (floors) {
      const newFloors = Math.max(1, parseInt(floors.value) || 1);
      if (newFloors !== config.floors) {
        const activeTickets = Store.getActiveTickets();
        if (activeTickets.length > 0) {
          Utils.showToast('Cannot change floors while vehicles are parked!', 'error');
          return;
        }
        config.floors = newFloors;
        Store.saveConfig(config);
        Store.initializeSlots();
        Utils.showToast('Settings updated! Parking map has been reset.', 'success');
        if (typeof ParkingMap !== 'undefined') ParkingMap.refresh();
        return;
      }
    }

    Store.saveConfig(config);
    Utils.showToast('Settings updated successfully!', 'success');
  },

  showResetModal() {
    const modal = document.getElementById('reset-modal');
    if (modal) modal.classList.add('active');
  },

  hideResetModal() {
    const modal = document.getElementById('reset-modal');
    if (modal) modal.classList.remove('active');
  },

  resetAllData() {
    Store.resetAll();
    this.hideResetModal();
    this.render();

    // Refresh all pages
    if (typeof DashboardPage !== 'undefined') DashboardPage.refresh();
    if (typeof ParkingMap !== 'undefined') ParkingMap.refresh();
    if (typeof EntryPage !== 'undefined') EntryPage.renderAvailability();

    Utils.showToast('All data has been reset!', 'info');
  }
};
