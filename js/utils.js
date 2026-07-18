/* ============================================
   UTILS — Helper functions
   ============================================ */

const Utils = {
  /**
   * Generate a random alphanumeric ID
   */
  generateId(length = 8) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let id = '';
    for (let i = 0; i < length; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return id;
  },

  /**
   * Format currency in INR
   */
  formatCurrency(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
  },

  /**
   * Format a date/time for display
   */
  formatDateTime(date) {
    const d = new Date(date);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  },

  /**
   * Format a short time (HH:MM am/pm)
   */
  formatTime(date) {
    const d = new Date(date);
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  },

  /**
   * Format a short date (DD Mon)
   */
  formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short'
    });
  },

  /**
   * Format duration from milliseconds to human-readable
   */
  formatDuration(ms) {
    const totalMinutes = Math.floor(ms / 60000);
    if (totalMinutes < 1) return 'Less than a minute';

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours === 0) return `${minutes}m`;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
  },

  /**
   * Get duration in hours (rounded up for billing)
   */
  getDurationHours(entryTime, exitTime) {
    const ms = new Date(exitTime) - new Date(entryTime);
    return Math.max(1, Math.ceil(ms / 3600000)); // minimum 1 hour
  },

  /**
   * Get relative time string (e.g., "2 minutes ago")
   */
  getRelativeTime(date) {
    const now = Date.now();
    const diff = now - new Date(date).getTime();

    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  },

  /**
   * Show a toast notification
   */
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = {
      success: '✓',
      error: '✕',
      info: 'ℹ',
      warning: '⚠'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.info}</span>
      <span class="toast-message">${message}</span>
      <span class="toast-dismiss" onclick="this.parentElement.remove()">✕</span>
    `;

    container.appendChild(toast);

    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  },

  /**
   * Debounce a function
   */
  debounce(fn, delay = 300) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  },

  /**
   * Check if a date is today
   */
  isToday(date) {
    const d = new Date(date);
    const today = new Date();
    return d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear();
  },

  /**
   * Get the start of today (midnight)
   */
  getStartOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  },

  /**
   * Vehicle type emoji icons
   */
  vehicleIcons: {
    bike: '🏍️',
    car: '🚗',
    suv: '🚙',
    ev: '⚡'
  },

  /**
   * Vehicle type display labels
   */
  vehicleLabels: {
    bike: 'Bike',
    car: 'Car',
    suv: 'SUV',
    ev: 'EV'
  },

  /**
   * Convert data to CSV and trigger download
   */
  downloadCSV(data, filename = 'export.csv') {
    if (!data.length) return;

    const headers = Object.keys(data[0]);
    const rows = data.map(row =>
      headers.map(h => {
        let val = row[h] || '';
        // Escape commas and quotes
        val = String(val).replace(/"/g, '""');
        return `"${val}"`;
      }).join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  /**
   * Animate a number counting up
   */
  animateNumber(element, target, duration = 600) {
    const start = parseInt(element.textContent) || 0;
    const diff = target - start;
    if (diff === 0) return;

    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = Math.round(start + diff * eased);

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }
};
