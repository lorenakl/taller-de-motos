/* ============================================================================
   MotoTorque — Reports & Analytics Module
   Date Filters, 6 Reports (Ventas, Compras, Inventario, Gastos, Servicios, Balance)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const Charts = global.Moto.charts;
  const UI = global.Moto.ui;

  const state = {
    tab: 'balance', // balance | sales | purchases | inventory | expenses | services
    from: Utils.daysAgoISO(30),
    to: Utils.todayISO()
  };

  const TABS = [
    { id: 'balance', label: 'Ingresos vs Egresos' },
    { id: 'sales', label: 'Ventas' },
    { id: 'purchases', label: 'Compras' },
    { id: 'inventory', label: 'Inventario' },
    { id: 'expenses', label: 'Gastos' },
    { id: 'services', label: 'Servicios' }
  ];

  const ReportsView = {
    render(container) {
      const paint = function () {
        const s = Store.get();
        const salesF = s.sales.filter(function (x) { return x.status !== 'Anulada' && Utils.dateInRange(x.date, state.from, state.to); });
        const purchasesF = s.purchases.filter(function (x) { return Utils.dateInRange(x.date, state.from, state.to); });
        const expensesF = s.expenses.filter(function (x) { return Utils.dateInRange(x.date, state.from, state.to); });
        const servicesF = s.serviceOrders.filter(function (x) { return Utils.dateInRange(x.createdAt, state.from, state.to); });

        const sumIncome = salesF.reduce(function (a, b) { return a + Number(b.total); }, 0);
        const sumPurchases = purchasesF.reduce(function (a, b) { return a + Number(b.total); }, 0);
        const sumExpenses = expensesF.reduce(function (a, b) { return a + Number(b.amount); }, 0);
        const sumOut = sumPurchases + sumExpenses;
        const net = sumIncome - sumOut;

        let bodyHtml = '';
        let chartFn = null;
        let csvPayload = null;

        if (state.tab === 'balance') {
          bodyHtml =
            '<div class="kpi-grid">' +
            '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Total ingresos</span><span class="kpi-icon success">' + icon('trendingUp', 17) + '</span></div><div class="kpi-value">' + Utils.currency(sumIncome) + '</div><div class="kpi-footer"><span>' + salesF.length + ' comprobante(s)</span></div></div>' +
            '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Total egresos (compras + gastos)</span><span class="kpi-icon danger">' + icon('trendingDown', 17) + '</span></div><div class="kpi-value">' + Utils.currency(sumOut) + '</div><div class="kpi-footer"><span>Compras ' + Utils.currency(sumPurchases) + ' · Gastos ' + Utils.currency(sumExpenses) + '</span></div></div>' +
            '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Resultado neto del periodo</span><span class="kpi-icon ' + (net >= 0 ? 'success' : 'warning') + '">' + icon('dollar', 17) + '</span></div><div class="kpi-value" style="color:' + (net >= 0 ? 'var(--success-text)' : 'var(--danger-text)') + '">' + Utils.currency(net) + '</div><div class="kpi-footer"><span>Ingresos menos egresos</span></div></div>' +
            '</div>' +
            '<div class="grid-2">' +
            '<div class="card"><div class="card-header"><div class="card-title">Comparativo semanal</div></div><div class="card-body"><div class="chart-container" id="rep-bar-chart"></div></div></div>' +
            '<div class="card"><div class="card-header"><div class="card-title">Distribución por método de pago</div></div><div class="card-body"><div class="chart-container" id="rep-donut-chart"></div></div></div>' +
            '</div>';

          csvPayload = {
            name: 'balance_mototorque.csv',
            headers: ['Concepto', 'Valor COP'],
            rows: [['Ingresos por ventas y servicios', sumIncome], ['Compras de inventario', sumPurchases], ['Gastos operativos', sumExpenses], ['Total egresos', sumOut], ['Balance neto', net]]
          };

          chartFn = function () {
            const byWeek = [{ label: 'Sem 1', value: 0, secondary: 0 }, { label: 'Sem 2', value: 0, secondary: 0 }, { label: 'Sem 3', value: 0, secondary: 0 }, { label: 'Sem 4', value: 0, secondary: 0 }];
            const bucket = function (iso) {
              const d = (new Date() - new Date(String(iso).slice(0, 10) + 'T12:00:00')) / 86400000;
              if (d <= 7) return 3;
              if (d <= 14) return 2;
              if (d <= 21) return 1;
              return 0;
            };
            salesF.forEach(function (x) { byWeek[bucket(x.date)].value += Number(x.total) || 0; });
            purchasesF.forEach(function (x) { byWeek[bucket(x.date)].secondary += Number(x.total) || 0; });
            expensesF.forEach(function (x) { byWeek[bucket(x.date)].secondary += Number(x.amount) || 0; });
            Charts.renderBarChart(document.getElementById('rep-bar-chart'), byWeek, { hasSecondary: true, label1: 'Ingresos', label2: 'Egresos', height: 230 });

            const methodMap = {};
            const palette = ['#E0401A', '#111827', '#059669', '#2563EB', '#D97706'];
            salesF.forEach(function (x) {
              const m = x.paymentMethod || 'Efectivo';
              methodMap[m] = (methodMap[m] || 0) + Number(x.total);
            });
            const segs = Object.keys(methodMap).map(function (k, i) { return { label: k, value: methodMap[k], color: palette[i % palette.length] }; });
            Charts.renderDonutChart(document.getElementById('rep-donut-chart'), segs, { centerLabel: 'Ingresos' });
          };
        } else if (state.tab === 'sales') {
          const rowsHtml = salesF.length ? salesF.map(function (x) {
            const c = x.clientId ? Store.getClient(x.clientId) : null;
            return '<tr><td class="mono">' + Utils.escapeHtml(x.number) + '</td><td>' + Utils.formatDate(x.date) + '</td><td>' + Utils.escapeHtml(x.type) + '</td><td>' + (c ? Utils.escapeHtml(c.name) : 'Mostrador') + '</td><td>' + Utils.escapeHtml(x.paymentMethod) + '</td><td class="text-right tabular"><strong>' + Utils.currency(x.total) + '</strong></td></tr>';
          }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:1.5rem">Sin ventas en este rango.</td></tr>';
          bodyHtml = '<div class="card"><div class="card-header"><div class="card-title">Reporte de Ventas (' + salesF.length + ')</div><strong class="tabular">' + Utils.currency(sumIncome) + '</strong></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Consecutivo</th><th>Fecha</th><th>Tipo</th><th>Cliente</th><th>Método</th><th class="text-right">Total</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>';
          csvPayload = { name: 'reporte_ventas.csv', headers: ['Número', 'Fecha', 'Tipo', 'Método', 'Total'], rows: salesF.map(function (x) { return [x.number, Utils.formatDate(x.date), x.type, x.paymentMethod, x.total]; }) };
        } else if (state.tab === 'purchases') {
          const rowsHtml = purchasesF.length ? purchasesF.map(function (x) {
            const sup = Store.getSupplier(x.supplierId);
            return '<tr><td class="mono">' + Utils.escapeHtml(x.number) + '</td><td>' + Utils.formatDate(x.date) + '</td><td>' + (sup ? Utils.escapeHtml(sup.company) : '—') + '</td><td class="text-center tabular">' + (x.items ? x.items.length : 0) + ' ref.</td><td class="text-right tabular"><strong>' + Utils.currency(x.total) + '</strong></td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:1.5rem">Sin compras en este rango.</td></tr>';
          bodyHtml = '<div class="card"><div class="card-header"><div class="card-title">Reporte de Compras (' + purchasesF.length + ')</div><strong class="tabular">' + Utils.currency(sumPurchases) + '</strong></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Número</th><th>Fecha</th><th>Proveedor</th><th class="text-center">Referencias</th><th class="text-right">Total</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>';
          csvPayload = { name: 'reporte_compras.csv', headers: ['Número', 'Fecha', 'Total'], rows: purchasesF.map(function (x) { return [x.number, Utils.formatDate(x.date), x.total]; }) };
        } else if (state.tab === 'inventory') {
          const totalCost = s.products.reduce(function (a, p) { return a + p.stock * p.cost; }, 0);
          const totalRetail = s.products.reduce(function (a, p) { return a + p.stock * p.price; }, 0);
          const rowsHtml = s.products.map(function (p) {
            return '<tr><td class="mono">' + Utils.escapeHtml(p.code) + '</td><td>' + Utils.escapeHtml(p.name) + '</td><td>' + Utils.escapeHtml(p.category) + '</td><td class="text-center tabular">' + p.stock + '</td><td class="text-right tabular">' + Utils.currency(p.stock * p.cost) + '</td><td>' + UI.badge(Store.getStockStatus(p)) + '</td></tr>';
          }).join('');
          bodyHtml =
            '<div class="kpi-grid">' +
            '<div class="kpi-card"><div class="kpi-label">Total referencias</div><div class="kpi-value">' + s.products.length + '</div></div>' +
            '<div class="kpi-card"><div class="kpi-label">Valorizado a costo</div><div class="kpi-value">' + Utils.currency(totalCost) + '</div></div>' +
            '<div class="kpi-card"><div class="kpi-label">Potencial venta</div><div class="kpi-value" style="color:var(--success-text)">' + Utils.currency(totalRetail) + '</div></div>' +
            '</div>' +
            '<div class="card"><div class="card-header"><div class="card-title">Estado actual del inventario</div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Código</th><th>Producto</th><th>Categoría</th><th class="text-center">Stock</th><th class="text-right">Valor costo</th><th>Estado</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>';
          csvPayload = { name: 'reporte_inventario.csv', headers: ['Código', 'Producto', 'Categoría', 'Stock', 'Valor Costo', 'Estado'], rows: s.products.map(function (p) { return [p.code, p.name, p.category, p.stock, p.stock * p.cost, Store.getStockStatus(p)]; }) };
        } else if (state.tab === 'expenses') {
          const rowsHtml = expensesF.length ? expensesF.map(function (e) {
            return '<tr><td>' + Utils.formatDate(e.date) + '</td><td><span class="badge badge-neutral">' + Utils.escapeHtml(e.category) + '</span></td><td>' + Utils.escapeHtml(e.description) + '</td><td>' + Utils.escapeHtml(e.paymentMethod) + '</td><td class="text-right tabular" style="color:var(--danger-text)"><strong>' + Utils.currency(e.amount) + '</strong></td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:1.5rem">Sin gastos en este rango.</td></tr>';
          bodyHtml = '<div class="card"><div class="card-header"><div class="card-title">Reporte de Gastos (' + expensesF.length + ')</div><strong class="tabular" style="color:var(--danger-text)">' + Utils.currency(sumExpenses) + '</strong></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th>Método</th><th class="text-right">Valor</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>';
          csvPayload = { name: 'reporte_gastos.csv', headers: ['Fecha', 'Categoría', 'Descripción', 'Método', 'Valor'], rows: expensesF.map(function (e) { return [Utils.formatDate(e.date), e.category, e.description, e.paymentMethod, e.amount]; }) };
        } else if (state.tab === 'services') {
          const sumSrv = servicesF.reduce(function (a, b) { return a + Number(b.total); }, 0);
          const rowsHtml = servicesF.length ? servicesF.map(function (o) {
            const m = Store.getMoto(o.motoId);
            return '<tr><td class="mono">' + Utils.escapeHtml(o.number) + '</td><td>' + Utils.formatDate(o.createdAt) + '</td><td>' + (m ? '<span class="plate-badge">' + Utils.escapeHtml(m.plate) + '</span> ' + Utils.escapeHtml(m.brand) : '—') + '</td><td>' + Utils.escapeHtml(o.technician || '—') + '</td><td>' + UI.badge(o.status) + '</td><td class="text-right tabular"><strong>' + Utils.currency(o.total) + '</strong></td></tr>';
          }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:1.5rem">Sin órdenes en este rango.</td></tr>';
          bodyHtml = '<div class="card"><div class="card-header"><div class="card-title">Reporte de Servicios (' + servicesF.length + ')</div><strong class="tabular">' + Utils.currency(sumSrv) + '</strong></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Orden</th><th>Fecha</th><th>Moto</th><th>Técnico</th><th>Estado</th><th class="text-right">Total</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>';
          csvPayload = { name: 'reporte_servicios.csv', headers: ['Orden', 'Fecha', 'Técnico', 'Estado', 'Total'], rows: servicesF.map(function (o) { return [o.number, Utils.formatDate(o.createdAt), o.technician, o.status, o.total]; }) };
        }

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Reportes y Analítica</h1><p>Filtra por fechas, consulta gráficas comparativas y exporta tus informes.</p></div>' +
          '<div class="view-header-actions">' +
          '<button type="button" class="btn btn-secondary" id="rep-print">' + icon('printer', 15) + 'Imprimir</button>' +
          '<button type="button" class="btn btn-primary" id="rep-csv">' + icon('download', 15) + 'Exportar CSV</button>' +
          '</div></div>' +

          '<div class="card no-print" style="margin-bottom:1.25rem">' +
          '<div class="toolbar">' +
          '<div class="tabs-bar">' +
          TABS.map(function (t) { return '<button type="button" class="tab-btn' + (state.tab === t.id ? ' active' : '') + '" data-tab="' + t.id + '">' + t.label + '</button>'; }).join('') +
          '</div>' +
          '<div class="date-range-row">' +
          '<label class="date-range-field"><span>Desde</span><input type="date" id="rep-from" class="select-inline" value="' + state.from + '" /></label>' +
          '<label class="date-range-field"><span>Hasta</span><input type="date" id="rep-to" class="select-inline" value="' + state.to + '" /></label>' +
          '</div>' +
          '</div></div>' +

          bodyHtml;

        if (chartFn) chartFn();

        container.querySelectorAll('[data-tab]').forEach(function (btn) {
          btn.addEventListener('click', function () { state.tab = btn.getAttribute('data-tab'); paint(); });
        });
        container.querySelector('#rep-from').addEventListener('change', function (e) { state.from = e.target.value; paint(); });
        container.querySelector('#rep-to').addEventListener('change', function (e) { state.to = e.target.value; paint(); });
        container.querySelector('#rep-print').addEventListener('click', function () { window.print(); });
        container.querySelector('#rep-csv').addEventListener('click', function () {
          if (csvPayload) {
            Utils.exportCSV(csvPayload.name, csvPayload.headers, csvPayload.rows);
            UI.toast('Reporte exportado en CSV.', 'success');
          }
        });
      };

      paint();
    }
  };

  global.Moto.app.registerView('reports', ReportsView);
})(window);
