/* ============================================================================
   MotoTorque — Shared UI Components: Toasts, Modals, Confirm, Pagination,
   and Printable Commercial Invoice / Receipt Generator
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;

  const UI = {
    toast(message, type, title) {
      const root = document.getElementById('toast-root');
      if (!root) return;
      type = type || 'success';
      const iconMap = {
        success: 'checkCircle',
        error: 'xCircle',
        warning: 'alert',
        info: 'info'
      };
      const defaultTitle = {
        success: 'Operación exitosa',
        error: 'Revisa los datos',
        warning: 'Atención',
        info: 'Información'
      };
      const el = document.createElement('div');
      el.className = 'toast ' + type;
      el.innerHTML =
        '<span class="toast-icon">' + icon(iconMap[type] || 'info', 18) + '</span>' +
        '<div class="toast-body">' +
        '<div class="toast-title">' + Utils.escapeHtml(title || defaultTitle[type]) + '</div>' +
        '<div class="toast-msg">' + Utils.escapeHtml(message) + '</div>' +
        '</div>' +
        '<button type="button" class="toast-close" aria-label="Cerrar">' + icon('x', 15) + '</button>';

      const close = function () {
        if (el.parentElement) el.parentElement.removeChild(el);
      };
      el.querySelector('.toast-close').addEventListener('click', close);
      root.appendChild(el);
      setTimeout(close, 3800);
    },

    openModal(opts) {
      const root = document.getElementById('modal-root');
      if (!root) return null;
      const sizeCls = opts.size ? ' ' + opts.size : '';
      const footerHtml = opts.footerHtml !== undefined
        ? '<div class="modal-footer">' + opts.footerHtml + '</div>'
        : '';

      root.innerHTML =
        '<div class="modal-backdrop" id="active-modal-backdrop">' +
        '<div class="modal-dialog' + sizeCls + '" role="dialog" aria-modal="true">' +
        '<div class="modal-header">' +
        '<div>' +
        '<div class="modal-title">' + Utils.escapeHtml(opts.title || '') + '</div>' +
        (opts.subtitle ? '<div class="modal-subtitle">' + Utils.escapeHtml(opts.subtitle) + '</div>' : '') +
        '</div>' +
        '<button type="button" class="icon-btn" id="modal-close-btn" aria-label="Cerrar">' + icon('x', 18) + '</button>' +
        '</div>' +
        '<div class="modal-body">' + (opts.bodyHtml || '') + '</div>' +
        footerHtml +
        '</div></div>';

      const backdrop = document.getElementById('active-modal-backdrop');
      const closeBtn = document.getElementById('modal-close-btn');
      const close = function () {
        document.body.classList.remove('printing-invoice');
        root.innerHTML = '';
        document.removeEventListener('keydown', onEsc);
        if (typeof opts.onClose === 'function') opts.onClose();
      };
      const onEsc = function (e) {
        if (e.key === 'Escape' && !document.getElementById('confirm-root').innerHTML) close();
      };
      closeBtn.addEventListener('click', close);
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop && opts.closeOnBackdrop !== false) close();
      });
      document.addEventListener('keydown', onEsc);
      if (typeof opts.onOpen === 'function') opts.onOpen(root.querySelector('.modal-dialog'), close);
      return { el: root.querySelector('.modal-dialog'), close: close };
    },

    closeModal() {
      const root = document.getElementById('modal-root');
      if (root) root.innerHTML = '';
      document.body.classList.remove('printing-invoice');
    },

    confirm(opts) {
      const root = document.getElementById('confirm-root');
      if (!root) return;
      const danger = opts.danger !== false;
      root.innerHTML =
        '<div class="modal-backdrop confirm-layer" id="confirm-backdrop">' +
        '<div class="modal-dialog sm" role="alertdialog" aria-modal="true">' +
        '<div class="modal-header">' +
        '<div class="modal-title">' + Utils.escapeHtml(opts.title || 'Confirmar acción') + '</div>' +
        '<button type="button" class="icon-btn" id="confirm-x-btn" aria-label="Cerrar">' + icon('x', 17) + '</button>' +
        '</div>' +
        '<div class="modal-body">' +
        '<p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.55">' +
        Utils.escapeHtml(opts.message || '¿Deseas continuar con esta acción?') +
        '</p>' +
        '</div>' +
        '<div class="modal-footer">' +
        '<button type="button" class="btn btn-secondary" id="confirm-cancel-btn">' + Utils.escapeHtml(opts.cancelText || 'Cancelar') + '</button>' +
        '<button type="button" class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" id="confirm-ok-btn">' +
        Utils.escapeHtml(opts.confirmText || 'Confirmar') + '</button>' +
        '</div></div></div>';

      const close = function () { root.innerHTML = ''; };
      document.getElementById('confirm-x-btn').addEventListener('click', close);
      document.getElementById('confirm-cancel-btn').addEventListener('click', close);
      document.getElementById('confirm-backdrop').addEventListener('click', function (e) {
        if (e.target.id === 'confirm-backdrop') close();
      });
      document.getElementById('confirm-ok-btn').addEventListener('click', function () {
        close();
        if (typeof opts.onConfirm === 'function') opts.onConfirm();
      });
    },

    renderPagination(container, meta, onPageChange) {
      if (!container) return;
      const total = meta.total;
      const page = meta.page;
      const pageSize = meta.pageSize;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
      const end = Math.min(total, page * pageSize);

      if (total === 0) {
        container.innerHTML = '';
        return;
      }

      let btns = '<button type="button" class="page-btn" data-p="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>' + icon('chevronLeft', 14) + '</button>';
      for (let i = 1; i <= totalPages; i++) {
        if (totalPages > 7 && i > 2 && i < totalPages - 1 && Math.abs(i - page) > 1) {
          if (i === 3 || i === totalPages - 2) btns += '<span style="padding:0 4px">…</span>';
          continue;
        }
        btns += '<button type="button" class="page-btn' + (i === page ? ' active' : '') + '" data-p="' + i + '">' + i + '</button>';
      }
      btns += '<button type="button" class="page-btn" data-p="' + (page + 1) + '"' + (page >= totalPages ? ' disabled' : '') + '>' + icon('chevronRight', 14) + '</button>';

      container.innerHTML =
        '<div class="pagination-bar">' +
        '<span>Mostrando <strong>' + start + '–' + end + '</strong> de <strong>' + total + '</strong> registros</span>' +
        '<div class="pagination-controls">' + btns + '</div>' +
        '</div>';

      container.querySelectorAll('.page-btn[data-p]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const p = parseInt(btn.getAttribute('data-p'), 10);
          if (!isNaN(p) && p >= 1 && p <= totalPages && p !== page) {
            onPageChange(p);
          }
        });
      });
    },

    badge(label) {
      const cls = Utils.statusBadgeClass(label);
      return '<span class="badge ' + cls + '"><span class="badge-dot"></span>' + Utils.escapeHtml(label) + '</span>';
    },

    emptyState(iconName, title, desc, actionHtml) {
      return (
        '<div class="empty-state">' +
        '<div class="empty-state-icon">' + icon(iconName || 'package', 22) + '</div>' +
        '<h3>' + Utils.escapeHtml(title) + '</h3>' +
        '<p>' + Utils.escapeHtml(desc) + '</p>' +
        (actionHtml || '') +
        '</div>'
      );
    },

    /**
     * Opens a printable commercial invoice/receipt modal for any sale or service order.
     */
    openReceiptModal(sale) {
      if (!sale) return;
      const store = global.Moto.store;
      const settings = store.get().settings;
      const client = sale.clientId ? store.getClient(sale.clientId) : null;
      const clientName = client ? client.name : 'Cliente mostrador';
      const clientDoc = client ? client.document : 'Consumidor final';
      const clientPhone = client ? (client.phone || '—') : '—';
      const clientAddr = client ? (client.address || '—') : '—';

      const rowsHtml = (sale.items || []).map(function (item) {
        const qty = Number(item.qty) || 1;
        const unit = Number(item.price) || 0;
        return (
          '<tr>' +
          '<td>' + Utils.escapeHtml(item.name) + '</td>' +
          '<td class="text-right tabular">' + qty + '</td>' +
          '<td class="text-right tabular">' + Utils.currency(unit) + '</td>' +
          '<td class="text-right tabular"><strong>' + Utils.currency(qty * unit) + '</strong></td>' +
          '</tr>'
        );
      }).join('');

      const statusBanner = sale.status === 'Anulada'
        ? '<div class="alert alert-danger no-print" style="margin-bottom:1rem">' + icon('ban', 16) + '<div><strong>Comprobante anulado.</strong> Este documento no suma en los reportes de ingresos.</div></div>'
        : '';

      const extraMoto = sale.motoInfo
        ? '<div style="margin-top:4px"><strong>Motocicleta:</strong> ' + Utils.escapeHtml(sale.motoInfo) + '</div>'
        : '';

      const html =
        statusBanner +
        '<div class="invoice-sheet">' +
        '<div class="invoice-header">' +
        '<div class="invoice-brand">' +
        '<div class="invoice-logo">' + icon('brand', 24) + '</div>' +
        '<div>' +
        '<div class="invoice-company-name">' + Utils.escapeHtml(settings.businessName) + '</div>' +
        '<div class="invoice-company-meta">' +
        'NIT: ' + Utils.escapeHtml(settings.nit) + '<br/>' +
        Utils.escapeHtml(settings.address) + '<br/>' +
        'Tel: ' + Utils.escapeHtml(settings.phone) + (settings.email ? ' · ' + Utils.escapeHtml(settings.email) : '') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="invoice-doc-box">' +
        '<div class="invoice-doc-type">' + (sale.type === 'Orden' ? 'Orden de Servicio' : 'Comprobante de Venta') + '</div>' +
        '<div class="invoice-doc-num">' + Utils.escapeHtml(sale.number) + '</div>' +
        '<div style="font-size:0.75rem;color:#4B5563">' + Utils.formatDateTime(sale.date) + '</div>' +
        '</div>' +
        '</div>' +

        '<div class="invoice-meta-grid">' +
        '<div class="invoice-meta-block">' +
        '<h4>Datos del Cliente</h4>' +
        '<div><strong>' + Utils.escapeHtml(clientName) + '</strong></div>' +
        '<div>Doc: ' + Utils.escapeHtml(clientDoc) + '</div>' +
        '<div>Tel: ' + Utils.escapeHtml(clientPhone) + '</div>' +
        '<div>Dir: ' + Utils.escapeHtml(clientAddr) + '</div>' +
        '</div>' +
        '<div class="invoice-meta-block">' +
        '<h4>Información de la Operación</h4>' +
        '<div><strong>Tipo:</strong> ' + Utils.escapeHtml(sale.type || 'POS') + '</div>' +
        '<div><strong>Método de pago:</strong> ' + Utils.escapeHtml(sale.paymentMethod || 'Efectivo') + '</div>' +
        '<div><strong>Estado:</strong> ' + Utils.escapeHtml(sale.status || 'Pagada') + '</div>' +
        extraMoto +
        '</div>' +
        '</div>' +

        '<div class="table-wrap"><table class="invoice-table">' +
        '<thead><tr><th>Descripción</th><th class="text-right">Cant.</th><th class="text-right">V. Unitario</th><th class="text-right">Importe</th></tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody>' +
        '</table></div>' +

        '<div class="invoice-totals">' +
        '<div class="invoice-total-row"><span>Subtotal</span><span class="tabular">' + Utils.currency(sale.subtotal) + '</span></div>' +
        (Number(sale.discount) > 0
          ? '<div class="invoice-total-row" style="color:#991B1B"><span>Descuento</span><span class="tabular">-' + Utils.currency(sale.discount) + '</span></div>'
          : '') +
        '<div class="invoice-total-row grand"><span>TOTAL A PAGAR</span><span class="tabular">' + Utils.currency(sale.total) + '</span></div>' +
        '</div>' +

        '<div class="invoice-footer">' +
        Utils.escapeHtml(settings.receiptFooter || 'Documento comercial de demostración — Sin validez ante la DIAN.') +
        '<div style="margin-top:4px;font-weight:600">Documento comercial no electrónico · Prototipo demostrativo</div>' +
        '</div>' +
        '</div>';

      UI.openModal({
        title: 'Vista previa de comprobante ' + sale.number,
        subtitle: 'Comprobante comercial listo para imprimir',
        size: 'lg',
        bodyHtml: html,
        footerHtml:
          '<button type="button" class="btn btn-secondary" id="rcp-close">Cerrar</button>' +
          '<button type="button" class="btn btn-primary" id="rcp-print">' + icon('printer', 16) + ' Imprimir comprobante</button>',
        onOpen: function (dlg, close) {
          document.body.classList.add('printing-invoice');
          dlg.querySelector('#rcp-close').addEventListener('click', close);
          dlg.querySelector('#rcp-print').addEventListener('click', function () {
            document.body.classList.add('printing-invoice');
            window.print();
          });
        },
        onClose: function () {
          document.body.classList.remove('printing-invoice');
        }
      });
    }
  };

  global.Moto = global.Moto || {};
  global.Moto.ui = UI;
})(window);
