/* ============================================================================
   MotoTorque — Dashboard Module
   KPIs, Sales Chart, Top Products, Recent Movements & Activity Feed
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const Charts = global.Moto.charts;
  const UI = global.Moto.ui;

  let chartRange = 7;

  function buildSalesSeries(days) {
    const s = Store.get();
    const map = {};
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const iso = Utils.daysAgoISO(i);
      map[iso] = 0;
      const parts = iso.split('-');
      out.push({ iso: iso, label: parts[2] + '/' + parts[1], tooltipTitle: Utils.formatDate(iso), value: 0 });
    }
    s.sales.forEach(function (sale) {
      if (sale.status === 'Anulada') return;
      const day = String(sale.date || '').slice(0, 10);
      if (map[day] !== undefined) map[day] += Number(sale.total) || 0;
    });
    out.forEach(function (item) { item.value = map[item.iso] || 0; });
    return out;
  }

  function getTopProducts() {
    const s = Store.get();
    const tally = {};
    s.sales.forEach(function (sale) {
      if (sale.status === 'Anulada') return;
      (sale.items || []).forEach(function (it) {
        if (!it.productId) return;
        if (!tally[it.productId]) {
          tally[it.productId] = { name: it.name, qty: 0, revenue: 0 };
        }
        tally[it.productId].qty += Number(it.qty) || 0;
        tally[it.productId].revenue += (Number(it.qty) || 0) * (Number(it.price) || 0);
      });
    });
    return Object.values(tally).sort(function (a, b) { return b.revenue - a.revenue; }).slice(0, 5);
  }

  function getRecentMovements() {
    const s = Store.get();
    const rows = [];
    s.sales.slice(0, 6).forEach(function (sal) {
      const c = sal.clientId ? Store.getClient(sal.clientId) : null;
      rows.push({
        date: sal.date,
        ref: sal.number,
        concept: (sal.type === 'Servicio' ? 'Servicio · ' : 'Venta POS · ') + (c ? c.name : 'Cliente mostrador'),
        type: 'Ingreso',
        amount: Number(sal.total) || 0,
        status: sal.status,
        sale: sal
      });
    });
    s.expenses.slice(0, 4).forEach(function (exp) {
      rows.push({
        date: exp.date + 'T12:00:00',
        ref: exp.category,
        concept: exp.description,
        type: 'Egreso',
        amount: -(Number(exp.amount) || 0),
        status: 'Registrado',
        sale: null
      });
    });
    return rows.sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 7);
  }

  const DashboardView = {
    render(container) {
      const s = Store.get();
      const today = Utils.todayISO();
      const curMonth = Utils.currentMonthKey();

      const totalProducts = s.products.length;
      const lowStockCount = Store.getLowStockProducts().length;
      const todaySales = s.sales
        .filter(function (x) { return x.status !== 'Anulada' && String(x.date).slice(0, 10) === today; })
        .reduce(function (a, b) { return a + (Number(b.total) || 0); }, 0);
      const todaySalesCount = s.sales
        .filter(function (x) { return x.status !== 'Anulada' && String(x.date).slice(0, 10) === today; }).length;
      const monthRevenue = s.sales
        .filter(function (x) { return x.status !== 'Anulada' && Utils.monthKey(x.date) === curMonth; })
        .reduce(function (a, b) { return a + (Number(b.total) || 0); }, 0);
      const totalServices = s.serviceOrders.length;
      const activeServices = s.serviceOrders.filter(function (o) { return o.status === 'Pendiente' || o.status === 'En reparación'; }).length;
      const monthExpenses = s.expenses
        .filter(function (e) { return Utils.monthKey(e.date) === curMonth; })
        .reduce(function (a, b) { return a + (Number(b.amount) || 0); }, 0);

      const topProducts = getTopProducts();
      const maxTopRev = topProducts.length ? Math.max.apply(null, topProducts.map(function (t) { return t.revenue; })) : 1;
      const movements = getRecentMovements();

      const topHtml = topProducts.length
        ? topProducts.map(function (p, i) {
          const pct = Math.max(8, Math.round((p.revenue / maxTopRev) * 100));
          return (
            '<div class="ranked-item">' +
            '<div class="ranked-item-head">' +
            '<span class="ranked-item-name">' + (i + 1) + '. ' + Utils.escapeHtml(p.name) + '</span>' +
            '<span class="ranked-item-val">' + Utils.currency(p.revenue) + '</span>' +
            '</div>' +
            '<div class="progress-track"><div class="progress-fill' + (i > 1 ? ' dark' : '') + '" style="width:' + pct + '%"></div></div>' +
            '<span style="font-size:0.71875rem;color:var(--text-muted)">' + p.qty + ' unidades vendidas</span>' +
            '</div>'
          );
        }).join('')
        : '<div style="font-size:0.8125rem;color:var(--text-muted)">Aún no hay ventas registradas.</div>';

      const movRowsHtml = movements.map(function (m, idx) {
        const isIn = m.type === 'Ingreso';
        return (
          '<tr>' +
          '<td><div class="cell-primary mono" style="font-size:0.78125rem">' + Utils.escapeHtml(m.ref) + '</div><div class="cell-sub">' + Utils.formatDate(m.date) + '</div></td>' +
          '<td><div style="font-weight:500;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + Utils.escapeHtml(m.concept) + '</div></td>' +
          '<td><span class="badge ' + (isIn ? 'badge-success' : 'badge-danger') + '">' + (isIn ? 'Ingreso' : 'Egreso') + '</span></td>' +
          '<td class="text-right tabular" style="font-weight:700;color:' + (m.status === 'Anulada' ? 'var(--text-light)' : (isIn ? 'var(--success-text)' : 'var(--danger-text)')) + '">' +
          (isIn ? '+' : '') + Utils.currency(m.amount) + '</td>' +
          '<td class="text-right">' + (m.sale ? '<button type="button" class="icon-btn" data-view-rcp="' + idx + '" title="Ver comprobante">' + icon('eye', 15) + '</button>' : '—') + '</td>' +
          '</tr>'
        );
      }).join('');

      const actIcons = {
        sale: 'dollar',
        service: 'wrench',
        expense: 'trendingDown',
        inventory: 'alert',
        purchase: 'bag',
        info: 'info'
      };
      const actHtml = s.activities.slice(0, 6).map(function (a) {
        return (
          '<div class="activity-item">' +
          '<div class="activity-icon ' + (a.type || 'info') + '">' + icon(actIcons[a.type] || 'info', 14) + '</div>' +
          '<div class="activity-body">' +
          '<div class="activity-text">' + Utils.escapeHtml(a.text) + '</div>' +
          '<div class="activity-time">' + Utils.relativeTime(a.date) + '</div>' +
          '</div></div>'
        );
      }).join('');

      container.innerHTML =
        '<div class="view-header">' +
        '<div class="view-header-title">' +
        '<h1>Resumen general</h1>' +
        '<p>Estado operativo de ' + Utils.escapeHtml(s.settings.businessName) + ' al ' + Utils.formatDate(today) + '.</p>' +
        '</div>' +
        '<div class="view-header-actions">' +
        '<button type="button" class="btn btn-secondary" id="dash-go-service">' + icon('wrench', 15) + 'Nueva orden</button>' +
        '<button type="button" class="btn btn-primary" id="dash-go-pos">' + icon('pos', 15) + 'Nueva venta</button>' +
        '</div>' +
        '</div>' +

        '<section class="kpi-grid kpi-grid-6">' +
        '<div class="kpi-card" style="cursor:pointer" id="kpi-products">' +
        '<div class="kpi-top"><span class="kpi-label">Productos registrados</span><span class="kpi-icon">' + icon('package', 18) + '</span></div>' +
        '<div class="kpi-value">' + Utils.number(totalProducts) + '</div>' +
        '<div class="kpi-footer"><span>Referencias activas en catálogo</span><span class="kpi-trend up">Inventario</span></div>' +
        '</div>' +

        '<div class="kpi-card" style="cursor:pointer" id="kpi-low">' +
        '<div class="kpi-top"><span class="kpi-label">Existencias bajas</span><span class="kpi-icon ' + (lowStockCount > 0 ? 'warning' : 'success') + '">' + icon('alert', 18) + '</span></div>' +
        '<div class="kpi-value">' + Utils.number(lowStockCount) + '</div>' +
        '<div class="kpi-footer"><span>Requieren reposición pronta</span><span class="kpi-trend ' + (lowStockCount > 0 ? 'warn' : 'up') + '">' + (lowStockCount > 0 ? 'Revisar' : 'OK') + '</span></div>' +
        '</div>' +

        '<div class="kpi-card" style="cursor:pointer" id="kpi-today">' +
        '<div class="kpi-top"><span class="kpi-label">Ventas del día</span><span class="kpi-icon accent">' + icon('pos', 18) + '</span></div>' +
        '<div class="kpi-value">' + Utils.currency(todaySales) + '</div>' +
        '<div class="kpi-footer"><span>' + todaySalesCount + ' comprobante(s) hoy</span><span class="kpi-trend up">Hoy</span></div>' +
        '</div>' +

        '<div class="kpi-card">' +
        '<div class="kpi-top"><span class="kpi-label">Ingresos del mes</span><span class="kpi-icon success">' + icon('trendingUp', 18) + '</span></div>' +
        '<div class="kpi-value">' + Utils.currency(monthRevenue) + '</div>' +
        '<div class="kpi-footer"><span>Ventas POS y servicios cobrados</span><span class="kpi-trend up">Mes actual</span></div>' +
        '</div>' +

        '<div class="kpi-card" style="cursor:pointer" id="kpi-services">' +
        '<div class="kpi-top"><span class="kpi-label">Servicios realizados</span><span class="kpi-icon info">' + icon('wrench', 18) + '</span></div>' +
        '<div class="kpi-value">' + Utils.number(totalServices) + '</div>' +
        '<div class="kpi-footer"><span>' + activeServices + ' en proceso en taller</span><span class="kpi-trend warn">' + activeServices + ' activas</span></div>' +
        '</div>' +

        '<div class="kpi-card" style="cursor:pointer" id="kpi-expenses">' +
        '<div class="kpi-top"><span class="kpi-label">Gastos registrados</span><span class="kpi-icon danger">' + icon('trendingDown', 18) + '</span></div>' +
        '<div class="kpi-value">' + Utils.currency(monthExpenses) + '</div>' +
        '<div class="kpi-footer"><span>Egresos operativos del mes</span><span class="kpi-trend down">Egresos</span></div>' +
        '</div>' +
        '</section>' +

        '<section class="grid-dash-main">' +
        '<div class="card">' +
        '<div class="card-header">' +
        '<div><div class="card-title">Tendencia de ventas</div><div class="card-subtitle">Ingresos acumulados por día (ventas POS y servicios)</div></div>' +
        '<div class="tabs-bar">' +
        '<button type="button" class="tab-btn' + (chartRange === 7 ? ' active' : '') + '" data-range="7">7 días</button>' +
        '<button type="button" class="tab-btn' + (chartRange === 14 ? ' active' : '') + '" data-range="14">14 días</button>' +
        '<button type="button" class="tab-btn' + (chartRange === 30 ? ' active' : '') + '" data-range="30">30 días</button>' +
        '</div>' +
        '</div>' +
        '<div class="card-body"><div class="chart-container" id="dash-sales-chart"></div></div>' +
        '</div>' +

        '<div class="card">' +
        '<div class="card-header">' +
        '<div><div class="card-title">Productos más vendidos</div><div class="card-subtitle">Top 5 por ingresos generados</div></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="dash-see-inv">Ver todos</button>' +
        '</div>' +
        '<div class="card-body"><div class="ranked-list">' + topHtml + '</div></div>' +
        '</div>' +
        '</section>' +

        '<section class="grid-dash-bottom">' +
        '<div class="card">' +
        '<div class="card-header">' +
        '<div><div class="card-title">Últimos movimientos</div><div class="card-subtitle">Ingresos y egresos recientes</div></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="dash-see-rcp">Comprobantes</button>' +
        '</div>' +
        '<div class="table-wrap">' +
        '<table class="data-table compact">' +
        '<thead><tr><th>Referencia</th><th>Concepto</th><th>Tipo</th><th class="text-right">Monto</th><th class="text-right"></th></tr></thead>' +
        '<tbody>' + movRowsHtml + '</tbody>' +
        '</table>' +
        '</div>' +
        '</div>' +

        '<div class="card">' +
        '<div class="card-header">' +
        '<div><div class="card-title">Actividad reciente</div><div class="card-subtitle">Bitácora operativa en tiempo real</div></div>' +
        '</div>' +
        '<div class="card-body"><div class="activity-list">' + actHtml + '</div></div>' +
        '</div>' +
        '</section>';

      const chartEl = document.getElementById('dash-sales-chart');
      Charts.renderBarChart(chartEl, buildSalesSeries(chartRange), { height: 255 });

      container.querySelectorAll('[data-range]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          chartRange = parseInt(btn.getAttribute('data-range'), 10);
          container.querySelectorAll('[data-range]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          Charts.renderBarChart(chartEl, buildSalesSeries(chartRange), { height: 255 });
        });
      });

      document.getElementById('dash-go-pos').addEventListener('click', function () { global.Moto.app.navigate('pos'); });
      document.getElementById('dash-go-service').addEventListener('click', function () { global.Moto.app.navigate('services', { openNew: true }); });
      document.getElementById('dash-see-inv').addEventListener('click', function () { global.Moto.app.navigate('inventory'); });
      document.getElementById('dash-see-rcp').addEventListener('click', function () { global.Moto.app.navigate('receipts'); });

      document.getElementById('kpi-products').addEventListener('click', function () { global.Moto.app.navigate('inventory'); });
      document.getElementById('kpi-low').addEventListener('click', function () { global.Moto.app.navigate('inventory', { filter: 'Stock bajo' }); });
      document.getElementById('kpi-today').addEventListener('click', function () { global.Moto.app.navigate('receipts'); });
      document.getElementById('kpi-services').addEventListener('click', function () { global.Moto.app.navigate('services'); });
      document.getElementById('kpi-expenses').addEventListener('click', function () { global.Moto.app.navigate('expenses'); });

      container.querySelectorAll('[data-view-rcp]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const m = movements[parseInt(btn.getAttribute('data-view-rcp'), 10)];
          if (m && m.sale) UI.openReceiptModal(m.sale);
        });
      });
    }
  };

  global.Moto.app.registerView('dashboard', DashboardView);
})(window);
