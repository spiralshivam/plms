/* ============================================
   SEARCH — Vehicle Search UI
   ============================================ */

const SearchPage = {
  init() {
    this.bindEvents();
  },

  bindEvents() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', Utils.debounce(() => {
        this.performSearch(searchInput.value.trim());
      }, 300));

      searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
          this.performSearch(searchInput.value.trim());
        }
      });
    }

    document.getElementById('search-btn')?.addEventListener('click', () => {
      const query = document.getElementById('search-input')?.value.trim();
      this.performSearch(query);
    });
  },

  performSearch(query) {
    const container = document.getElementById('search-results');
    if (!container) return;

    if (!query || query.length < 2) {
      container.innerHTML = `
        <div class="empty-state" style="padding:var(--space-8)">
          <div class="empty-state-icon">🔍</div>
          <div class="empty-state-text">Search for a vehicle</div>
          <div class="empty-state-sub">Enter a ticket ID (e.g., TKT-ABCD1234) or vehicle number</div>
        </div>
      `;
      return;
    }

    const normalized = query.replace(/\s/g, '').toUpperCase();
    const tickets = Store.getTickets();

    // Search by ticket ID or vehicle number
    const results = tickets.filter(t => {
      const ticketMatch = t.id.toUpperCase().includes(normalized);
      const vehicleMatch = t.vehicleNumber.replace(/\s/g, '').toUpperCase().includes(normalized);
      return ticketMatch || vehicleMatch;
    });

    if (results.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding:var(--space-8)">
          <div class="empty-state-icon">😕</div>
          <div class="empty-state-text">No results found</div>
          <div class="empty-state-sub">Try a different ticket ID or vehicle number</div>
        </div>
      `;
      return;
    }

    container.innerHTML = results.map(ticket => {
      const isActive = ticket.status === 'active';
      const slot = isActive ? Store.getSlotById(ticket.slotId) : null;

      let durationDisplay = '';
      let estimatedBill = '';

      if (isActive) {
        const ms = Date.now() - new Date(ticket.entryTime).getTime();
        durationDisplay = Utils.formatDuration(ms);

        const bill = Parking.calculateBill(ticket.id);
        if (bill) {
          estimatedBill = Utils.formatCurrency(bill.total);
        }
      } else {
        durationDisplay = Utils.formatDuration(ticket.duration * 3600000);
      }

      return `
        <div class="card animate-fade-in-up" style="margin-bottom:var(--space-4)">
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-3">
              <span style="font-size:1.5rem">${Utils.vehicleIcons[ticket.vehicleType]}</span>
              <div>
                <div style="font-weight:var(--weight-semibold);font-size:var(--text-md)">${ticket.vehicleNumber}</div>
                <div class="mono" style="font-size:var(--text-xs);color:var(--color-text-muted)">${ticket.id}</div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              ${ticket.isVIP ? '<span class="badge badge-vip">⭐ VIP</span>' : ''}
              <span class="badge ${isActive ? 'badge-active badge-dot' : 'badge-closed badge-dot'}">
                ${isActive ? 'Active' : 'Closed'}
              </span>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:var(--space-4)">
            <div>
              <div style="font-size:var(--text-xs);color:var(--color-text-muted)">Slot</div>
              <div style="font-weight:var(--weight-semibold);font-family:var(--font-mono)">${ticket.slotId}</div>
            </div>
            <div>
              <div style="font-size:var(--text-xs);color:var(--color-text-muted)">Floor</div>
              <div style="font-weight:var(--weight-semibold)">Floor ${ticket.floor}</div>
            </div>
            <div>
              <div style="font-size:var(--text-xs);color:var(--color-text-muted)">Entry</div>
              <div style="font-weight:var(--weight-semibold)">${Utils.formatDateTime(ticket.entryTime)}</div>
            </div>
            <div>
              <div style="font-size:var(--text-xs);color:var(--color-text-muted)">Duration</div>
              <div style="font-weight:var(--weight-semibold)">${durationDisplay}</div>
            </div>
            ${isActive && estimatedBill ? `
            <div>
              <div style="font-size:var(--text-xs);color:var(--color-text-muted)">Est. Bill</div>
              <div style="font-weight:var(--weight-bold);color:var(--color-accent)">${estimatedBill}</div>
            </div>` : ''}
            ${!isActive && ticket.amount ? `
            <div>
              <div style="font-size:var(--text-xs);color:var(--color-text-muted)">Amount Paid</div>
              <div style="font-weight:var(--weight-bold);color:var(--color-accent)">${Utils.formatCurrency(ticket.amount)}</div>
            </div>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }
};
