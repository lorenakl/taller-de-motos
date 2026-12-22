/* ============================================================================
   MotoTorque — Suppliers Module (CRUD & Purchase History)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  let search = '';

  function openSupplierModal(supplier, onSaved) {
    const isEdit = !!supplier;
    const sup = supplier || { company: '', nit: '', phone: '', email: '', address: '', contact: '' };

    UI.openModal({
      title: isEdit ? 'Editar proveedor' : 'Registrar proveedor',
      subtitle: 'Información comercial de la empresa proveedora.',
      bodyHtml:
        '<form id="sup-form" novalidate>' +
        '<div class="form-grid">' +
        '<div class="form-group span-2"><label class="form-label">Nombre de la empresa <span class="req">*</span></label><input name="company" class="form-control" value="' + Utils.escapeHtml(sup.company) + '" placeholder="Ej: Distribuidora MotoPartes S.A.S" /></div>' +
        '<div class="form-group"><label class="form-label">NIT <span class="req">*</span></label><input name="nit" class="form-control tabular" value="' + Utils.escapeHtml(sup.nit) + '" placeholder="900.123.456-7" /></div>' +
        '<div class="form-group"><label class="form-label">Teléfono <span class="req">*</span></label><input name="phone" class="form-control tabular" value="' + Utils.escapeHtml(sup.phone) + '" placeholder="6044442190" /></div>' +
        '<div class="form-group"><label class="form-label">Correo electrónico</label><input name="email" type="email" class="form-control" value="' + Utils.escapeHtml(sup.email || '') + '" placeholder="ventas@empresa.co" /></div>' +
        '<div class="form-group"><label class="form-label">Asesor / Contacto</label><input name="contact" class="form-control" value="' + Utils.escapeHtml(sup.contact || '') + '" placeholder="Nombre de contacto" /></div>' +
        '<div class="form-group span-2"><label class="form-label">Dirección</label><input name="address" class="form-control" value="' + Utils.escapeHtml(sup.address || '') + '" placeholder="Dirección y ciudad" /></div>' +
        '</div></form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="sup-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-primary" id="sup-save">' + icon('check', 15) + (isEdit ? 'Guardar cambios' : 'Registrar proveedor') + '</button>',
      onOpen: function (dlg, close) {
        dlg.querySelector('#sup-cancel').addEventListener('click', close);
        dlg.querySelector('#sup-save').addEventListener('click', function () {
          const f = dlg.querySelector('#sup-form');
          Utils.clearFormErrors(f);
          const company = f.company.value.trim();
          const nit = f.nit.value.trim();
          const phone = f.phone.value.trim();
          const email = f.email.value.trim();
          const contact = f.contact.value.trim();
          const address = f.address.value.trim();
          let ok = true;
          if (!company) { Utils.showFieldError(f, 'company', 'Campo obligatorio.'); ok = false; }
          if (!nit) { Utils.showFieldError(f, 'nit', 'Campo obligatorio.'); ok = false; }
          if (!phone) { Utils.showFieldError(f, 'phone', 'Campo obligatorio.'); ok = false; }
          if (email && !Utils.isValidEmail(email)) { Utils.showFieldError(f, 'email', 'Correo inválido.'); ok = false; }
          if (!ok) return;
          if (isEdit) {
            Object.assign(supplier, { company, nit, phone, email, contact, address });
            UI.toast('Proveedor actualizado.', 'success');
          } else {
            Store.get().suppliers.unshift({ id: Utils.uid('s'), company, nit, phone, email, contact, address });
            Store.logActivity('purchase', 'Nuevo proveedor registrado: ' + company);
            UI.toast('Proveedor agregado.', 'success');
          }
          Store.save();
          close();
          if (onSaved) onSaved();
        });
      }
    });
  }

  function openSupplierHistoryModal(sup) {
    const purchases = Store.get().purchases.filter(function (p) { return p.supplierId === sup.id; });
    const total = purchases.reduce(function (a, b) { return a + Number(b.total); }, 0);
    const rowsHtml = purchases.length
      ? '<div class="table-wrap"><table class="items-editor-table"><thead><tr><th>Compra</th><th>Fecha</th><th>Ítems</th><th class="text-right">Total</th></tr></thead><tbody>' +
      purchases.map(function (p) {
        return '<tr><td class="mono">' + Utils.escapeHtml(p.number) + '</td><td>' + Utils.formatDate(p.date) + '</td><td>' + (p.items ? p.items.length : 0) + ' producto(s)</td><td class="text-right tabular"><strong>' + Utils.currency(p.total) + '</strong></td></tr>';
      }).join('') + '</tbody></table></div>'
      : '<div style="color:var(--text-muted);font-size:0.84375rem;padding:1rem 0">Este proveedor aún no registra compras.</div>';

    UI.openModal({
      title: sup.company,
      subtitle: 'NIT ' + sup.nit + ' · Historial de compras',
      size: 'lg',
      bodyHtml:
        '<div class="detail-kv-grid">' +
        '<div class="detail-kv"><div class="detail-kv-label">Teléfono</div><div class="detail-kv-value">' + Utils.escapeHtml(sup.phone) + '</div></div>' +
        '<div class="detail-kv"><div class="detail-kv-label">Correo</div><div class="detail-kv-value">' + Utils.escapeHtml(sup.email || '—') + '</div></div>' +
        '<div class="detail-kv"><div class="detail-kv-label">Dirección</div><div class="detail-kv-value">' + Utils.escapeHtml(sup.address || '—') + '</div></div>' +
        '<div class="detail-kv"><div class="detail-kv-label">Total comprado</div><div class="detail-kv-value tabular">' + Utils.currency(total) + '</div></div>' +
        '</div>' +
        '<div class="form-section-title">Compras realizadas (' + purchases.length + ')</div>' + rowsHtml,
      footerHtml: '<button type="button" class="btn btn-secondary" id="sh-close">Cerrar</button>',
      onOpen: function (dlg, close) { dlg.querySelector('#sh-close').addEventListener('click', close); }
    });
  }

  const SuppliersView = {
    render(container) {
      const paint = function () {
        const s = Store.get();
        const q = Utils.normalize(search);
        const rows = s.suppliers.filter(function (sup) {
          if (!q) return true;
          return Utils.normalize(sup.company + ' ' + sup.nit + ' ' + sup.phone + ' ' + (sup.contact || '')).includes(q);
        });

        const tbody = rows.length
          ? rows.map(function (sup) {
            const pList = s.purchases.filter(function (p) { return p.supplierId === sup.id; });
            const pTotal = pList.reduce(function (a, b) { return a + Number(b.total); }, 0);
            return (
              '<tr>' +
              '<td><div class="cell-primary">' + Utils.escapeHtml(sup.company) + '</div><div class="cell-sub">' + Utils.escapeHtml(sup.address || '—') + '</div></td>' +
              '<td class="mono" style="font-size:0.78125rem">' + Utils.escapeHtml(sup.nit) + '</td>' +
              '<td><div>' + Utils.escapeHtml(sup.phone) + '</div><div class="cell-sub">' + Utils.escapeHtml(sup.email || '—') + '</div></td>' +
              '<td class="text-right tabular"><strong>' + Utils.currency(pTotal) + '</strong><div class="cell-sub">' + pList.length + ' compra(s)</div></td>' +
              '<td class="text-right"><div class="cell-actions">' +
              '<button type="button" class="icon-btn info" data-hist="' + sup.id + '" title="Ver historial">' + icon('eye', 15) + '</button>' +
              '<button type="button" class="icon-btn" data-edit="' + sup.id + '" title="Editar">' + icon('edit', 15) + '</button>' +
              '<button type="button" class="icon-btn danger" data-del="' + sup.id + '" title="Eliminar">' + icon('trash', 15) + '</button>' +
              '</div></td>' +
              '</tr>'
            );
          }).join('')
          : '<tr><td colspan="5">' + UI.emptyState('truck', 'Sin proveedores', 'Registra los proveedores de repuestos, aceites y accesorios.') + '</td></tr>';

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Proveedores</h1><p>Directorio comercial de aliados e historial de órdenes de compra.</p></div>' +
          '<div class="view-header-actions"><button type="button" class="btn btn-primary" id="sup-new">' + icon('plus', 15) + 'Nuevo proveedor</button></div>' +
          '</div>' +
          '<div class="card">' +
          '<div class="toolbar"><div class="toolbar-group">' +
          '<div class="search-box"><span class="search-box-icon">' + icon('search', 15) + '</span>' +
          '<input type="text" id="sup-search" placeholder="Buscar por empresa, NIT o contacto..." value="' + Utils.escapeHtml(search) + '" /></div>' +
          '</div></div>' +
          '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Empresa</th><th>NIT</th><th>Contacto</th><th class="text-right">Historial</th><th class="text-right">Acciones</th></tr></thead>' +
          '<tbody>' + tbody + '</tbody>' +
          '</table></div></div>';

        const searchEl = container.querySelector('#sup-search');
        searchEl.addEventListener('input', Utils.debounce(function () {
          search = searchEl.value; paint();
          const f = container.querySelector('#sup-search');
          if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
        }, 180));

        container.querySelector('#sup-new').addEventListener('click', function () { openSupplierModal(null, paint); });
        container.querySelectorAll('[data-hist]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const sup = Store.getSupplier(btn.getAttribute('data-hist'));
            if (sup) openSupplierHistoryModal(sup);
          });
        });
        container.querySelectorAll('[data-edit]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const sup = Store.getSupplier(btn.getAttribute('data-edit'));
            if (sup) openSupplierModal(sup, paint);
          });
        });
        container.querySelectorAll('[data-del]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const sup = Store.getSupplier(btn.getAttribute('data-del'));
            if (!sup) return;
            UI.confirm({
              title: 'Eliminar proveedor',
              message: '¿Seguro que deseas eliminar "' + sup.company + '"?',
              confirmText: 'Eliminar',
              onConfirm: function () {
                Store.get().suppliers = Store.get().suppliers.filter(function (x) { return x.id !== sup.id; });
                Store.save();
                UI.toast('Proveedor eliminado.', 'info');
                paint();
              }
            });
          });
        });
      };

      paint();
    }
  };

  global.Moto.app.registerView('suppliers', SuppliersView);
})(window);
