/* ============================================================================
   MotoTorque — Purchases Module (Restock Inventory, Costs & Purchase History)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  function openNewPurchaseModal(onSaved) {
    const s = Store.get();
    if (!s.suppliers.length) {
      UI.toast('Primero registra al menos un proveedor.', 'warning');
      return;
    }
    const items = [];
    let supplierId = s.suppliers[0].id;
    let date = Utils.todayISO();
    let notes = '';

    const buildBody = function () {
      const supOpts = s.suppliers.map(function (sup) {
        return '<option value="' + sup.id + '"' + (sup.id === supplierId ? ' selected' : '') + '>' + Utils.escapeHtml(sup.company) + '</option>';
      }).join('');
      const prodOpts = s.products.map(function (p) {
        return '<option value="' + p.id + '" data-cost="' + p.cost + '">' + Utils.escapeHtml(p.code + ' — ' + p.name + ' (Costo: ' + Utils.currency(p.cost) + ')') + '</option>';
      }).join('');
      const rows = items.length
        ? items.map(function (it, idx) {
          return '<tr><td>' + Utils.escapeHtml(it.name) + '</td><td class="text-center tabular">' + it.qty + '</td><td class="text-right tabular">' + Utils.currency(it.cost) + '</td><td class="text-right tabular"><strong>' + Utils.currency(it.qty * it.cost) + '</strong></td><td class="text-right"><button type="button" class="icon-btn danger" data-rm="' + idx + '">' + icon('trash', 14) + '</button></td></tr>';
        }).join('')
        : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:1rem">Agrega productos para ingresar al inventario.</td></tr>';
      const total = items.reduce(function (a, b) { return a + b.qty * b.cost; }, 0);

      return (
        '<div class="form-grid" style="margin-bottom:1rem">' +
        '<div class="form-group"><label class="form-label">Proveedor <span class="req">*</span></label><select id="pur-sup" class="form-control">' + supOpts + '</select></div>' +
        '<div class="form-group"><label class="form-label">Fecha de compra <span class="req">*</span></label><input type="date" id="pur-date" class="form-control" value="' + date + '" /></div>' +
        '<div class="form-group span-2"><label class="form-label">Observaciones</label><input type="text" id="pur-notes" class="form-control" value="' + Utils.escapeHtml(notes) + '" placeholder="Número de factura del proveedor o notas de entrega..." /></div>' +
        '</div>' +

        '<div class="form-section-title">Agregar repuestos</div>' +
        '<div class="editor-add-row three-col">' +
        '<select id="pur-prod" class="form-control form-control-sm">' + prodOpts + '</select>' +
        '<input type="number" id="pur-qty" min="1" value="1" class="form-control form-control-sm tabular" placeholder="Cant." />' +
        '<input type="number" id="pur-cost" min="0" step="100" class="form-control form-control-sm tabular" placeholder="Costo unit." />' +
        '<button type="button" class="btn btn-secondary btn-sm" id="pur-add">' + icon('plus', 14) + 'Agregar</button>' +
        '</div>' +

        '<div class="table-wrap"><table class="items-editor-table"><thead><tr><th>Producto</th><th class="text-center">Cant.</th><th class="text-right">Costo Unit.</th><th class="text-right">Subtotal</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div style="text-align:right;margin-top:0.85rem;font-size:1.1rem;font-weight:800" class="tabular">Total compra: ' + Utils.currency(total) + '</div>'
      );
    };

    UI.openModal({
      title: 'Registrar compra de repuestos',
      subtitle: 'Las existencias del inventario se sumarán automáticamente.',
      size: 'lg',
      bodyHtml: buildBody(),
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="pur-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-primary" id="pur-save">' + icon('check', 15) + 'Registrar compra</button>',
      onOpen: function (dlg, close) {
        const bindInner = function () {
          const prodSel = dlg.querySelector('#pur-prod');
          const costInput = dlg.querySelector('#pur-cost');
          const syncCost = function () {
            const opt = prodSel.options[prodSel.selectedIndex];
            if (opt) costInput.value = opt.getAttribute('data-cost') || '';
          };
          syncCost();
          prodSel.addEventListener('change', syncCost);
          dlg.querySelector('#pur-sup').addEventListener('change', function (e) { supplierId = e.target.value; });
          dlg.querySelector('#pur-date').addEventListener('change', function (e) { date = e.target.value; });
          dlg.querySelector('#pur-notes').addEventListener('input', function (e) { notes = e.target.value; });

          dlg.querySelector('#pur-add').addEventListener('click', function () {
            const p = Store.getProduct(prodSel.value);
            const qty = Math.max(1, parseInt(dlg.querySelector('#pur-qty').value, 10) || 1);
            const cost = Number(costInput.value);
            if (!p || isNaN(cost) || cost < 0) { UI.toast('Verifica producto y costo.', 'warning'); return; }
            const ex = items.find(function (x) { return x.productId === p.id; });
            if (ex) { ex.qty += qty; ex.cost = cost; }
            else items.push({ productId: p.id, name: p.name, qty: qty, cost: cost });
            refreshBody();
          });

          dlg.querySelectorAll('[data-rm]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              items.splice(parseInt(btn.getAttribute('data-rm'), 10), 1);
              refreshBody();
            });
          });
        };
        const refreshBody = function () {
          dlg.querySelector('.modal-body').innerHTML = buildBody();
          bindInner();
        };
        bindInner();

        dlg.querySelector('#pur-cancel').addEventListener('click', close);
        dlg.querySelector('#pur-save').addEventListener('click', function () {
          if (!items.length) { UI.toast('Agrega al menos un producto a la compra.', 'error'); return; }
          const number = Store.nextPurchaseNumber();
          const total = items.reduce(function (a, b) { return a + b.qty * b.cost; }, 0);
          items.forEach(function (it) {
            const p = Store.getProduct(it.productId);
            if (p) {
              p.stock = (Number(p.stock) || 0) + Number(it.qty);
              if (it.cost > 0) p.cost = Number(it.cost);
            }
          });
          Store.get().purchases.unshift({
            id: Utils.uid('pur'),
            number: number,
            supplierId: supplierId,
            date: date,
            status: 'Pagada',
            notes: notes.trim(),
            items: items,
            total: total
          });
          const sup = Store.getSupplier(supplierId);
          Store.addCashMovement('out', 'Compra repuestos ' + number + (sup ? ' — ' + sup.company : ''), total, 'Transferencia');
          Store.logActivity('purchase', 'Compra ' + number + ' registrada por ' + Utils.currency(total));
          Store.save();
          UI.toast('Compra ' + number + ' registrada y stock actualizado.', 'success');
          close();
          if (onSaved) onSaved();
        });
      }
    });
  }

  function openPurchaseDetail(pur) {
    const sup = Store.getSupplier(pur.supplierId);
    const rows = (pur.items || []).map(function (it) {
      return '<tr><td>' + Utils.escapeHtml(it.name) + '</td><td class="text-center tabular">' + it.qty + '</td><td class="text-right tabular">' + Utils.currency(it.cost) + '</td><td class="text-right tabular"><strong>' + Utils.currency(it.qty * it.cost) + '</strong></td></tr>';
    }).join('');
    UI.openModal({
      title: 'Detalle de compra ' + pur.number,
      subtitle: (sup ? sup.company : 'Proveedor') + ' · ' + Utils.formatDate(pur.date),
      size: 'lg',
      bodyHtml:
        '<div class="table-wrap"><table class="items-editor-table"><thead><tr><th>Producto</th><th class="text-center">Cant.</th><th class="text-right">Costo Unit.</th><th class="text-right">Subtotal</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        (pur.notes ? '<div style="margin-top:0.9rem;font-size:0.8125rem;color:var(--text-secondary)"><strong>Notas:</strong> ' + Utils.escapeHtml(pur.notes) + '</div>' : '') +
        '<div style="text-align:right;margin-top:1rem;font-size:1.15rem;font-weight:800" class="tabular">Total: ' + Utils.currency(pur.total) + '</div>',
      footerHtml: '<button type="button" class="btn btn-secondary" id="pd-close">Cerrar</button>',
      onOpen: function (dlg, close) { dlg.querySelector('#pd-close').addEventListener('click', close); }
    });
  }

  const PurchasesView = {
    render(container) {
      const paint = function () {
        const s = Store.get();
        const totalMonth = s.purchases
          .filter(function (p) { return Utils.monthKey(p.date) === Utils.currentMonthKey(); })
          .reduce(function (a, b) { return a + Number(b.total); }, 0);
        const totalAll = s.purchases.reduce(function (a, b) { return a + Number(b.total); }, 0);

        const tbody = s.purchases.length
          ? s.purchases.map(function (pur) {
            const sup = Store.getSupplier(pur.supplierId);
            return (
              '<tr>' +
              '<td class="mono" style="font-weight:600">' + Utils.escapeHtml(pur.number) + '</td>' +
              '<td>' + Utils.formatDate(pur.date) + '</td>' +
              '<td><div class="cell-primary">' + (sup ? Utils.escapeHtml(sup.company) : '—') + '</div><div class="cell-sub">' + Utils.escapeHtml(pur.notes || 'Reposición de inventario') + '</div></td>' +
              '<td class="text-center tabular">' + (pur.items ? pur.items.reduce(function (a, b) { return a + Number(b.qty); }, 0) : 0) + ' uds.</td>' +
              '<td>' + UI.badge(pur.status || 'Pagada') + '</td>' +
              '<td class="text-right tabular"><strong>' + Utils.currency(pur.total) + '</strong></td>' +
              '<td class="text-right"><button type="button" class="icon-btn info" data-view="' + pur.id + '" title="Ver detalle">' + icon('eye', 15) + '</button></td>' +
              '</tr>'
            );
          }).join('')
          : '<tr><td colspan="7">' + UI.emptyState('bag', 'Sin compras registradas', 'Registra una compra para reponer repuestos en tu inventario.') + '</td></tr>';

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Compras de Repuestos</h1><p>Registra entradas de mercancía por proveedor y actualiza costos y existencias.</p></div>' +
          '<div class="view-header-actions"><button type="button" class="btn btn-primary" id="pur-new">' + icon('plus', 15) + 'Registrar compra</button></div>' +
          '</div>' +
          '<section class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Compras registradas</span><span class="kpi-icon">' + icon('bag', 17) + '</span></div><div class="kpi-value">' + s.purchases.length + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Inversión del mes</span><span class="kpi-icon accent">' + icon('dollar', 17) + '</span></div><div class="kpi-value">' + Utils.currency(totalMonth) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Histórico acumulado</span><span class="kpi-icon">' + icon('chart', 17) + '</span></div><div class="kpi-value">' + Utils.currency(totalAll) + '</div></div>' +
          '</section>' +
          '<div class="card"><div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Número</th><th>Fecha</th><th>Proveedor</th><th class="text-center">Unidades</th><th>Estado</th><th class="text-right">Total</th><th class="text-right">Ver</th></tr></thead>' +
          '<tbody>' + tbody + '</tbody>' +
          '</table></div></div>';

        container.querySelector('#pur-new').addEventListener('click', function () { openNewPurchaseModal(paint); });
        container.querySelectorAll('[data-view]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const p = s.purchases.find(function (x) { return x.id === btn.getAttribute('data-view'); });
            if (p) openPurchaseDetail(p);
          });
        });
      };

      paint();
    }
  };

  global.Moto.app.registerView('purchases', PurchasesView);
})(window);
