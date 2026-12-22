/* ============================================================================
   MotoTorque — Commercial Receipts / Invoices Module (No DIAN)
   Search, Filter, Preview, Print & Void (with optional stock restore)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  const state = { search: '', type: 'ALL', status: 'ALL', page: 1, pageSize: 10 };

  const ReceiptsView = {
    render(container) {
      const paint = function () {
        const s = Store.get();
        const q = Utils.normalize(state.search);
        const filtered = s.sales.filter(function (sal) {
          if (state.type !== 'ALL' && sal.type !== state.type) return false;
          if (state.status !== 'ALL' && sal.status !== state.status) return false;
          if (q) {
            const c = sal.clientId ? Store.getClient(sal.clientId) : null;
            const hay = Utils.normalize(sal.number + ' ' + sal.paymentMethod + ' ' + (c ? c.name + ' ' + c.document : 'mostrador'));
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        const totalValid = filtered.filter(function (x) { return x.status !== 'Anulada'; }).reduce(function (a, b) { return a + Number(b.total); }, 0);
        const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
        if (state.page > totalPages) state.page = totalPages;
        const rows = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

        const tbody = rows.length
          ? rows.map(function (sal) {
            const c = sal.clientId ? Store.getClient(sal.clientId) : null;
            return (
              '<tr>' +
              '<td><div class="cell-primary mono">' + Utils.escapeHtml(sal.number) + '</div><div class="cell-sub">' + Utils.formatDateTime(sal.date) + '</div></td>' +
              '<td><span class="badge ' + (sal.type === 'Servicio' ? 'badge-info' : 'badge-neutral') + '">' + Utils.escapeHtml(sal.type || 'POS') + '</span></td>' +
              '<td><div class="cell-primary">' + (c ? Utils.escapeHtml(c.name) : 'Cliente mostrador') + '</div><div class="cell-sub">' + (c ? Utils.escapeHtml(c.document) : 'Consumidor final') + '</div></td>' +
              '<td>' + Utils.escapeHtml(sal.paymentMethod || 'Efectivo') + '</td>' +
              '<td>' + UI.badge(sal.status || 'Pagada') + '</td>' +
              '<td class="text-right tabular"><strong>' + Utils.currency(sal.total) + '</strong>' + (sal.discount > 0 ? '<div class="cell-sub">Desc: -' + Utils.currency(sal.discount) + '</div>' : '') + '</td>' +
              '<td class="text-right"><div class="cell-actions">' +
              '<button type="button" class="icon-btn accent" data-view="' + sal.id + '" title="Ver e imprimir">' + icon('printer', 15) + '</button>' +
              (sal.status !== 'Anulada' ? '<button type="button" class="icon-btn danger" data-void="' + sal.id + '" title="Anular comprobante">' + icon('ban', 15) + '</button>' : '') +
              '</div></td>' +
              '</tr>'
            );
          }).join('')
          : '<tr><td colspan="7">' + UI.emptyState('receipt', 'No hay comprobantes', 'Las ventas del POS y órdenes cobradas aparecerán aquí.') + '</td></tr>';

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Comprobantes Comerciales</h1><p>Historial de facturas comerciales no electrónicas listas para consulta e impresión.</p></div>' +
          '<div class="view-header-actions">' +
          '<button type="button" class="btn btn-secondary" id="rcp-export">' + icon('download', 15) + 'Exportar CSV</button>' +
          '<button type="button" class="btn btn-primary" id="rcp-new-sale">' + icon('pos', 15) + 'Nueva venta</button>' +
          '</div></div>' +

          '<div class="alert alert-info">' + icon('info', 16) + '<div><strong>Facturación comercial simple:</strong> estos comprobantes utilizan numeración consecutiva demostrativa (prefijo <code>' + Utils.escapeHtml(s.settings.receiptPrefix) + '</code>) sin integración DIAN.</div></div>' +

          '<div class="card">' +
          '<div class="toolbar">' +
          '<div class="toolbar-group">' +
          '<div class="search-box"><span class="search-box-icon">' + icon('search', 15) + '</span>' +
          '<input type="text" id="rcp-search" placeholder="Buscar por consecutivo, cliente o método..." value="' + Utils.escapeHtml(state.search) + '" /></div>' +
          '<select id="rcp-type" class="select-inline">' +
          '<option value="ALL"' + (state.type === 'ALL' ? ' selected' : '') + '>Todos los orígenes</option>' +
          '<option value="POS"' + (state.type === 'POS' ? ' selected' : '') + '>Ventas POS</option>' +
          '<option value="Servicio"' + (state.type === 'Servicio' ? ' selected' : '') + '>Servicios Taller</option>' +
          '</select>' +
          '<select id="rcp-status" class="select-inline">' +
          '<option value="ALL"' + (state.status === 'ALL' ? ' selected' : '') + '>Todos los estados</option>' +
          '<option value="Pagada"' + (state.status === 'Pagada' ? ' selected' : '') + '>Pagada</option>' +
          '<option value="Anulada"' + (state.status === 'Anulada' ? ' selected' : '') + '>Anulada</option>' +
          '</select>' +
          '</div>' +
          '<span class="tabular" style="font-size:0.8125rem;color:var(--text-secondary)">Total vigente: <strong>' + Utils.currency(totalValid) + '</strong></span>' +
          '</div>' +

          '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Consecutivo</th><th>Origen</th><th>Cliente</th><th>Método</th><th>Estado</th><th class="text-right">Total</th><th class="text-right">Acciones</th></tr></thead>' +
          '<tbody>' + tbody + '</tbody>' +
          '</table></div><div id="rcp-pagination"></div></div>';

        UI.renderPagination(container.querySelector('#rcp-pagination'), { total: filtered.length, page: state.page, pageSize: state.pageSize }, function (p) { state.page = p; paint(); });

        const searchEl = container.querySelector('#rcp-search');
        searchEl.addEventListener('input', Utils.debounce(function () {
          state.search = searchEl.value; state.page = 1; paint();
          const f = container.querySelector('#rcp-search');
          if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
        }, 180));
        container.querySelector('#rcp-type').addEventListener('change', function (e) { state.type = e.target.value; state.page = 1; paint(); });
        container.querySelector('#rcp-status').addEventListener('change', function (e) { state.status = e.target.value; state.page = 1; paint(); });
        container.querySelector('#rcp-new-sale').addEventListener('click', function () { global.Moto.app.navigate('pos'); });
        container.querySelector('#rcp-export').addEventListener('click', function () {
          Utils.exportCSV('comprobantes_mototorque.csv', ['Consecutivo', 'Fecha', 'Origen', 'Cliente', 'Método', 'Subtotal', 'Descuento', 'Total', 'Estado'], filtered.map(function (sal) {
            const c = sal.clientId ? Store.getClient(sal.clientId) : null;
            return [sal.number, Utils.formatDateTime(sal.date), sal.type, c ? c.name : 'Cliente mostrador', sal.paymentMethod, sal.subtotal, sal.discount, sal.total, sal.status];
          }));
          UI.toast('Reporte CSV exportado.', 'success');
        });
        container.querySelectorAll('[data-view]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const sal = s.sales.find(function (x) { return x.id === btn.getAttribute('data-view'); });
            if (sal) UI.openReceiptModal(sal);
          });
        });
        container.querySelectorAll('[data-void]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const sal = s.sales.find(function (x) { return x.id === btn.getAttribute('data-void'); });
            if (!sal) return;
            UI.confirm({
              title: 'Anular comprobante ' + sal.number,
              message: 'Se marcará como Anulado y se reintegrarán las existencias de los productos incluidos (si aplica).',
              confirmText: 'Sí, anular',
              onConfirm: function () {
                sal.status = 'Anulada';
                if (sal.type === 'POS') {
                  (sal.items || []).forEach(function (it) {
                    if (it.productId) Store.adjustStock(it.productId, Number(it.qty) || 0);
                  });
                }
                Store.logActivity('info', 'Comprobante anulado: ' + sal.number);
                Store.save();
                UI.toast('Comprobante ' + sal.number + ' anulado.', 'warning');
                paint();
              }
            });
          });
        });
      };

      paint();
    }
  };

  global.Moto.app.registerView('receipts', ReceiptsView);
})(window);
