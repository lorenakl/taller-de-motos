/* ============================================================================
   MotoTorque — Clients Module (CRUD, Motorcycles & Purchase/Service History)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  const state = { search: '', page: 1, pageSize: 8 };

  function openClientModal(client, onSaved) {
    const isEdit = !!client;
    const c = client || { name: '', document: '', phone: '', email: '', address: '' };
    UI.openModal({
      title: isEdit ? 'Editar cliente' : 'Registrar nuevo cliente',
      subtitle: 'Datos de contacto e identificación del cliente.',
      bodyHtml:
        '<form id="client-form" novalidate>' +
        '<div class="form-grid">' +
        '<div class="form-group span-2"><label class="form-label">Nombre completo <span class="req">*</span></label><input name="name" class="form-control" value="' + Utils.escapeHtml(c.name) + '" placeholder="Ej: Carlos Andrés Gómez" /></div>' +
        '<div class="form-group"><label class="form-label">Documento / CC / NIT <span class="req">*</span></label><input name="document" class="form-control tabular" value="' + Utils.escapeHtml(c.document) + '" placeholder="Ej: 1037645210" /></div>' +
        '<div class="form-group"><label class="form-label">Teléfono <span class="req">*</span></label><input name="phone" class="form-control tabular" value="' + Utils.escapeHtml(c.phone) + '" placeholder="Ej: 3104528812" /></div>' +
        '<div class="form-group"><label class="form-label">Correo electrónico</label><input name="email" type="email" class="form-control" value="' + Utils.escapeHtml(c.email || '') + '" placeholder="cliente@correo.com" /></div>' +
        '<div class="form-group"><label class="form-label">Dirección</label><input name="address" class="form-control" value="' + Utils.escapeHtml(c.address || '') + '" placeholder="Dirección de residencia" /></div>' +
        '</div></form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="cl-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-primary" id="cl-save">' + icon('check', 15) + (isEdit ? 'Guardar cambios' : 'Registrar cliente') + '</button>',
      onOpen: function (dlg, close) {
        dlg.querySelector('#cl-cancel').addEventListener('click', close);
        dlg.querySelector('#cl-save').addEventListener('click', function () {
          const f = dlg.querySelector('#client-form');
          Utils.clearFormErrors(f);
          const name = f.name.value.trim();
          const doc = f.document.value.trim();
          const phone = f.phone.value.trim();
          const email = f.email.value.trim();
          const address = f.address.value.trim();
          let ok = true;
          if (!name) { Utils.showFieldError(f, 'name', 'Ingresa el nombre.'); ok = false; }
          if (!doc) { Utils.showFieldError(f, 'document', 'Ingresa el documento.'); ok = false; }
          if (!phone) { Utils.showFieldError(f, 'phone', 'Ingresa un teléfono.'); ok = false; }
          if (email && !Utils.isValidEmail(email)) { Utils.showFieldError(f, 'email', 'Correo inválido.'); ok = false; }
          if (!ok) return;
          const s = Store.get();
          if (isEdit) {
            Object.assign(client, { name, document: doc, phone, email, address });
            UI.toast('Cliente actualizado.', 'success');
          } else {
            s.clients.unshift({ id: Utils.uid('c'), name, document: doc, phone, email, address, createdAt: Utils.nowISO() });
            Store.logActivity('info', 'Nuevo cliente registrado: ' + name);
            UI.toast('Cliente registrado exitosamente.', 'success');
          }
          Store.save();
          close();
          if (onSaved) onSaved();
        });
      }
    });
  }

  function openClientDetailModal(client, onChanged) {
    const paintDetail = function (dlg) {
      const s = Store.get();
      const motos = s.motorcycles.filter(function (m) { return m.clientId === client.id; });
      const sales = s.sales.filter(function (x) { return x.clientId === client.id; });
      const orders = s.serviceOrders.filter(function (o) { return o.clientId === client.id; });
      const totalSpent = sales.filter(function (x) { return x.status !== 'Anulada'; }).reduce(function (a, b) { return a + Number(b.total); }, 0);

      const motosHtml = motos.length
        ? '<div class="moto-card-list">' + motos.map(function (m) {
          return (
            '<div class="moto-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between">' +
            '<span class="plate-badge">' + Utils.escapeHtml(m.plate) + '</span>' +
            '<button type="button" class="icon-btn danger" data-del-moto="' + m.id + '" title="Eliminar moto">' + icon('trash', 13) + '</button>' +
            '</div>' +
            '<strong style="font-size:0.875rem;margin-top:4px">' + Utils.escapeHtml(m.brand + ' ' + m.model) + '</strong>' +
            '<span style="font-size:0.75rem;color:var(--text-muted)">' + Utils.escapeHtml(m.cc) + (m.color ? ' · ' + Utils.escapeHtml(m.color) : '') + '</span>' +
            '</div>'
          );
        }).join('') + '</div>'
        : '<div style="font-size:0.8125rem;color:var(--text-muted)">No tiene motocicletas asociadas aún.</div>';

      const salesHtml = sales.length
        ? '<div class="table-wrap"><table class="items-editor-table"><thead><tr><th>Comprobante</th><th>Fecha</th><th>Tipo</th><th class="text-right">Total</th></tr></thead><tbody>' +
        sales.map(function (sal) {
          return '<tr><td class="mono">' + Utils.escapeHtml(sal.number) + '</td><td>' + Utils.formatDate(sal.date) + '</td><td>' + Utils.escapeHtml(sal.type) + '</td><td class="text-right tabular"><strong>' + Utils.currency(sal.total) + '</strong></td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div style="font-size:0.8125rem;color:var(--text-muted)">Sin compras registradas.</div>';

      const ordersHtml = orders.length
        ? '<div class="table-wrap"><table class="items-editor-table"><thead><tr><th>Orden</th><th>Fecha</th><th>Estado</th><th class="text-right">Total</th></tr></thead><tbody>' +
        orders.map(function (o) {
          return '<tr><td class="mono">' + Utils.escapeHtml(o.number) + '</td><td>' + Utils.formatDate(o.createdAt) + '</td><td>' + UI.badge(o.status) + '</td><td class="text-right tabular"><strong>' + Utils.currency(o.total) + '</strong></td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div style="font-size:0.8125rem;color:var(--text-muted)">Sin órdenes de taller registradas.</div>';

      dlg.querySelector('.modal-body').innerHTML =
        '<div class="detail-kv-grid">' +
        '<div class="detail-kv"><div class="detail-kv-label">Documento</div><div class="detail-kv-value tabular">' + Utils.escapeHtml(client.document) + '</div></div>' +
        '<div class="detail-kv"><div class="detail-kv-label">Teléfono</div><div class="detail-kv-value tabular">' + Utils.escapeHtml(client.phone) + '</div></div>' +
        '<div class="detail-kv"><div class="detail-kv-label">Correo</div><div class="detail-kv-value">' + Utils.escapeHtml(client.email || '—') + '</div></div>' +
        '<div class="detail-kv"><div class="detail-kv-label">Total compras</div><div class="detail-kv-value tabular" style="color:var(--success-text)">' + Utils.currency(totalSpent) + '</div></div>' +
        '</div>' +

        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.65rem">' +
        '<div class="form-section-title" style="margin:0;border:none;padding:0">Motocicletas asociadas (' + motos.length + ')</div>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="cd-add-moto">' + icon('plus', 13) + 'Agregar moto</button>' +
        '</div>' +
        motosHtml +

        '<div class="form-section-title" style="margin-top:1.25rem">Historial de servicios (' + orders.length + ')</div>' + ordersHtml +
        '<div class="form-section-title" style="margin-top:1.25rem">Historial de compras (' + sales.length + ')</div>' + salesHtml;

      dlg.querySelector('#cd-add-moto').addEventListener('click', function () {
        const inlineHtml =
          '<form id="inline-moto-form" style="margin-top:0.75rem;padding:0.85rem;background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:var(--radius-md)">' +
          '<div class="form-grid">' +
          '<input name="plate" class="form-control form-control-sm mono" placeholder="Placa (Ej: ABC12D) *" style="text-transform:uppercase" />' +
          '<input name="brand" class="form-control form-control-sm" placeholder="Marca (Ej: Yamaha) *" />' +
          '<input name="model" class="form-control form-control-sm" placeholder="Modelo (Ej: MT-03) *" />' +
          '<input name="cc" class="form-control form-control-sm" placeholder="Cilindraje (Ej: 321 cc) *" />' +
          '</div>' +
          '<div style="display:flex;justify-content:flex-end;gap:0.45rem;margin-top:0.6rem">' +
          '<button type="button" class="btn btn-ghost btn-sm" id="im-cancel">Cancelar</button>' +
          '<button type="button" class="btn btn-primary btn-sm" id="im-save">Guardar moto</button>' +
          '</div></form>';
        if (dlg.querySelector('#inline-moto-form')) return;
        dlg.querySelector('#cd-add-moto').parentElement.insertAdjacentHTML('afterend', inlineHtml);
        dlg.querySelector('#im-cancel').addEventListener('click', function () { paintDetail(dlg); });
        dlg.querySelector('#im-save').addEventListener('click', function () {
          const f = dlg.querySelector('#inline-moto-form');
          const plate = f.plate.value.trim().toUpperCase();
          const brand = f.brand.value.trim();
          const model = f.model.value.trim();
          const cc = f.cc.value.trim();
          if (!plate || !brand || !model || !cc) { UI.toast('Completa placa, marca, modelo y cilindraje.', 'warning'); return; }
          Store.get().motorcycles.push({ id: Utils.uid('m'), clientId: client.id, plate, brand, model, cc, color: '' });
          Store.save();
          UI.toast('Motocicleta ' + plate + ' agregada.', 'success');
          paintDetail(dlg);
          if (onChanged) onChanged();
        });
      });

      dlg.querySelectorAll('[data-del-moto]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const mid = btn.getAttribute('data-del-moto');
          Store.get().motorcycles = Store.get().motorcycles.filter(function (m) { return m.id !== mid; });
          Store.save();
          UI.toast('Motocicleta removida.', 'info');
          paintDetail(dlg);
          if (onChanged) onChanged();
        });
      });
    };

    UI.openModal({
      title: client.name,
      subtitle: 'Ficha del cliente, motocicletas e historial',
      size: 'lg',
      bodyHtml: '',
      footerHtml: '<button type="button" class="btn btn-secondary" id="cd-close">Cerrar</button>',
      onOpen: function (dlg, close) {
        paintDetail(dlg);
        dlg.querySelector('#cd-close').addEventListener('click', close);
      }
    });
  }

  const ClientsView = {
    render(container, params) {
      if (params && params.search !== undefined) { state.search = params.search; state.page = 1; }

      const paint = function () {
        const s = Store.get();
        const q = Utils.normalize(state.search);
        const filtered = s.clients.filter(function (c) {
          if (!q) return true;
          return Utils.normalize(c.name + ' ' + c.document + ' ' + c.phone + ' ' + c.email).includes(q);
        });
        const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
        if (state.page > totalPages) state.page = totalPages;
        const rows = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

        const tbody = rows.length
          ? rows.map(function (c) {
            const motos = s.motorcycles.filter(function (m) { return m.clientId === c.id; });
            const ordersCount = s.serviceOrders.filter(function (o) { return o.clientId === c.id; }).length;
            const totalSpent = s.sales.filter(function (x) { return x.clientId === c.id && x.status !== 'Anulada'; }).reduce(function (a, b) { return a + Number(b.total); }, 0);
            return (
              '<tr>' +
              '<td><div class="cell-primary">' + Utils.escapeHtml(c.name) + '</div><div class="cell-sub">' + Utils.escapeHtml(c.email || c.address || '—') + '</div></td>' +
              '<td class="tabular">' + Utils.escapeHtml(c.document) + '</td>' +
              '<td class="tabular">' + Utils.escapeHtml(c.phone) + '</td>' +
              '<td>' + (motos.length ? motos.map(function (m) { return '<span class="plate-badge" style="margin-right:4px">' + Utils.escapeHtml(m.plate) + '</span>'; }).join('') : '<span style="color:var(--text-muted);font-size:0.75rem">Sin motos</span>') + '</td>' +
              '<td class="text-right tabular"><strong>' + Utils.currency(totalSpent) + '</strong><div class="cell-sub">' + ordersCount + ' servicio(s)</div></td>' +
              '<td class="text-right"><div class="cell-actions">' +
              '<button type="button" class="icon-btn info" data-view="' + c.id + '" title="Ver ficha e historial">' + icon('eye', 15) + '</button>' +
              '<button type="button" class="icon-btn" data-edit="' + c.id + '" title="Editar">' + icon('edit', 15) + '</button>' +
              '<button type="button" class="icon-btn danger" data-del="' + c.id + '" title="Eliminar">' + icon('trash', 15) + '</button>' +
              '</div></td>' +
              '</tr>'
            );
          }).join('')
          : '<tr><td colspan="6">' + UI.emptyState('users', 'Sin clientes registrados', 'Registra un cliente para asociar motos, compras y servicios.') + '</td></tr>';

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Clientes</h1><p>Base de datos de propietarios, motocicletas asociadas e historial de compras y servicios.</p></div>' +
          '<div class="view-header-actions"><button type="button" class="btn btn-primary" id="cl-new">' + icon('userPlus', 15) + 'Nuevo cliente</button></div>' +
          '</div>' +
          '<div class="card">' +
          '<div class="toolbar"><div class="toolbar-group">' +
          '<div class="search-box"><span class="search-box-icon">' + icon('search', 15) + '</span>' +
          '<input type="text" id="cl-search" placeholder="Buscar por nombre, documento o teléfono..." value="' + Utils.escapeHtml(state.search) + '" /></div>' +
          '</div></div>' +
          '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Cliente</th><th>Documento</th><th>Teléfono</th><th>Motocicletas</th><th class="text-right">Compras</th><th class="text-right">Acciones</th></tr></thead>' +
          '<tbody>' + tbody + '</tbody>' +
          '</table></div><div id="cl-pagination"></div></div>';

        UI.renderPagination(container.querySelector('#cl-pagination'), { total: filtered.length, page: state.page, pageSize: state.pageSize }, function (p) { state.page = p; paint(); });

        const searchEl = container.querySelector('#cl-search');
        searchEl.addEventListener('input', Utils.debounce(function () {
          state.search = searchEl.value; state.page = 1; paint();
          const f = container.querySelector('#cl-search');
          if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
        }, 180));

        container.querySelector('#cl-new').addEventListener('click', function () { openClientModal(null, paint); });
        container.querySelectorAll('[data-view]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const c = Store.getClient(btn.getAttribute('data-view'));
            if (c) openClientDetailModal(c, paint);
          });
        });
        container.querySelectorAll('[data-edit]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const c = Store.getClient(btn.getAttribute('data-edit'));
            if (c) openClientModal(c, paint);
          });
        });
        container.querySelectorAll('[data-del]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const c = Store.getClient(btn.getAttribute('data-del'));
            if (!c) return;
            UI.confirm({
              title: 'Eliminar cliente',
              message: '¿Deseas eliminar a ' + c.name + '? Las ventas históricas permanecerán registradas.',
              confirmText: 'Eliminar',
              onConfirm: function () {
                Store.get().clients = Store.get().clients.filter(function (x) { return x.id !== c.id; });
                Store.save();
                UI.toast('Cliente eliminado.', 'info');
                paint();
              }
            });
          });
        });
      };

      paint();
    }
  };

  global.Moto.app.registerView('clients', ClientsView);
})(window);
