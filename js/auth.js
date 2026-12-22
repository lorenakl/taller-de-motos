/* ============================================================================
   MotoTorque — Visual Demo Login Screen (Role Selector & Instant Access)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;

  const DEMO_ROLES = [
    { id: 'admin', label: 'Administrador', name: 'Carlos Mendoza', role: 'Administrador', email: 'admin@mototorque.co', initials: 'CM' },
    { id: 'cashier', label: 'Asesor / Caja', name: 'Laura Torres', role: 'Asesor / Cajero', email: 'caja@mototorque.co', initials: 'LT' },
    { id: 'tech', label: 'Jefe Taller', name: 'Mateo Restrepo', role: 'Técnico Líder', email: 'taller@mototorque.co', initials: 'MR' }
  ];

  const Auth = {
    render(onSuccess) {
      const root = document.getElementById('auth-root');
      const appRoot = document.getElementById('app-root');
      appRoot.classList.add('hidden');
      root.classList.remove('hidden');

      const settings = global.Moto.store.get().settings;
      let selectedRole = DEMO_ROLES[0];

      root.innerHTML =
        '<div class="auth-screen">' +
        '<section class="auth-brand-panel">' +
        '<div class="auth-brand-top">' +
        '<div class="auth-logo">' +
        '<div class="auth-logo-mark">' + icon('brand', 22) + '</div>' +
        '<div class="auth-logo-text">' +
        '<span class="auth-logo-name">' + Utils.escapeHtml(settings.businessName.split(' ')[0] || 'MotoTorque') + '</span>' +
        '<span class="auth-logo-sub">Taller & Repuestos</span>' +
        '</div>' +
        '</div>' +
        '</div>' +

        '<div class="auth-brand-hero">' +
        '<div class="auth-eyebrow"><span class="auth-eyebrow-dot"></span>Entorno demostrativo interactivo</div>' +
        '<h1>Control total para tu taller de motos y repuestos</h1>' +
        '<p>Administra inventario, punto de venta, órdenes de servicio, clientes, compras, caja y reportes desde un panel moderno diseñado para el ritmo diario del taller.</p>' +
        '<div class="auth-feature-grid">' +
        '<div class="auth-feature-item"><span class="auth-feature-icon">' + icon('pos', 18) + '</span><div><strong>Punto de venta ágil</strong><span>Comprobantes imprimibles en segundos</span></div></div>' +
        '<div class="auth-feature-item"><span class="auth-feature-icon">' + icon('wrench', 18) + '</span><div><strong>Órdenes de taller</strong><span>Seguimiento por placa y estado</span></div></div>' +
        '<div class="auth-feature-item"><span class="auth-feature-icon">' + icon('package', 18) + '</span><div><strong>Control de stock</strong><span>Alertas automáticas de mínimos</span></div></div>' +
        '<div class="auth-feature-item"><span class="auth-feature-icon">' + icon('chart', 18) + '</span><div><strong>Caja y reportes</strong><span>Balance en vivo e ingresos/egresos</span></div></div>' +
        '</div>' +
        '</div>' +

        '<div class="auth-brand-footer">' +
        '<span>' + Utils.escapeHtml(settings.businessName) + ' · NIT ' + Utils.escapeHtml(settings.nit) + '</span>' +
        '<span>Prototipo v1.0 · Datos locales</span>' +
        '</div>' +
        '</section>' +

        '<section class="auth-form-panel">' +
        '<div class="auth-mobile-logo">' +
        '<div class="auth-logo">' +
        '<div class="auth-logo-mark">' + icon('brand', 20) + '</div>' +
        '<div class="auth-logo-text">' +
        '<span class="auth-logo-name" style="color:var(--text-primary)">' + Utils.escapeHtml(settings.businessName.split(' ')[0] || 'MotoTorque') + '</span>' +
        '<span class="auth-logo-sub">Taller & Repuestos</span>' +
        '</div>' +
        '</div>' +
        '</div>' +

        '<div class="auth-card">' +
        '<div class="auth-card-header">' +
        '<h2>Iniciar sesión</h2>' +
        '<p>Selecciona un perfil de demostración o ingresa tus credenciales de prueba.</p>' +
        '</div>' +

        '<div class="auth-roles">' +
        '<span class="auth-roles-label">Acceso rápido por perfil</span>' +
        '<div class="auth-roles-grid">' +
        DEMO_ROLES.map(function (r, idx) {
          return '<button type="button" class="auth-role-pill' + (idx === 0 ? ' active' : '') + '" data-role-id="' + r.id + '">' + Utils.escapeHtml(r.label) + '</button>';
        }).join('') +
        '</div>' +
        '</div>' +

        '<form id="demo-login-form" novalidate>' +
        '<div class="form-group" style="margin-bottom:0.9rem">' +
        '<label class="form-label" for="login-email">Correo electrónico</label>' +
        '<input type="email" id="login-email" name="email" class="form-control" value="' + selectedRole.email + '" placeholder="usuario@mototorque.co" required />' +
        '</div>' +
        '<div class="form-group" style="margin-bottom:1.1rem">' +
        '<label class="form-label" for="login-pass">Contraseña</label>' +
        '<input type="password" id="login-pass" name="password" class="form-control" value="demo1234" placeholder="••••••••" required />' +
        '</div>' +
        '<button type="submit" class="btn btn-primary btn-lg btn-block">' +
        'Ingresar al panel ' + icon('arrowUpRight', 16) +
        '</button>' +
        '</form>' +

        '<div class="auth-demo-note">' +
        '<span style="color:var(--color-accent);flex-shrink:0;margin-top:1px">' + icon('info', 15) + '</span>' +
        '<span><strong>Modo demostración:</strong> todos los cambios se guardan en tu navegador (<code>localStorage</code>). Puedes restaurar los datos originales desde Configuración.</span>' +
        '</div>' +
        '</div>' +
        '</section>' +
        '</div>';

      const emailInput = document.getElementById('login-email');
      const roleBtns = root.querySelectorAll('.auth-role-pill');
      roleBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          roleBtns.forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          const id = btn.getAttribute('data-role-id');
          selectedRole = DEMO_ROLES.find(function (r) { return r.id === id; }) || DEMO_ROLES[0];
          emailInput.value = selectedRole.email;
        });
      });

      document.getElementById('demo-login-form').addEventListener('submit', function (e) {
        e.preventDefault();
        const form = e.currentTarget;
        Utils.clearFormErrors(form);
        const email = form.email.value.trim();
        const pass = form.password.value.trim();
        let valid = true;
        if (!email || !Utils.isValidEmail(email)) {
          Utils.showFieldError(form, 'email', 'Ingresa un correo electrónico válido.');
          valid = false;
        }
        if (!pass || pass.length < 4) {
          Utils.showFieldError(form, 'password', 'La contraseña debe tener al menos 4 caracteres.');
          valid = false;
        }
        if (!valid) return;

        const user = {
          id: selectedRole.id,
          name: email === selectedRole.email ? selectedRole.name : email.split('@')[0],
          role: selectedRole.role,
          email: email,
          initials: email === selectedRole.email ? selectedRole.initials : Utils.initials(email.split('@')[0])
        };
        global.Moto.store.setUser(user);
        global.Moto.ui.toast('Bienvenido, ' + user.name + ' (' + user.role + ').', 'success', 'Sesión iniciada');
        if (typeof onSuccess === 'function') onSuccess(user);
      });
    }
  };

  global.Moto = global.Moto || {};
  global.Moto.auth = Auth;
})(window);
