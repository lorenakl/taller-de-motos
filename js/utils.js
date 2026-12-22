/* ============================================================================
   MotoTorque — Utility Functions (Formatting, Validation, CSV, Dates)
   ============================================================================ */
(function (global) {
  'use strict';

  const Utils = {
    uid(prefix) {
      return (prefix ? prefix + '_' : '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    },

    escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    currency(value) {
      const num = Number(value) || 0;
      const sign = num < 0 ? '-' : '';
      const abs = Math.abs(Math.round(num));
      return sign + '$' + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    },

    currencyShort(value) {
      const num = Number(value) || 0;
      const abs = Math.abs(num);
      const sign = num < 0 ? '-' : '';
      if (abs >= 1000000) return sign + '$' + (abs / 1000000).toFixed(1).replace('.0', '') + 'M';
      if (abs >= 1000) return sign + '$' + Math.round(abs / 1000) + 'k';
      return sign + '$' + Math.round(abs);
    },

    number(value) {
      return (Number(value) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    },

    todayISO() {
      const d = new Date();
      return d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
    },

    nowISO() {
      return new Date().toISOString();
    },

    daysAgoISO(days) {
      const d = new Date();
      d.setDate(d.getDate() - days);
      return d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
    },

    formatDate(iso) {
      if (!iso) return '—';
      const part = String(iso).slice(0, 10);
      const [y, m, d] = part.split('-');
      if (!y || !m || !d) return iso;
      return d + '/' + m + '/' + y;
    },

    formatDateTime(iso) {
      if (!iso) return '—';
      const d = new Date(iso);
      if (isNaN(d.getTime())) return Utils.formatDate(iso);
      const date = String(d.getDate()).padStart(2, '0') + '/' +
        String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
      const time = String(d.getHours()).padStart(2, '0') + ':' +
        String(d.getMinutes()).padStart(2, '0');
      return date + ' ' + time;
    },

    relativeTime(iso) {
      if (!iso) return '';
      const d = new Date(iso);
      const diffMs = Date.now() - d.getTime();
      const mins = Math.floor(diffMs / 60000);
      if (mins < 1) return 'Hace un momento';
      if (mins < 60) return 'Hace ' + mins + ' min';
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return 'Hace ' + hrs + ' h';
      const days = Math.floor(hrs / 24);
      if (days === 1) return 'Ayer';
      if (days < 7) return 'Hace ' + days + ' días';
      return Utils.formatDate(iso);
    },

    monthKey(iso) {
      return String(iso || '').slice(0, 7);
    },

    currentMonthKey() {
      return Utils.todayISO().slice(0, 7);
    },

    dateInRange(dateStr, from, to) {
      const d = String(dateStr || '').slice(0, 10);
      if (!d) return false;
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    },

    padNum(num, len) {
      return String(num).padStart(len || 5, '0');
    },

    initials(name) {
      if (!name) return 'MT';
      const parts = String(name).trim().split(/\s+/);
      return ((parts[0] || '')[0] || '').toUpperCase() + ((parts[1] || parts[0] || '')[1] && parts.length === 1 ? parts[0][1].toUpperCase() : ((parts[1] || '')[0] || '').toUpperCase());
    },

    debounce(fn, wait) {
      let timer = null;
      return function () {
        const ctx = this;
        const args = arguments;
        clearTimeout(timer);
        timer = setTimeout(function () { fn.apply(ctx, args); }, wait || 180);
      };
    },

    normalize(str) {
      return String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    },

    isValidEmail(email) {
      if (!email) return true;
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
    },

    clearFormErrors(form) {
      if (!form) return;
      form.querySelectorAll('.form-control.error').forEach(function (el) {
        el.classList.remove('error');
      });
      form.querySelectorAll('.form-error').forEach(function (el) {
        el.remove();
      });
    },

    showFieldError(form, name, message) {
      const field = form.querySelector('[name="' + name + '"]');
      if (!field) return;
      field.classList.add('error');
      const err = document.createElement('span');
      err.className = 'form-error';
      err.textContent = message;
      field.parentElement.appendChild(err);
    },

    exportCSV(filename, headers, rows) {
      const escapeCell = function (val) {
        const s = String(val === null || val === undefined ? '' : val).replace(/"/g, '""');
        return '"' + s + '"';
      };
      const lines = [headers.map(escapeCell).join(',')];
      rows.forEach(function (row) {
        lines.push(row.map(escapeCell).join(','));
      });
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },

    statusBadgeClass(status) {
      const map = {
        'Pendiente': 'badge-warning',
        'En reparación': 'badge-info',
        'Finalizada': 'badge-neutral',
        'Entregada': 'badge-success',
        'Pagada': 'badge-success',
        'Anulada': 'badge-danger',
        'Abierta': 'badge-success',
        'Cerrada': 'badge-neutral',
        'Disponible': 'badge-success',
        'Stock bajo': 'badge-warning',
        'Agotado': 'badge-danger'
      };
      return map[status] || 'badge-neutral';
    }
  };

  global.Moto = global.Moto || {};
  global.Moto.utils = Utils;
})(window);
