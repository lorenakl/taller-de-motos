/* ============================================================================
   MotoTorque — App Shell, Navigation Router, Global Search & Notifications
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  const NAV_GROUPS = [
    {
      label: 'General',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', group: 'General' }
      ]
    },
    {
      label: 'Operación',
      items: [
        { id: 'pos', label: 'Punto de Venta', icon: 'pos', group: 'Operación' },
        { id: 'services', label: 'Servicios del Taller', icon: 'wrench', group: 'Operación', badgeKey: 'openOrders' },
        { id: 'inventory', label: 'Inventario', icon: 'package', group: 'Operación', badgeKey: 'lowStock', badgeClass: 'warning' },
        { id: 'receipts', label: 'Comprobantes', icon: 'receipt', group: 'Operación' }
      ]
    },
    {
      label: 'Relaciones',
      items: [
        { id: 'clients', label: 'Clientes', icon: 'users', group: 'Relaciones' },
        { id: 'suppliers', label: 'Proveedores', icon: 'truck', group: 'Relaciones' },
        { id: 'purchases', label: 'Compras', icon: 'bag', group: 'Relaciones' }
      ]
    },
    {
      label: 'Finanzas',
      items: [
        { id: 'cash', label: 'Caja', icon: 'wallet', group: 'Finanzas' },
        { id: 'expenses', label: 'Gastos', icon: 'trendingDown', group: 'Finanzas' },
        { id: 'reports', label: 'Reportes', icon: 'chart', group: 'Finanzas' }
      ]
    },
    {
      label: 'Sistema',
      items: [
        { id: 'settings', label: 'Configuración', icon: 'settings', group: 'Sistema' }
      ]
    }
  ];

  const ALL_NAV = [];
  NAV_GROUPS.forEach(function (g) { g.items.forEach(function (it) { ALL_NAV.push(it); }); });

  let currentRoute = 'dashboard';
  let currentUser = null;
  let sidebarCollapsed = false;

  const App = {
    views: {},

    registerView(id, viewObj) {
      App.views[id] = viewObj;
    },

    getCurrentRoute() {
      return currentRoute;
    },

    getBadges() {
      const s = Store.get();
      return {
        openOrders: s.serviceOrders.filter(function (o) { return o.status === 'Pendiente' || o.status === 'En reparación'; }).length,
        lowStock: Store.getLowStockProducts().length
      };
    },

    navigate(route, params) {
      if (!App.views[route]) route = 'dashboard';
      currentRoute = route;
      const meta = ALL_NAV.find(function (n) { return n.id === route; }) || ALL_NAV[0];

      // Close mobile drawer
      const sidebar = document.getElementById('app-sidebar');
      const backdrop = document.getElementById('sidebar-backdrop');
      if (sidebar) sidebar.classList.remove('mobile-open');
      if (backdrop) backdrop.classList.remove('show');

      // Update active nav item
      document.querySelectorAll('.nav-item[data-route]').forEach(function (el) {
        el.classList.toggle('active', el.getAttribute('data-route') === route);
      });

      // Update topbar title
      const crumb = document.getElementById('topbar-breadcrumb');
      const title = document.getElementById('topbar-title');
      if (crumb) crumb.textContent = meta.group + ' /';
      if (title) title.textContent = meta.label;

      App.refreshChrome();

      const container = document.getElementById('main-content');
      if (container && App.views[route]) {
        container.innerHTML = '';
        App.views[route].render(container, params || {});
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },

    refreshChrome() {
      const badges = App.getBadges();
      const s = Store.get();
      const cashSum = Store.getCashSummary();

      // Update brand name in sidebar
      const brandName = document.getElementById('sidebar-brand-name');
      if (brandName) brandName.textContent = s.settings.businessName.split(' ')[0] || 'MotoTorque';

      // Update nav badges
      document.querySelectorAll('.nav-item[data-route]').forEach(function (el) {
        const key = el.getAttribute('data-badge-key');
        const old = el.querySelector('.nav-badge');
        if (old) old.remove();
        if (key && badges[key] > 0) {
          const b = document.createElement('span');
          b.className = 'nav-badge' + (el.getAttribute('data-badge-cls') ? ' ' + el.getAttribute('data-badge-cls') : '');
          b.textContent = badges[key];
          el.appendChild(b);
        }
      });

      // Cash pill
      const cashPill = document.getElementById('topbar-cash-pill');
      if (cashPill) {
        cashPill.className = 'cash-status-pill' + (cashSum.isOpen ? '' : ' closed');
        cashPill.innerHTML = '<span class="cash-status-dot"></span><span class="cash-status-label">' + (cashSum.isOpen ? 'Caja abierta' : 'Caja cerrada') + '</span>';
      }

      // Notification count
      const pendingOrders = s.serviceOrders.filter(function (o) { return o.status === 'Pendiente'; }).length;
      const readyOrders = s.serviceOrders.filter(function (o) { return o.status === 'Finalizada'; }).length;
      const totalAlerts = badges.lowStock + pendingOrders + readyOrders;
      const countEl = document.getElementById('topbar-notif-count');
      if (countEl) {
        countEl.textContent = totalAlerts;
        countEl.classList.toggle('hidden', totalAlerts === 0);
      }
    },

    renderShell(user) {
      currentUser = user;
      const authRoot = document.getElementById('auth-root');
      const appRoot = document.getElementById('app-root');
      authRoot.classList.add('hidden');
      authRoot.innerHTML = '';
      appRoot.classList.remove('hidden');

      const s = Store.get();
      const shortBrand = s.settings.businessName.split(' ')[0] || 'MotoTorque';

      const navHtml = NAV_GROUPS.map(function (grp) {
        return (
          '<div class="nav-group">' +
          '<div class="nav-group-label">' + Utils.escapeHtml(grp.label) + '</div>' +
          grp.items.map(function (it) {
            return (
              '<button type="button" class="nav-item" data-route="' + it.id + '"' +
              (it.badgeKey ? ' data-badge-key="' + it.badgeKey + '"' : '') +
              (it.badgeClass ? ' data-badge-cls="' + it.badgeClass + '"' : '') +
              ' title="' + Utils.escapeHtml(it.label) + '">' +
              '<span class="nav-icon">' + icon(it.icon, 18) + '</span>' +
              '<span class="nav-label">' + Utils.escapeHtml(it.label) + '</span>' +
              '</button>'
            );
          }).join('') +
          '</div>'
        );
      }).join('');

      appRoot.innerHTML =
        '<div class="app-shell" id="app-shell">' +
        '<div class="sidebar-backdrop" id="sidebar-backdrop"></div>' +
        '<aside class="sidebar" id="app-sidebar" aria-label="Menú principal">' +
        '<div class="sidebar-header">' +
        '<a href="#dashboard" class="brand-link" id="brand-home-link">' +
        '<div class="brand-mark">' + icon('brand', 19) + '</div>' +
        '<div class="brand-text">' +
        '<span class="brand-name" id="sidebar-brand-name">' + Utils.escapeHtml(shortBrand) + '</span>' +
        '<span class="brand-sub">Gestión Taller</span>' +
        '</div>' +
        '</a>' +
        '<button type="button" class="sidebar-close-mobile" id="sidebar-close-mobile" aria-label="Cerrar menú">' + icon('x', 18) + '</button>' +
        '</div>' +

        '<nav class="sidebar-nav">' + navHtml + '</nav>' +

        '<div class="sidebar-footer">' +
        '<div class="sidebar-user">' +
        '<div class="sidebar-avatar">' + Utils.escapeHtml(user.initials || 'AD') + '</div>' +
        '<div class="sidebar-user-info">' +
        '<div class="sidebar-user-name">' + Utils.escapeHtml(user.name) + '</div>' +
        '<div class="sidebar-user-role">' + Utils.escapeHtml(user.role) + '</div>' +
        '</div>' +
        '<button type="button" class="sidebar-logout-btn" id="sidebar-logout-btn" title="Cerrar sesión">' + icon('logout', 16) + '</button>' +
        '</div>' +
        '</div>' +
        '</aside>' +

        '<div class="main-wrapper">' +
        '<header class="topbar">' +
        '<div class="topbar-left">' +
        '<button type="button" class="topbar-toggle" id="sidebar-toggle-btn" title="Contraer o expandir menú" aria-label="Alternar menú">' + icon('panelLeft', 18) + '</button>' +
        '<div class="topbar-title-wrap">' +
        '<span class="topbar-breadcrumb" id="topbar-breadcrumb">General /</span>' +
        '<span class="topbar-title" id="topbar-title">Dashboard</span>' +
        '</div>' +
        '</div>' +

        '<div class="topbar-search" id="global-search-wrap">' +
        '<span class="topbar-search-icon">' + icon('search', 16) + '</span>' +
        '<input type="text" class="topbar-search-input" id="global-search-input" placeholder="Buscar producto, placa, cliente u orden..." autocomplete="off" />' +
        '<span class="topbar-search-kbd">Ctrl K</span>' +
        '<div class="global-search-results hidden" id="global-search-results"></div>' +
        '</div>' +

        '<div class="topbar-right">' +
        '<button type="button" class="topbar-icon-btn mobile-search-trigger" id="mobile-search-trigger" title="Buscar" aria-label="Abrir buscador">' + icon('search', 18) + '</button>' +
        '<button type="button" class="cash-status-pill" id="topbar-cash-pill" title="Ir a Caja"></button>' +
        '<div style="position:relative">' +
        '<button type="button" class="topbar-icon-btn" id="topbar-notif-btn" title="Notificaciones" aria-label="Notificaciones">' +
        icon('bell', 18) +
        '<span class="notif-count hidden" id="topbar-notif-count">0</span>' +
        '</button>' +
        '<div class="notif-popover hidden" id="notif-popover"></div>' +
        '</div>' +

        '<div class="topbar-profile-wrap">' +
        '<button type="button" class="topbar-profile-btn" id="topbar-profile-btn">' +
        '<div class="topbar-avatar">' + Utils.escapeHtml(user.initials || 'AD') + '</div>' +
        '<div class="topbar-profile-meta">' +
        '<div class="topbar-profile-name">' + Utils.escapeHtml(user.name) + '</div>' +
        '<div class="topbar-profile-role">' + Utils.escapeHtml(user.role) + '</div>' +
        '</div>' +
        icon('chevronDown', 14) +
        '</button>' +
        '<div class="profile-dropdown hidden" id="profile-dropdown">' +
        '<button type="button" class="dropdown-item" data-prof-action="pos">' + icon('pos', 15) + 'Nueva venta (POS)</button>' +
        '<button type="button" class="dropdown-item" data-prof-action="services">' + icon('wrench', 15) + 'Órdenes de taller</button>' +
        '<button type="button" class="dropdown-item" data-prof-action="settings">' + icon('settings', 15) + 'Configuración</button>' +
        '<div class="dropdown-divider"></div>' +
        '<button type="button" class="dropdown-item danger" data-prof-action="logout">' + icon('logout', 15) + 'Cerrar sesión</button>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</header>' +

        '<main class="main-content" id="main-content"></main>' +
        '</div>' +
        '</div>';

      App.bindShellEvents();
      App.navigate('dashboard');
    },

    bindShellEvents() {
      const shell = document.getElementById('app-shell');
      const sidebar = document.getElementById('app-sidebar');
      const backdrop = document.getElementById('sidebar-backdrop');
      const toggleBtn = document.getElementById('sidebar-toggle-btn');
      const closeMobileBtn = document.getElementById('sidebar-close-mobile');

      toggleBtn.addEventListener('click', function () {
        if (window.innerWidth <= 960) {
          sidebar.classList.toggle('mobile-open');
          backdrop.classList.toggle('show');
        } else {
          sidebarCollapsed = !sidebarCollapsed;
          shell.classList.toggle('sidebar-collapsed', sidebarCollapsed);
        }
      });

      closeMobileBtn.addEventListener('click', function () {
        sidebar.classList.remove('mobile-open');
        backdrop.classList.remove('show');
      });

      backdrop.addEventListener('click', function () {
        sidebar.classList.remove('mobile-open');
        backdrop.classList.remove('show');
      });

      document.getElementById('brand-home-link').addEventListener('click', function (e) {
        e.preventDefault();
        App.navigate('dashboard');
      });

      document.querySelectorAll('.nav-item[data-route]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          App.navigate(btn.getAttribute('data-route'));
        });
      });

      document.getElementById('topbar-cash-pill').addEventListener('click', function () {
        App.navigate('cash');
      });

      document.getElementById('sidebar-logout-btn').addEventListener('click', App.logout);

      // Profile dropdown
      const profBtn = document.getElementById('topbar-profile-btn');
      const profDrop = document.getElementById('profile-dropdown');
      const notifBtn = document.getElementById('topbar-notif-btn');
      const notifPop = document.getElementById('notif-popover');

      profBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        notifPop.classList.add('hidden');
        profDrop.classList.toggle('hidden');
      });

      profDrop.querySelectorAll('[data-prof-action]').forEach(function (el) {
        el.addEventListener('click', function () {
          profDrop.classList.add('hidden');
          const act = el.getAttribute('data-prof-action');
          if (act === 'logout') App.logout();
          else App.navigate(act);
        });
      });

      // Notifications popover
      notifBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        profDrop.classList.add('hidden');
        if (notifPop.classList.contains('hidden')) {
          App.renderNotificationsPopover(notifPop);
          notifPop.classList.remove('hidden');
        } else {
          notifPop.classList.add('hidden');
        }
      });

      // Global search
      const searchWrap = document.getElementById('global-search-wrap');
      const searchInput = document.getElementById('global-search-input');
      const searchResults = document.getElementById('global-search-results');
      const mobileSearchBtn = document.getElementById('mobile-search-trigger');

      if (mobileSearchBtn && searchWrap) {
        mobileSearchBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          profDrop.classList.add('hidden');
          notifPop.classList.add('hidden');
          const expanded = searchWrap.classList.toggle('mobile-expanded');
          if (expanded) {
            setTimeout(function () { searchInput.focus(); }, 40);
          } else {
            searchResults.classList.add('hidden');
          }
        });
      }

      const runSearch = Utils.debounce(function () {
        const q = Utils.normalize(searchInput.value.trim());
        if (!q) {
          searchResults.classList.add('hidden');
          return;
        }
        App.renderGlobalSearch(searchResults, q, searchInput);
        searchResults.classList.remove('hidden');
      }, 150);

      searchInput.addEventListener('input', runSearch);
      searchInput.addEventListener('focus', function () {
        if (searchInput.value.trim()) {
          App.renderGlobalSearch(searchResults, Utils.normalize(searchInput.value.trim()), searchInput);
          searchResults.classList.remove('hidden');
        }
      });

      // Shortcut Ctrl+K
      document.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          if (searchInput && document.getElementById('app-root') && !document.getElementById('app-root').classList.contains('hidden')) {
            e.preventDefault();
            searchInput.focus();
            searchInput.select();
          }
        }
      });

      // Click outside closes dropdowns
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.topbar-profile-wrap')) profDrop.classList.add('hidden');
        if (!e.target.closest('#topbar-notif-btn') && !e.target.closest('#notif-popover')) notifPop.classList.add('hidden');
        if (!e.target.closest('#global-search-wrap') && !e.target.closest('#mobile-search-trigger')) {
          searchResults.classList.add('hidden');
          if (searchWrap) searchWrap.classList.remove('mobile-expanded');
        }
      });

      // Re-sync chrome badges whenever store saves
      Store.subscribe(function () {
        App.refreshChrome();
      });

      // Redraw active view charts smoothly on window resize (dashboard & reports)
      window.addEventListener('resize', Utils.debounce(function () {
        if (currentRoute === 'dashboard' || currentRoute === 'reports') {
          const container = document.getElementById('main-content');
          if (container && App.views[currentRoute]) {
            App.views[currentRoute].render(container, {});
          }
        }
      }, 250));
    },

    renderNotificationsPopover(pop) {
      const s = Store.get();
      const items = [];

      Store.getLowStockProducts().slice(0, 6).forEach(function (p) {
        const out = Number(p.stock) <= 0;
        items.push({
          dot: out ? 'danger' : 'warning',
          title: out ? 'Producto agotado' : 'Stock bajo',
          desc: p.name + ' (' + p.stock + ' disp. / mín. ' + p.minStock + ')',
          route: 'inventory',
          params: { filter: out ? 'Agotado' : 'Stock bajo' }
        });
      });

      s.serviceOrders.filter(function (o) { return o.status === 'Pendiente' || o.status === 'Finalizada'; }).slice(0, 4).forEach(function (o) {
        const moto = Store.getMoto(o.motoId);
        items.push({
          dot: o.status === 'Finalizada' ? 'info' : 'warning',
          title: o.status === 'Finalizada' ? 'Orden lista para entrega' : 'Orden pendiente por iniciar',
          desc: o.number + (moto ? ' · ' + moto.plate + ' ' + moto.brand : ''),
          route: 'services',
          params: { status: o.status }
        });
      });

      if (items.length === 0) {
        pop.innerHTML =
          '<div class="notif-header"><strong>Notificaciones</strong></div>' +
          '<div style="padding:2rem 1rem;text-align:center;font-size:0.8125rem;color:var(--text-muted)">Todo está al día. No hay alertas pendientes.</div>';
        return;
      }

      pop.innerHTML =
        '<div class="notif-header"><strong>Alertas del sistema</strong><span class="badge badge-accent">' + items.length + '</span></div>' +
        '<div class="notif-list">' +
        items.map(function (it, idx) {
          return (
            '<button type="button" class="notif-item" data-idx="' + idx + '">' +
            '<span class="notif-dot ' + it.dot + '"></span>' +
            '<div class="notif-content">' +
            '<div class="notif-title">' + Utils.escapeHtml(it.title) + '</div>' +
            '<div class="notif-desc">' + Utils.escapeHtml(it.desc) + '</div>' +
            '</div></button>'
          );
        }).join('') +
        '</div>';

      pop.querySelectorAll('.notif-item').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const it = items[parseInt(btn.getAttribute('data-idx'), 10)];
          pop.classList.add('hidden');
          App.navigate(it.route, it.params);
        });
      });
    },

    renderGlobalSearch(box, q, input) {
      const s = Store.get();
      const prodHits = s.products.filter(function (p) {
        return Utils.normalize(p.name + ' ' + p.code + ' ' + p.brand).includes(q);
      }).slice(0, 4);

      const clientHits = s.clients.filter(function (c) {
        return Utils.normalize(c.name + ' ' + c.document + ' ' + c.phone).includes(q);
      }).slice(0, 3);

      const orderHits = s.serviceOrders.filter(function (o) {
        const moto = Store.getMoto(o.motoId);
        return Utils.normalize(o.number + ' ' + (moto ? moto.plate + ' ' + moto.brand + ' ' + moto.model : '')).includes(q);
      }).slice(0, 3);

      if (!prodHits.length && !clientHits.length && !orderHits.length) {
        box.innerHTML = '<div style="padding:1.25rem;text-align:center;font-size:0.8125rem;color:var(--text-muted)">Sin coincidencias para "' + Utils.escapeHtml(input.value) + '"</div>';
        return;
      }

      let html = '';
      if (prodHits.length) {
        html += '<div class="search-group-title">Productos</div>';
        prodHits.forEach(function (p) {
          html +=
            '<button type="button" class="search-result-item" data-go="inventory" data-q="' + Utils.escapeHtml(p.code) + '">' +
            '<div class="search-result-main"><div class="search-result-title">' + Utils.escapeHtml(p.name) + '</div>' +
            '<div class="search-result-sub">' + Utils.escapeHtml(p.code) + ' · Stock: ' + p.stock + '</div></div>' +
            '<strong class="tabular" style="font-size:0.8125rem">' + Utils.currency(p.price) + '</strong></button>';
        });
      }
      if (clientHits.length) {
        html += '<div class="search-group-title">Clientes</div>';
        clientHits.forEach(function (c) {
          html +=
            '<button type="button" class="search-result-item" data-go="clients" data-q="' + Utils.escapeHtml(c.document) + '">' +
            '<div class="search-result-main"><div class="search-result-title">' + Utils.escapeHtml(c.name) + '</div>' +
            '<div class="search-result-sub">Doc: ' + Utils.escapeHtml(c.document) + ' · ' + Utils.escapeHtml(c.phone) + '</div></div>' +
            '<span class="badge badge-neutral">Cliente</span></button>';
        });
      }
      if (orderHits.length) {
        html += '<div class="search-group-title">Órdenes de Taller</div>';
        orderHits.forEach(function (o) {
          const moto = Store.getMoto(o.motoId);
          html +=
            '<button type="button" class="search-result-item" data-go="services" data-q="' + Utils.escapeHtml(o.number) + '">' +
            '<div class="search-result-main"><div class="search-result-title">' + Utils.escapeHtml(o.number) + (moto ? ' · ' + Utils.escapeHtml(moto.plate) : '') + '</div>' +
            '<div class="search-result-sub">' + (moto ? Utils.escapeHtml(moto.brand + ' ' + moto.model) : '') + '</div></div>' +
            UI.badge(o.status) + '</button>';
        });
      }

      box.innerHTML = html;
      box.querySelectorAll('.search-result-item').forEach(function (btn) {
        btn.addEventListener('click', function () {
          box.classList.add('hidden');
          input.value = '';
          App.navigate(btn.getAttribute('data-go'), { search: btn.getAttribute('data-q') });
        });
      });
    },

    logout() {
      UI.confirm({
        title: 'Cerrar sesión',
        message: '¿Deseas volver a la pantalla de inicio de sesión? Los datos registrados permanecerán guardados en tu navegador.',
        confirmText: 'Cerrar sesión',
        danger: false,
        onConfirm: function () {
          Store.setUser(null);
          global.Moto.auth.render(function (u) {
            App.renderShell(u);
          });
        }
      });
    },

    boot() {
      Store.init();
      const user = Store.getUser();
      if (user) {
        App.renderShell(user);
      } else {
        global.Moto.auth.render(function (u) {
          App.renderShell(u);
        });
      }
    }
  };

  global.Moto = global.Moto || {};
  global.Moto.app = App;

  document.addEventListener('DOMContentLoaded', function () {
    App.boot();
  });
})(window);
