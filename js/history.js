/* ============================================
   HISTORY — Transaction History & Reports
   ============================================ */

const HistoryPage = {
  currentFilters: {
    vehicleType: 'all',
    dateFrom: '',
    dateTo: '',
    isVIP: 'all'
  },

  init() {
    this.bindEvents();
    this.render();
  },

  refresh() {
    this.render();
  },

  bindEvents() {
    // Filter change handlers
    document.getElementById('history-filter-type')?.addEventListener('change', (e) => {
      this.currentFilters.vehicleType = e.target.value;
      this.render();
    });

    document.getElementById('history-filter-from')?.addEventListener('change', (e) => {
      this.currentFilters.dateFrom = e.target.value;
      this.render();
    });

    document.getElementById('history-filter-to')?.addEventListener('change', (e) => {
      this.currentFilters.dateTo = e.target.value;
      this.render();
    });

    document.getElementById('history-filter-vip')?.addEventListener('change', (e) => {
      this.currentFilters.isVIP = e.target.value;
      this.render();
    });

    // Export CSV
    document.getElementById('history-export-btn')?.addEventListener('click', () => {
      this.exportCSV();
    });
  },

  render() {
    const tickets = Store.getHistory(this.currentFilters);
    this.renderSummary(tickets);
    this.renderTable(tickets);
  },

  renderSummary(tickets) {
    const container = document.getElementById('history-summary');
    if (!container) return;

    const totalVehicles = tickets.length;
    const totalRevenue = tickets.reduce((sum, t) => sum + (t.amount || 0), 0);
    const avgDuration = tickets.length > 0
      ? tickets.reduce((sum, t) => sum + (t.duration || 0), 0) / tickets.length
      : 0;
    const avgAmount = tickets.length > 0 ? totalRevenue / tickets.length : 0;

    container.innerHTML = `
      <div class="stat-card blue">
        <div class="stat-icon">🚗</div>
        <div class="stat-info">
          <div class="stat-label">Total Vehicles</div>
          <div class="stat-value">${totalVehicles}</div>
        </div>
      </div>
      <div class="stat-card green">
        <div class="stat-icon">💰</div>
        <div class="stat-info">
          <div class="stat-label">Total Revenue</div>
          <div class="stat-value">${Utils.formatCurrency(totalRevenue)}</div>
        </div>
      </div>
      <div class="stat-card amber">
        <div class="stat-icon">⏱️</div>
        <div class="stat-info">
          <div class="stat-label">Avg Duration</div>
          <div class="stat-value">${avgDuration.toFixed(1)}h</div>
        </div>
      </div>
      <div class="stat-card purple">
        <div class="stat-icon">📊</div>
        <div class="stat-info">
          <div class="stat-label">Avg Amount</div>
          <div class="stat-value">${Utils.formatCurrency(avgAmount)}</div>
        </div>
      </div>
    `;
  },

  renderTable(tickets) {
    const container = document.getElementById('history-table-body');
    if (!container) return;

    if (tickets.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center;padding:var(--space-10)">
            <div class="empty-state-icon">📋</div>
            <div style="color:var(--color-text-muted);margin-top:var(--space-2)">No transactions found</div>
          </td>
        </tr>
      `;
      return;
    }

    container.innerHTML = tickets.map(ticket => `
      <tr>
        <td><span class="mono" style="font-size:var(--text-xs)">${ticket.id}</span></td>
        <td>${Utils.vehicleIcons[ticket.vehicleType]} ${Utils.vehicleLabels[ticket.vehicleType]}</td>
        <td style="font-family:var(--font-mono);font-size:var(--text-xs)">${ticket.vehicleNumber}</td>
        <td><span class="mono">${ticket.slotId}</span></td>
        <td>${Utils.formatDateTime(ticket.entryTime)}</td>
        <td>${ticket.exitTime ? Utils.formatDateTime(ticket.exitTime) : '—'}</td>
        <td>${ticket.duration ? ticket.duration + 'h' : '—'}</td>
        <td style="font-weight:var(--weight-semibold);color:var(--color-accent)">
          ${ticket.amount ? Utils.formatCurrency(ticket.amount) : '—'}
        </td>
        <td>
          ${ticket.isVIP ? '<span class="badge badge-vip">VIP</span>' : ''}
          ${ticket.isLost ? '<span class="badge badge-occupied">Lost</span>' : ''}
          ${ticket.evCharging ? '<span class="badge badge-charging">EV</span>' : ''}
        </td>
      </tr>
    `).join('');
  },

  exportCSV() {
    const tickets = Store.getHistory(this.currentFilters);
    if (tickets.length === 0) {
      Utils.showToast('No data to export', 'warning');
      return;
    }

    const data = tickets.map(t => ({
      'Ticket ID': t.id,
      'Vehicle Type': Utils.vehicleLabels[t.vehicleType],
      'Vehicle Number': t.vehicleNumber,
      'Slot': t.slotId,
      'Entry Time': Utils.formatDateTime(t.entryTime),
      'Exit Time': t.exitTime ? Utils.formatDateTime(t.exitTime) : '',
      'Duration (hrs)': t.duration || '',
      'Amount (₹)': t.amount || '',
      'VIP': t.isVIP ? 'Yes' : 'No',
      'Lost Ticket': t.isLost ? 'Yes' : 'No',
      'EV Charging': t.evCharging ? 'Yes' : 'No'
    }));

    Utils.downloadCSV(data, `parkease_history_${new Date().toISOString().slice(0, 10)}.csv`);
    Utils.showToast('CSV exported successfully!', 'success');
  }
};
