/* ============================================
   APP — Main Router, Theme, Initialization
   ============================================ */

/* ---- Parking Map Module (inline) ---- */
const ParkingMap = {
  currentFloor: 1,

  init() {
    this.bindEvents();
    this.render();
  },

  refresh() {
    this.render();
  },

  bindEvents() {
    document.getElementById('map-floor-tabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (!btn) return;

      document.querySelectorAll('#map-floor-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.currentFloor = parseInt(btn.dataset.floor);
      this.renderFloor();
    });
  },

  render() {
    this.renderFloorTabs();
    this.renderFloor();
  },

  renderFloorTabs() {
    const container = document.getElementById('map-floor-tabs');
    if (!container) return;

    const config = Store.getConfig();
    const floors = config.floors || 3;

    container.innerHTML = '';
    for (let i = 1; i <= floors; i++) {
      const btn = document.createElement('button');
      btn.className = `tab-btn ${i === this.currentFloor ? 'active' : ''}`;
      btn.dataset.floor = i;
      btn.textContent = `Floor ${i}`;
      container.appendChild(btn);
    }
  },

  renderFloor() {
    const container = document.getElementById('map-floor-content');
    if (!container) return;

    const slots = Store.getSlotsByFloor(this.currentFloor);
    const types = ['bike', 'car', 'suv', 'ev'];

    const grouped = {};
    types.forEach(type => {
      grouped[type] = slots.filter(s => s.type === type);
    });

    let html = '';

    types.forEach(type => {
      const typeSlots = grouped[type];
      if (typeSlots.length === 0) return;

      const occupied = typeSlots.filter(s => s.status === 'occupied').length;

      html += `
        <div class="parking-zone">
          <div class="zone-header">
            <span style="font-size:1.2rem">${Utils.vehicleIcons[type]}</span>
            <span class="zone-label">${Utils.vehicleLabels[type]} Zone</span>
            <span class="zone-count">(${occupied}/${typeSlots.length} occupied)</span>
          </div>
          <div class="slots-grid">
            ${typeSlots.map(slot => {
        let statusClass = slot.status;
        if (slot.status === 'occupied' && slot.type === 'ev') statusClass = 'charging';
        if (slot.status === 'available' && slot.isVIP) statusClass = 'reserved';

        const slotNum = slot.id.split('-')[1];
        const tooltip = slot.status === 'occupied'
          ? `${slot.vehicleNumber} · ${slot.ticketId}`
          : (slot.isVIP ? 'VIP Reserved' : 'Available');

        return `<div class="slot-cell ${statusClass}" 
                        title="${tooltip}" 
                        data-slot-id="${slot.id}"
                        onclick="ParkingMap.showSlotDetail('${slot.id}')">
                    ${slotNum}
                  </div>`;
      }).join('')}
          </div>
        </div>
      `;
    });

    container.innerHTML = html || '<div class="empty-state"><div class="empty-state-text">No slots on this floor</div></div>';
  },

  showSlotDetail(slotId) {
    const slot = Store.getSlotById(slotId);
    if (!slot) return;

    const modal = document.getElementById('slot-detail-modal');
    const content = document.getElementById('slot-detail-content');
    if (!modal || !content) return;

    let detailHTML = `
      <div class="flex items-center gap-3 mb-4">
        <span style="font-size:1.8rem">${Utils.vehicleIcons[slot.type]}</span>
        <div>
          <div style="font-weight:var(--weight-bold);font-size:var(--text-lg);font-family:var(--font-mono)">${slot.id}</div>
          <div style="font-size:var(--text-sm);color:var(--color-text-muted)">Floor ${slot.floor} · ${Utils.vehicleLabels[slot.type]} Zone</div>
        </div>
      </div>
      <div class="flex items-center gap-2 mb-4">
        <span class="badge badge-${slot.status === 'occupied' ? 'occupied' : (slot.isVIP ? 'reserved' : 'available')} badge-dot">
          ${slot.status === 'occupied' ? 'Occupied' : (slot.isVIP ? 'VIP Reserved' : 'Available')}
        </span>
        ${slot.isVIP ? '<span class="badge badge-vip">⭐ VIP</span>' : ''}
      </div>
    `;

    if (slot.status === 'occupied') {
      const ticket = Store.getTicketById(slot.ticketId);
      if (ticket) {
        const ms = Date.now() - new Date(ticket.entryTime).getTime();
        const bill = Parking.calculateBill(ticket.id);

        detailHTML += `
          <div class="divider"></div>
          <div style="display:flex;flex-direction:column;gap:var(--space-3)">
            <div class="flex justify-between">
              <span style="color:var(--color-text-muted);font-size:var(--text-sm)">Vehicle</span>
              <span style="font-weight:var(--weight-semibold);font-family:var(--font-mono)">${ticket.vehicleNumber}</span>
            </div>
            <div class="flex justify-between">
              <span style="color:var(--color-text-muted);font-size:var(--text-sm)">Ticket</span>
              <span style="font-weight:var(--weight-semibold);font-family:var(--font-mono)">${ticket.id}</span>
            </div>
            <div class="flex justify-between">
              <span style="color:var(--color-text-muted);font-size:var(--text-sm)">Entry Time</span>
              <span style="font-weight:var(--weight-semibold)">${Utils.formatDateTime(ticket.entryTime)}</span>
            </div>
            <div class="flex justify-between">
              <span style="color:var(--color-text-muted);font-size:var(--text-sm)">Duration</span>
              <span style="font-weight:var(--weight-semibold)">${Utils.formatDuration(ms)}</span>
            </div>
            ${bill ? `
            <div class="flex justify-between">
              <span style="color:var(--color-text-muted);font-size:var(--text-sm)">Current Bill</span>
              <span style="font-weight:var(--weight-bold);color:var(--color-accent)">${Utils.formatCurrency(bill.total)}</span>
            </div>` : ''}
          </div>
        `;
      }
    }

    content.innerHTML = detailHTML;
    modal.classList.add('active');
  }
};

/* ---- App Router & Init ---- */
const App = {
  currentPage: 'dashboard',

  init() {
    // Initialize data store
    Store.init();

    // Set theme
    this.initTheme();

    // Bind navigation
    this.bindNavigation();

    // Bind theme toggle
    this.bindThemeToggle();

    // Bind mobile menu
    this.bindMobileMenu();

    // Bind modal close buttons
    this.bindModalCloseButtons();

    // Initialize all pages
    DashboardPage.init();
    EntryPage.init();
    ExitPage.init();
    ParkingMap.init();
    SearchPage.init();
    HistoryPage.init();
    ConfigPage.init();

    // Navigate to default page
    this.navigateTo('dashboard');

    // Update the occupied count badge in the sidebar
    this.updateSidebarBadge();
  },

  /* ---- Navigation ---- */
  bindNavigation() {
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.addEventListener('click', () => {
        const page = item.dataset.page;
        this.navigateTo(page);
      });
    });
  },

  navigateTo(page) {
    this.currentPage = page;

    // Update nav active state
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });

    // Show correct page section
    document.querySelectorAll('.page-section').forEach(section => {
      section.classList.toggle('active', section.id === `page-${page}`);
    });

    // Update header title
    const titles = {
      dashboard: { title: 'Dashboard', sub: 'Overview & real-time monitoring' },
      entry: { title: 'Entry Gate', sub: 'Register new vehicles' },
      exit: { title: 'Exit Gate', sub: 'Process vehicle exits & payments' },
      map: { title: 'Parking Map', sub: 'Visual slot overview' },
      search: { title: 'Search', sub: 'Find vehicles & tickets' },
      history: { title: 'History', sub: 'Transaction records & reports' },
      config: { title: 'Settings', sub: 'System configuration' }
    };

    const info = titles[page] || { title: page, sub: '' };
    const headerTitle = document.getElementById('header-title');
    const headerSub = document.getElementById('header-subtitle');
    if (headerTitle) headerTitle.textContent = info.title;
    if (headerSub) headerSub.textContent = info.sub;

    // Refresh page data
    this.refreshPage(page);

    // Close mobile sidebar
    this.closeMobileSidebar();

    // Update badge
    this.updateSidebarBadge();
  },

  refreshPage(page) {
    switch (page) {
      case 'dashboard': DashboardPage.refresh(); break;
      case 'entry': EntryPage.renderAvailability(); break;
      case 'map': ParkingMap.refresh(); break;
      case 'history': HistoryPage.refresh(); break;
    }
  },

  updateSidebarBadge() {
    const stats = Store.getStats();
    const badge = document.getElementById('nav-badge-occupied');
    if (badge) {
      badge.textContent = stats.occupiedSlots;
      badge.style.display = stats.occupiedSlots > 0 ? 'inline-block' : 'none';
    }
  },

  /* ---- Theme Toggle ---- */
  initTheme() {
    const saved = localStorage.getItem('parkease_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    const toggle = document.getElementById('theme-toggle');
    if (toggle) toggle.checked = saved === 'light';
  },

  bindThemeToggle() {
    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
      toggle.addEventListener('change', () => {
        const theme = toggle.checked ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('parkease_theme', theme);
      });
    }
  },

  /* ---- Mobile Menu ---- */
  bindMobileMenu() {
    const menuBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    if (menuBtn) {
      menuBtn.addEventListener('click', () => {
        sidebar?.classList.toggle('open');
        overlay?.classList.toggle('active');
      });
    }

    if (overlay) {
      overlay.addEventListener('click', () => {
        this.closeMobileSidebar();
      });
    }
  },

  closeMobileSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-overlay')?.classList.remove('active');
  },

  /* ---- Modal Close ---- */
  bindModalCloseButtons() {
    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => {
        const modal = btn.closest('.modal-overlay');
        if (modal) modal.classList.remove('active');
      });
    });

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
      });
    });
  }
};

/* ---- Boot ---- */
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
