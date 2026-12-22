/* ============================================================================
   MotoTorque — Workshop Service Orders Module
   Pipeline, Create/Edit Order, Inline Moto/Client, Parts & Labor, Charge & Print
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  const STATUSES = ['Pendiente', 'En reparación', 'Finalizada', 'Entregada'];
  const state = {
    search: '',
    status: 'ALL',
    page: 1,
    pageSize: 8
  };

  function openOrderModal(existingOrder, onSaved) {
    const isEdit = !!existingOrder;
    const s = Store.get();
    const parts = isEdit ? JSON.parse(JSON.stringify(existingOrder.parts || [])) : [];
    const labor = isEdit ? JSON.parse(JSON.stringify(existingOrder.labor || [])) : [];
    const prevPartsMap = {};
    if (isEdit) {
      (existingOrder.parts || []).forEach(function (pt) {
        prevPartsMap[pt.productId] = (prevPartsMap[pt.productId] || 0) + Number(pt.qty);
      });
    }

    let selectedClientId = isEdit ? existingOrder.clientId : (s.clients[0] ? s.clients[0].id : '');
    let selectedMotoId = isEdit ? existingOrder.motoId : '';
    let selectedStatus = isEdit ? existingOrder.status : 'Pendiente';
    let selectedTech = isEdit ? existingOrder.technician : ((s.settings.technicians && s.settings.technicians[0]) || 'Mateo Restrepo');
    let diagnosis = isEdit ? (existingOrder.diagnosis || '') : '';
    let discount = isEdit ? (Number(existingOrder.discount) || 0) : 0;
    let paymentMethod = isEdit ? (existingOrder.paymentMethod || 'Efectivo') : 'Efectivo';

    const buildBody = function () {
      const clientOpts = s.clients.map(function (c) {
        return '<option value="' + c.id + '"' + (c.id === selectedClientId ? ' selected' : '') + '>' + Utils.escapeHtml(c.name) + ' (' + Utils.escapeHtml(c.document) + ')</option>';
      }).join('');

      const clientMotos = s.motorcycles.filter(function (m) { return m.clientId === selectedClientId; });
      if (!clientMotos.find(function (m) { return m.id === selectedMotoId; })) {
        selectedMotoId = clientMotos[0] ? clientMotos[0].id : '';
      }
      const motoOpts = clientMotos.length
        ? clientMotos.map(function (m) {
          return '<option value="' + m.id + '"' + (m.id === selectedMotoId ? ' selected' : '') + '>' + Utils.escapeHtml(m.plate + ' · ' + m.brand + ' ' + m.model + ' (' + m.cc + ')') + '</option>';
        }).join('')
        : '<option value="">Este cliente no tiene motos registradas</option>';

      const techOpts = (s.settings.technicians || ['Mateo Restrepo', 'Jhonathan Vega']).map(function (t) {
        return '<option value="' + Utils.escapeHtml(t) + '"' + (t === selectedTech ? ' selected' : '') + '>' + Utils.escapeHtml(t) + '</option>';
      }).join('');

      const prodOpts = s.products.map(function (p) {
        return '<option value="' + p.id + '">' + Utils.escapeHtml(p.code + ' — ' + p.name + ' (Stock: ' + p.stock + ' · ' + Utils.currency(p.price) + ')') + '</option>';
      }).join('');

      const partsRows = parts.length
        ? parts.map(function (pt, idx) {
          return '<tr><td>' + Utils.escapeHtml(pt.name) + '</td><td class="text-center tabular">' + pt.qty + '</td><td class="text-right tabular">' + Utils.currency(pt.price) + '</td><td class="text-right tabular"><strong>' + Utils.currency(pt.qty * pt.price) + '</strong></td><td class="text-right"><button type="button" class="icon-btn danger" data-rm-part="' + idx + '">' + icon('trash', 14) + '</button></td></tr>';
        }).join('')
        : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:0.75rem">Sin repuestos agregados</td></tr>';

      const laborRows = labor.length
        ? labor.map(function (lb, idx) {
          return '<tr><td>' + Utils.escapeHtml(lb.description) + '</td><td class="text-right tabular"><strong>' + Utils.currency(lb.price) + '</strong></td><td class="text-right"><button type="button" class="icon-btn danger" data-rm-labor="' + idx + '">' + icon('trash', 14) + '</button></td></tr>';
        }).join('')
        : '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:0.75rem">Sin mano de obra agregada</td></tr>';

      const partsSum = parts.reduce(function (a, b) { return a + b.qty * b.price; }, 0);
      const laborSum = labor.reduce(function (a, b) { return a + Number(b.price); }, 0);
      const subtotal = partsSum + laborSum;
      const total = Math.max(0, subtotal - (Number(discount) || 0));

      return (
        '<form id="os-form" novalidate>' +
        '<div class="form-section-title">Cliente y motocicleta</div>' +
        '<div class="form-grid" style="margin-bottom:1.1rem">' +
        '<div class="form-group">' +
        '<label class="form-label">Cliente <span class="req">*</span></label>' +
        '<select id="os-client" class="form-control">' + clientOpts + '</select>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">Motocicleta <span class="req">*</span></label>' +
        '<div style="display:flex;gap:0.4rem">' +
        '<select id="os-moto" class="form-control" style="flex:1">' + motoOpts + '</select>' +
        '<button type="button" class="btn btn-secondary" id="os-add-moto" title="Nueva moto">' + icon('plus', 15) + '</button>' +
        '</div>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">Estado de reparación</label>' +
        '<select id="os-status" class="form-control">' +
        STATUSES.map(function (st) { return '<option value="' + st + '"' + (st === selectedStatus ? ' selected' : '') + '>' + st + '</option>'; }).join('') +
        '</select>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">Técnico asignado</label>' +
        '<select id="os-tech" class="form-control">' + techOpts + '</select>' +
        '</div>' +
        '<div class="form-group span-2">' +
        '<label class="form-label">Diagnóstico / Motivo de ingreso <span class="req">*</span></label>' +
        '<textarea id="os-diagnosis" class="form-control" placeholder="Describe fallas reportadas, kilometraje o trabajos solicitados...">' + Utils.escapeHtml(diagnosis) + '</textarea>' +
        '</div>' +
        '</div>' +

        '<div class="form-section-title">Repuestos utilizados</div>' +
        '<div class="editor-add-row">' +
        '<select id="os-part-select" class="form-control form-control-sm">' + prodOpts + '</select>' +
        '<input type="number" id="os-part-qty" min="1" value="1" class="form-control form-control-sm tabular" placeholder="Cant." />' +
        '<button type="button" class="btn btn-secondary btn-sm" id="os-add-part">' + icon('plus', 14) + 'Agregar</button>' +
        '</div>' +
        '<div class="table-wrap" style="margin-bottom:1.1rem"><table class="items-editor-table">' +
        '<thead><tr><th>Repuesto</th><th class="text-center">Cant.</th><th class="text-right">Unitario</th><th class="text-right">Subtotal</th><th></th></tr></thead>' +
        '<tbody>' + partsRows + '</tbody></table></div>' +

        '<div class="form-section-title">Mano de obra</div>' +
        '<div class="editor-add-row labor-row">' +
        '<input type="text" id="os-labor-desc" class="form-control form-control-sm" placeholder="Ej: Sincronización y calibración de válvulas" />' +
        '<input type="number" id="os-labor-price" min="0" step="1000" class="form-control form-control-sm tabular" placeholder="Valor COP" />' +
        '<button type="button" class="btn btn-secondary btn-sm" id="os-add-labor">' + icon('plus', 14) + 'Agregar</button>' +
        '</div>' +
        '<div class="table-wrap" style="margin-bottom:1.1rem"><table class="items-editor-table">' +
        '<thead><tr><th>Concepto</th><th class="text-right">Valor</th><th></th></tr></thead>' +
        '<tbody>' + laborRows + '</tbody></table></div>' +

        '<div class="os-summary-box">' +
        '<div class="os-summary-controls">' +
        '<div class="form-group"><label class="form-label">Descuento (COP)</label><input type="number" id="os-discount" min="0" class="form-control form-control-sm tabular" value="' + discount + '" /></div>' +
        '<div class="form-group"><label class="form-label">Método de pago</label><select id="os-method" class="form-control form-control-sm">' +
        ['Efectivo', 'Nequi', 'Daviplata', 'Transferencia', 'Tarjeta'].map(function (m) {
          return '<option value="' + m + '"' + (m === paymentMethod ? ' selected' : '') + '>' + m + '</option>';
        }).join('') +
        '</select></div>' +
        '</div>' +
        '<div style="text-align:right">' +
        '<div style="font-size:0.78125rem;color:var(--text-muted)">Subtotal: <strong class="tabular">' + Utils.currency(subtotal) + '</strong></div>' +
        '<div style="font-size:1.15rem;font-weight:800;color:var(--text-primary);margin-top:2px" class="tabular">Total: ' + Utils.currency(total) + '</div>' +
        '</div>' +
        '</div>' +
        '</form>'
      );
    };

    const modalRef = UI.openModal({
      title: isEdit ? 'Editar orden ' + existingOrder.number : 'Nueva orden de servicio',
      subtitle: 'Registra diagnóstico, repuestos empleados y mano de obra.',
      size: 'xl',
      bodyHtml: buildBody(),
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="os-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-primary" id="os-save">' + icon('check', 15) + (isEdit ? 'Guardar cambios' : 'Crear orden') + '</button>',
      onOpen: function (dlg, close) {
        const bindInner = function () {
          dlg.querySelector('#os-client').addEventListener('change', function (e) {
            selectedClientId = e.target.value;
            selectedMotoId = '';
            refreshBody();
          });
          dlg.querySelector('#os-moto').addEventListener('change', function (e) { selectedMotoId = e.target.value; });
          dlg.querySelector('#os-status').addEventListener('change', function (e) { selectedStatus = e.target.value; });
          dlg.querySelector('#os-tech').addEventListener('change', function (e) { selectedTech = e.target.value; });
          dlg.querySelector('#os-diagnosis').addEventListener('input', function (e) { diagnosis = e.target.value; });
          dlg.querySelector('#os-discount').addEventListener('change', function (e) {
            discount = Math.max(0, Number(e.target.value) || 0);
            refreshBody();
          });
          dlg.querySelector('#os-method').addEventListener('change', function (e) { paymentMethod = e.target.value; });

          dlg.querySelector('#os-add-moto').addEventListener('click', function () {
            if (!selectedClientId) { UI.toast('Selecciona primero un cliente.', 'warning'); return; }
            if (dlg.querySelector('#os-inline-moto')) return;
            const box = document.createElement('div');
            box.id = 'os-inline-moto';
            box.style.cssText = 'margin-top:0.6rem;padding:0.85rem;background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:var(--radius-md);grid-column:1 / -1';
            box.innerHTML =
              '<div style="font-size:0.75rem;font-weight:700;color:var(--text-secondary);margin-bottom:0.5rem">Registrar nueva motocicleta para este cliente</div>' +
              '<div class="form-grid">' +
              '<input id="im-plate" class="form-control form-control-sm mono" placeholder="Placa (Ej: ABC12D) *" style="text-transform:uppercase" />' +
              '<input id="im-cc" class="form-control form-control-sm" placeholder="Cilindraje (Ej: 150 cc) *" />' +
              '<input id="im-brand" class="form-control form-control-sm" placeholder="Marca (Ej: Yamaha) *" />' +
              '<input id="im-model" class="form-control form-control-sm" placeholder="Modelo (Ej: FZ 2.0) *" />' +
              '</div>' +
              '<div style="display:flex;justify-content:flex-end;gap:0.45rem;margin-top:0.6rem">' +
              '<button type="button" class="btn btn-ghost btn-sm" id="im-cancel-os">Cancelar</button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="im-save-os">Guardar moto</button>' +
              '</div>';
            dlg.querySelector('#os-moto').closest('.form-grid').appendChild(box);
            box.querySelector('#im-cancel-os').addEventListener('click', function () { box.remove(); });
            box.querySelector('#im-save-os').addEventListener('click', function () {
              const plate = box.querySelector('#im-plate').value.trim().toUpperCase();
              const cc = box.querySelector('#im-cc').value.trim();
              const brand = box.querySelector('#im-brand').value.trim();
              const model = box.querySelector('#im-model').value.trim();
              if (!plate || !brand || !model || !cc) {
                UI.toast('Completa placa, marca, modelo y cilindraje.', 'warning');
                return;
              }
              const moto = { id: Utils.uid('m'), clientId: selectedClientId, plate, brand, model, cc, color: '' };
              Store.get().motorcycles.push(moto);
              Store.save();
              selectedMotoId = moto.id;
              UI.toast('Motocicleta ' + plate + ' registrada.', 'success');
              refreshBody();
            });
          });

          dlg.querySelector('#os-add-part').addEventListener('click', function () {
            const pid = dlg.querySelector('#os-part-select').value;
            const qty = Math.max(1, parseInt(dlg.querySelector('#os-part-qty').value, 10) || 1);
            const prod = Store.getProduct(pid);
            if (!prod) return;
            const prevUsed = prevPartsMap[pid] || 0;
            const curUsed = parts.filter(function (pt) { return pt.productId === pid; }).reduce(function (a, b) { return a + b.qty; }, 0);
            if (curUsed + qty - prevUsed > prod.stock) {
              UI.toast('Stock insuficiente de ' + prod.name + ' (disponible: ' + prod.stock + ').', 'warning');
              return;
            }
            const existing = parts.find(function (pt) { return pt.productId === pid; });
            if (existing) existing.qty += qty;
            else parts.push({ productId: prod.id, name: prod.name, qty: qty, price: Number(prod.price) || 0 });
            refreshBody();
          });

          dlg.querySelectorAll('[data-rm-part]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              parts.splice(parseInt(btn.getAttribute('data-rm-part'), 10), 1);
              refreshBody();
            });
          });

          dlg.querySelector('#os-add-labor').addEventListener('click', function () {
            const desc = dlg.querySelector('#os-labor-desc').value.trim();
            const price = Number(dlg.querySelector('#os-labor-price').value);
            if (!desc || isNaN(price) || price <= 0) {
              UI.toast('Ingresa descripción y valor de mano de obra.', 'warning');
              return;
            }
            labor.push({ description: desc, price: price });
            refreshBody();
          });

          dlg.querySelectorAll('[data-rm-labor]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              labor.splice(parseInt(btn.getAttribute('data-rm-labor'), 10), 1);
              refreshBody();
            });
          });
        };

        const refreshBody = function () {
          dlg.querySelector('.modal-body').innerHTML = buildBody();
          bindInner();
        };

        bindInner();
        dlg.querySelector('#os-cancel').addEventListener('click', close);
        dlg.querySelector('#os-save').addEventListener('click', function () {
          if (!selectedClientId) { UI.toast('Selecciona un cliente.', 'error'); return; }
          if (!selectedMotoId) { UI.toast('Selecciona o registra una motocicleta para el cliente.', 'error'); return; }
          if (!diagnosis.trim()) { UI.toast('Describe el diagnóstico o motivo de ingreso.', 'error'); return; }

          // Compute stock delta for parts used
          const newPartsMap = {};
          parts.forEach(function (pt) { newPartsMap[pt.productId] = (newPartsMap[pt.productId] || 0) + Number(pt.qty); });
          const allPids = new Set(Object.keys(prevPartsMap).concat(Object.keys(newPartsMap)));
          allPids.forEach(function (pid) {
            const delta = (newPartsMap[pid] || 0) - (prevPartsMap[pid] || 0);
            if (delta !== 0) Store.adjustStock(pid, -delta);
          });

          const partsSum = parts.reduce(function (a, b) { return a + b.qty * b.price; }, 0);
          const laborSum = labor.reduce(function (a, b) { return a + Number(b.price); }, 0);
          const subtotal = partsSum + laborSum;
          const disc = Math.min(subtotal, Math.max(0, Number(discount) || 0));
          const total = subtotal - disc;
          const moto = Store.getMoto(selectedMotoId);

          if (isEdit) {
            Object.assign(existingOrder, {
              clientId: selectedClientId,
              motoId: selectedMotoId,
              technician: selectedTech,
              status: selectedStatus,
              diagnosis: diagnosis.trim(),
              parts: parts,
              labor: labor,
              subtotal: subtotal,
              discount: disc,
              total: total,
              paymentMethod: paymentMethod,
              updatedAt: Utils.nowISO()
            });
            Store.logActivity('service', 'Orden ' + existingOrder.number + ' actualizada (' + selectedStatus + ')');
            UI.toast('Orden ' + existingOrder.number + ' actualizada.', 'success');
          } else {
            const num = Store.nextOrderNumber();
            s.serviceOrders.unshift({
              id: Utils.uid('os'),
              number: num,
              clientId: selectedClientId,
              motoId: selectedMotoId,
              technician: selectedTech,
              status: selectedStatus,
              diagnosis: diagnosis.trim(),
              createdAt: Utils.nowISO(),
              updatedAt: Utils.nowISO(),
              parts: parts,
              labor: labor,
              subtotal: subtotal,
              discount: disc,
              total: total,
              paymentMethod: paymentMethod,
              paid: false,
              receiptNumber: null
            });
            Store.logActivity('service', 'Nueva orden ' + num + ' creada' + (moto ? ' (' + moto.plate + ' ' + moto.brand + ')' : ''));
            UI.toast('Orden ' + num + ' creada exitosamente.', 'success');
          }

          Store.save();
          close();
          if (onSaved) onSaved();
        });
      }
    });
    return modalRef;
  }

  function orderToReceiptObj(order, asInvoiceNumber) {
    const moto = Store.getMoto(order.motoId);
    const items = [];
    (order.parts || []).forEach(function (pt) {
      items.push({ productId: pt.productId, name: pt.name, qty: pt.qty, price: pt.price });
    });
    (order.labor || []).forEach(function (lb) {
      items.push({ name: 'Mano de obra: ' + lb.description, qty: 1, price: lb.price });
    });
    return {
      number: asInvoiceNumber || order.receiptNumber || order.number,
      type: asInvoiceNumber ? 'Servicio' : 'Orden',
      clientId: order.clientId,
      date: Utils.nowISO(),
      items: items,
      subtotal: order.subtotal,
      discount: order.discount || 0,
      total: order.total,
      paymentMethod: order.paymentMethod || 'Efectivo',
      status: order.paid || asInvoiceNumber ? 'Pagada' : order.status,
      motoInfo: moto ? (moto.plate + ' · ' + moto.brand + ' ' + moto.model + ' (' + moto.cc + ')') : ''
    };
  }

  function chargeOrder(order, paint) {
    if (order.paid) {
      UI.openReceiptModal(orderToReceiptObj(order, order.receiptNumber));
      return;
    }
    UI.confirm({
      title: 'Cobrar y generar comprobante',
      message: 'Se cobrará la orden ' + order.number + ' por ' + Utils.currency(order.total) + ' (' + order.paymentMethod + '), se marcará como Entregada y se registrará el ingreso en Caja.',
      confirmText: 'Cobrar e imprimir',
      danger: false,
      onConfirm: function () {
        const number = Store.nextReceiptNumber();
        order.paid = true;
        order.status = 'Entregada';
        order.receiptNumber = number;
        order.updatedAt = Utils.nowISO();

        const saleObj = orderToReceiptObj(order, number);
        saleObj.id = Utils.uid('sal');
        saleObj.serviceOrderId = order.id;

        Store.get().sales.unshift(saleObj);
        Store.addCashMovement('in', 'Servicio Taller ' + order.number + ' (' + number + ')', order.total, order.paymentMethod);
        Store.logActivity('sale', 'Orden ' + order.number + ' cobrada — comprobante ' + number + ' (' + Utils.currency(order.total) + ')');
        Store.save();
        UI.toast('Comprobante ' + number + ' generado.', 'success');
        paint();
        UI.openReceiptModal(saleObj);
      }
    });
  }

  const ServicesView = {
    render(container, params) {
      if (params && params.search !== undefined) { state.search = params.search; state.page = 1; }
      if (params && params.status !== undefined) { state.status = params.status; state.page = 1; }

      const paint = function () {
        const orders = Store.get().serviceOrders;
        const q = Utils.normalize(state.search);

        const filtered = orders.filter(function (o) {
          if (state.status !== 'ALL' && o.status !== state.status) return false;
          if (q) {
            const c = Store.getClient(o.clientId);
            const m = Store.getMoto(o.motoId);
            const hay = Utils.normalize(o.number + ' ' + o.diagnosis + ' ' + (c ? c.name + ' ' + c.document : '') + ' ' + (m ? m.plate + ' ' + m.brand + ' ' + m.model : ''));
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
        if (state.page > totalPages) state.page = totalPages;
        const rows = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

        const pipelineHtml = STATUSES.map(function (st) {
          const count = orders.filter(function (o) { return o.status === st; }).length;
          return (
            '<button type="button" class="pipeline-card' + (state.status === st ? ' active' : '') + '" data-pipe="' + st + '">' +
            '<span class="pipeline-label">' + st + '</span>' +
            '<span class="pipeline-count">' + count + '</span>' +
            '</button>'
          );
        }).join('');

        const tbody = rows.length
          ? rows.map(function (o) {
            const c = Store.getClient(o.clientId);
            const m = Store.getMoto(o.motoId);
            return (
              '<tr>' +
              '<td><div class="cell-primary mono">' + Utils.escapeHtml(o.number) + '</div><div class="cell-sub">' + Utils.formatDate(o.createdAt) + '</div></td>' +
              '<td>' + (m ? '<span class="plate-badge">' + Utils.escapeHtml(m.plate) + '</span><div class="cell-sub">' + Utils.escapeHtml(m.brand + ' ' + m.model + ' · ' + m.cc) + '</div>' : '—') + '</td>' +
              '<td><div class="cell-primary">' + (c ? Utils.escapeHtml(c.name) : '—') + '</div><div class="cell-sub">Téc: ' + Utils.escapeHtml(o.technician || '—') + '</div></td>' +
              '<td><select class="select-inline" style="height:30px;font-size:0.75rem" data-chg-status="' + o.id + '">' +
              STATUSES.map(function (st) { return '<option value="' + st + '"' + (st === o.status ? ' selected' : '') + '>' + st + '</option>'; }).join('') +
              '</select></td>' +
              '<td class="text-right tabular"><strong>' + Utils.currency(o.total) + '</strong><div class="cell-sub">' + (o.paid ? '<span style="color:var(--success-text);font-weight:600">Pagada</span>' : 'Por cobrar') + '</div></td>' +
              '<td class="text-right"><div class="cell-actions">' +
              '<button type="button" class="icon-btn accent" data-charge="' + o.id + '" title="' + (o.paid ? 'Ver comprobante' : 'Cobrar y facturar') + '">' + icon(o.paid ? 'receipt' : 'dollar', 15) + '</button>' +
              '<button type="button" class="icon-btn" data-print-os="' + o.id + '" title="Imprimir orden">' + icon('printer', 15) + '</button>' +
              '<button type="button" class="icon-btn" data-edit="' + o.id + '" title="Editar">' + icon('edit', 15) + '</button>' +
              '<button type="button" class="icon-btn danger" data-del="' + o.id + '" title="Eliminar">' + icon('trash', 15) + '</button>' +
              '</div></td>' +
              '</tr>'
            );
          }).join('')
          : '<tr><td colspan="6">' + UI.emptyState('wrench', 'No hay órdenes de servicio', 'Crea una nueva orden para gestionar las reparaciones del taller.') + '</td></tr>';

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Servicios del Taller</h1><p>Seguimiento de motocicletas, órdenes de reparación, repuestos y mano de obra.</p></div>' +
          '<div class="view-header-actions">' +
          '<button type="button" class="btn btn-primary" id="os-new-btn">' + icon('plus', 15) + 'Nueva orden</button>' +
          '</div></div>' +

          '<div class="status-pipeline">' + pipelineHtml + '</div>' +

          '<div class="card">' +
          '<div class="toolbar">' +
          '<div class="toolbar-group">' +
          '<div class="search-box"><span class="search-box-icon">' + icon('search', 15) + '</span>' +
          '<input type="text" id="os-search" placeholder="Buscar por orden, placa, cliente o marca..." value="' + Utils.escapeHtml(state.search) + '" /></div>' +
          '<select id="os-status-filter" class="select-inline">' +
          '<option value="ALL"' + (state.status === 'ALL' ? ' selected' : '') + '>Todos los estados</option>' +
          STATUSES.map(function (st) { return '<option value="' + st + '"' + (state.status === st ? ' selected' : '') + '>' + st + '</option>'; }).join('') +
          '</select>' +
          '</div>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="os-clear">Limpiar filtros</button>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Orden</th><th>Motocicleta</th><th>Cliente</th><th>Estado</th><th class="text-right">Total</th><th class="text-right">Acciones</th></tr></thead>' +
          '<tbody>' + tbody + '</tbody>' +
          '</table></div>' +
          '<div id="os-pagination"></div>' +
          '</div>';

        UI.renderPagination(container.querySelector('#os-pagination'), { total: filtered.length, page: state.page, pageSize: state.pageSize }, function (p) { state.page = p; paint(); });

        container.querySelectorAll('[data-pipe]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const st = btn.getAttribute('data-pipe');
            state.status = state.status === st ? 'ALL' : st;
            state.page = 1;
            paint();
          });
        });

        const searchEl = container.querySelector('#os-search');
        searchEl.addEventListener('input', Utils.debounce(function () {
          state.search = searchEl.value; state.page = 1; paint();
          const f = container.querySelector('#os-search');
          if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
        }, 180));

        container.querySelector('#os-status-filter').addEventListener('change', function (e) { state.status = e.target.value; state.page = 1; paint(); });
        container.querySelector('#os-clear').addEventListener('click', function () { state.search = ''; state.status = 'ALL'; state.page = 1; paint(); });
        container.querySelector('#os-new-btn').addEventListener('click', function () { openOrderModal(null, paint); });

        container.querySelectorAll('[data-chg-status]').forEach(function (sel) {
          sel.addEventListener('change', function () {
            const id = sel.getAttribute('data-chg-status');
            const order = Store.get().serviceOrders.find(function (x) { return x.id === id; });
            if (order) {
              order.status = sel.value;
              order.updatedAt = Utils.nowISO();
              Store.logActivity('service', 'Orden ' + order.number + ' cambió a estado "' + sel.value + '"');
              Store.save();
              UI.toast('Estado actualizado a ' + sel.value + '.', 'success');
              paint();
            }
          });
        });

        container.querySelectorAll('[data-edit]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const o = Store.get().serviceOrders.find(function (x) { return x.id === btn.getAttribute('data-edit'); });
            if (o) openOrderModal(o, paint);
          });
        });
        container.querySelectorAll('[data-charge]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const o = Store.get().serviceOrders.find(function (x) { return x.id === btn.getAttribute('data-charge'); });
            if (o) chargeOrder(o, paint);
          });
        });
        container.querySelectorAll('[data-print-os]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const o = Store.get().serviceOrders.find(function (x) { return x.id === btn.getAttribute('data-print-os'); });
            if (o) UI.openReceiptModal(orderToReceiptObj(o, null));
          });
        });
        container.querySelectorAll('[data-del]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const o = Store.get().serviceOrders.find(function (x) { return x.id === btn.getAttribute('data-del'); });
            if (!o) return;
            UI.confirm({
              title: 'Eliminar orden de servicio',
              message: '¿Deseas eliminar la orden ' + o.number + '? Esta acción no se puede deshacer.',
              confirmText: 'Eliminar',
              onConfirm: function () {
                const s = Store.get();
                s.serviceOrders = s.serviceOrders.filter(function (x) { return x.id !== o.id; });
                Store.logActivity('service', 'Orden eliminada: ' + o.number);
                Store.save();
                UI.toast('Orden eliminada.', 'info');
                paint();
              }
            });
          });
        });
      };

      paint();
      if (params && params.openNew) openOrderModal(null, paint);
    }
  };

  global.Moto.app.registerView('services', ServicesView);
})(window);
