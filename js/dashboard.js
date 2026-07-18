/* ============================================
   DASHBOARD — Admin Dashboard UI
   ============================================ */

const DashboardPage = {
  init() {
    this.render();
  },

  refresh() {
    this.render();
  },

  render() {
    this.renderStats();
    this.renderOccupancyChart();
    this.renderOccupancyBars();
    this.renderActivityFeed();
  },

  renderStats() {
    const stats = Store.getStats();

    // Total Slots
    const totalEl = document.getElementById('stat-total');
    if (totalEl) Utils.animateNumber(totalEl, stats.totalSlots);

    // Occupied
    const occEl = document.getElementById('stat-occupied');
    if (occEl) Utils.animateNumber(occEl, stats.occupiedSlots);

    // Available
    const availEl = document.getElementById('stat-available');
    if (availEl) Utils.animateNumber(availEl, stats.availableSlots);

    // Today's Revenue
    const revEl = document.getElementById('stat-revenue');
    if (revEl) revEl.textContent = Utils.formatCurrency(stats.todayRevenue);

    // Today entries/exits
    const entriesEl = document.getElementById('stat-today-entries');
    if (entriesEl) entriesEl.textContent = stats.todayEntries;

    const exitsEl = document.getElementById('stat-today-exits');
    if (exitsEl) exitsEl.textContent = stats.todayExits;

    // Occupancy %
    const pctEl = document.getElementById('stat-occupancy-pct');
    if (pctEl) pctEl.textContent = stats.occupancyPercentage + '%';

    // EV Charging
    const evEl = document.getElementById('stat-ev-charging');
    if (evEl) Utils.animateNumber(evEl, stats.evCharging);
  },

  renderOccupancyChart() {
    const stats = Store.getStats();
    const percentage = stats.occupancyPercentage;
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    // Determine color based on percentage
    let color = 'var(--color-accent)';
    if (percentage > 80) color = 'var(--color-danger)';
    else if (percentage > 60) color = 'var(--color-warning)';

    const chartEl = document.getElementById('occupancy-ring');
    if (!chartEl) return;

    chartEl.innerHTML = `
      <div class="progress-ring">
        <svg width="160" height="160">
          <circle class="ring-bg" cx="80" cy="80" r="${radius}" stroke-width="12"></circle>
          <circle class="ring-fill" cx="80" cy="80" r="${radius}" stroke-width="12"
            stroke="${color}"
            stroke-dasharray="${circumference}"
            stroke-dashoffset="${offset}">
          </circle>
        </svg>
        <div class="ring-label" style="display:flex;flex-direction:column;align-items:center">
          <span style="font-size:var(--text-2xl);font-weight:var(--weight-bold)">${percentage}%</span>
          <span style="font-size:var(--text-xs);color:var(--color-text-muted)">Occupied</span>
        </div>
      </div>
    `;
  },

  renderOccupancyBars() {
    const stats = Store.getStats();
    const container = document.getElementById('occupancy-bars');
    if (!container) return;

    const types = ['bike', 'car', 'suv', 'ev'];
    const barClasses = { bike: 'bike', car: 'car', suv: 'suv', ev: 'ev' };

    container.innerHTML = types.map(type => {
      const data = stats.perType[type];
      return `
        <div class="occupancy-bar-item">
          <div class="occupancy-bar-header">
            <span class="occupancy-bar-label">${Utils.vehicleIcons[type]} ${Utils.vehicleLabels[type]}</span>
            <span class="occupancy-bar-value">${data.occupied}/${data.total}</span>
          </div>
          <div class="occupancy-bar-track">
            <div class="occupancy-bar-fill ${barClasses[type]}" style="width: ${data.percentage}%"></div>
          </div>
        </div>
      `;
    }).join('');
  },

  renderActivityFeed() {
    const container = document.getElementById('activity-feed');
    if (!container) return;

    const activities = Store.getRecentActivity(15);

    if (activities.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding:var(--space-8)">
          <div class="empty-state-icon">📋</div>
          <div class="empty-state-text">No activity yet</div>
          <div class="empty-state-sub">Vehicle entries and exits will appear here</div>
        </div>
      `;
      return;
    }

    container.innerHTML = activities.map(a => `
      <div class="activity-item">
        <div class="activity-dot ${a.type}"></div>
        <div class="activity-info">
          <div class="activity-text">
            ${Utils.vehicleIcons[a.vehicleType]}
            <strong>${a.vehicleNumber || a.ticketId}</strong>
            ${a.type === 'entry'
        ? `parked at <span class="mono">${a.slotId}</span>`
        : `exited · ${Utils.formatCurrency(a.amount)}`
      }
            ${a.isVIP ? ' ⭐' : ''}
          </div>
          <div class="activity-time">${Utils.getRelativeTime(a.time)}</div>
        </div>
      </div>
    `).join('');
  }
};
