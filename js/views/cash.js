/* ============================================================================
   MotoTorque — Cash Register Module (Open, Movements, Balance & Close)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  function openCashModal(onDone) {
    UI.openModal({
      title: 'Apertura de caja',
      subtitle: 'Ingresa la base inicial de efectivo para comenzar el turno.',
      size: 'sm',
      bodyHtml:
        '<form id="open-cash-form" novalidate>' +
        '<div class="form-group">' +
        '<label class="form-label">Base inicial en efectivo (COP) <span class="req">*</span></label>' +
        '<input type="number" name="amount" min="0" step="1000" value="300000" class="form-control tabular" />' +
        '</div></form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="oc-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-success" id="oc-save">' + icon('unlock', 15) + 'Abrir caja</button>',
      onOpen: function (dlg, close) {
        dlg.querySelector('#oc-cancel').addEventListener('click', close);
        dlg.querySelector('#oc-save').addEventListener('click', function () {
          const amt = Number(dlg.querySelector('[name="amount"]').value);
          if (isNaN(amt) || amt < 0) { UI.toast('Ingresa un valor inicial válido.', 'error'); return; }
          const user = Store.getUser();
          Store.get().cashSession = {
            isOpen: true,
            id: Utils.uid('cash'),
            openedAt: Utils.nowISO(),
            openingAmount: amt,
            openedBy: user ? user.name : 'Administrador',
            movements: []
          };
          Store.logActivity('info', 'Caja abierta con base inicial de ' + Utils.currency(amt));
          Store.save();
          UI.toast('Caja abierta correctamente.', 'success');
          close();
          if (onDone) onDone();
        });
      }
    });
  }

  function openMovementModal(onDone) {
    UI.openModal({
      title: 'Registrar movimiento de caja',
      subtitle: 'Ingreso o retiro manual de efectivo.',
      size: 'sm',
      bodyHtml:
        '<form id="cm-form" novalidate>' +
        '<div class="form-group" style="margin-bottom:0.85rem"><label class="form-label">Tipo</label><select name="type" class="form-control"><option value="in">Ingreso a caja</option><option value="out">Egreso / Retiro de caja</option></select></div>' +
        '<div class="form-group" style="margin-bottom:0.85rem"><label class="form-label">Concepto <span class="req">*</span></label><input name="concept" class="form-control" placeholder="Ej: Cambio de sencillos, retiro propietario..." /></div>' +
        '<div class="form-group" style="margin-bottom:0.85rem"><label class="form-label">Valor (COP) <span class="req">*</span></label><input name="amount" type="number" min="1" step="500" class="form-control tabular" placeholder="0" /></div>' +
        '<div class="form-group"><label class="form-label">Método</label><select name="method" class="form-control"><option>Efectivo</option><option>Nequi</option><option>Daviplata</option><option>Transferencia</option><option>Tarjeta</option></select></div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="cm-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-primary" id="cm-save">Registrar</button>',
      onOpen: function (dlg, close) {
        dlg.querySelector('#cm-cancel').addEventListener('click', close);
        dlg.querySelector('#cm-save').addEventListener('click', function () {
          const f = dlg.querySelector('#cm-form');
          const concept = f.concept.value.trim();
          const amount = Number(f.amount.value);
          if (!concept || isNaN(amount) || amount <= 0) {
            UI.toast('Completa el concepto y un valor mayor a 0.', 'error');
            return;
          }
          Store.addCashMovement(f.type.value, concept, amount, f.method.value);
          Store.save();
          UI.toast('Movimiento registrado en caja.', 'success');
          close();
          if (onDone) onDone();
        });
      }
    });
  }

  function openCloseCashModal(summary, onDone) {
    UI.openModal({
      title: 'Cierre de caja y arqueo',
      subtitle: 'Compara el saldo esperado con el dinero contado.',
      size: 'sm',
      bodyHtml:
        '<div class="detail-kv-grid" style="grid-template-columns:1fr;margin-bottom:1rem">' +
        '<div class="detail-kv"><div class="detail-kv-label">Saldo esperado en sistema</div><div class="detail-kv-value tabular" style="font-size:1.25rem">' + Utils.currency(summary.balance) + '</div></div>' +
        '</div>' +
        '<div class="form-group" style="margin-bottom:0.85rem"><label class="form-label">Valor contado en arqueo (COP) <span class="req">*</span></label><input type="number" id="cc-counted" min="0" value="' + summary.balance + '" class="form-control tabular" /></div>' +
        '<div id="cc-diff-box" class="alert alert-success" style="margin-bottom:0.85rem">Diferencia: <strong>$0 (Cuadrado)</strong></div>' +
        '<div class="form-group"><label class="form-label">Observaciones de cierre</label><textarea id="cc-notes" class="form-control" placeholder="Novedades del turno..."></textarea></div>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="cc-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-danger" id="cc-confirm">' + icon('lock', 15) + 'Cerrar caja</button>',
      onOpen: function (dlg, close) {
        const input = dlg.querySelector('#cc-counted');
        const box = dlg.querySelector('#cc-diff-box');
        input.addEventListener('input', function () {
          const diff = (Number(input.value) || 0) - summary.balance;
          if (diff === 0) {
            box.className = 'alert alert-success';
            box.innerHTML = 'Diferencia: <strong>$0 (Cuadrado)</strong>';
          } else {
            box.className = diff < 0 ? 'alert alert-danger' : 'alert alert-warning';
            box.innerHTML = 'Diferencia: <strong class="tabular">' + (diff > 0 ? '+' : '') + Utils.currency(diff) + '</strong> (' + (diff < 0 ? 'Faltante' : 'Sobrante') + ')';
          }
        });
        dlg.querySelector('#cc-cancel').addEventListener('click', close);
        dlg.querySelector('#cc-confirm').addEventListener('click', function () {
          const counted = Number(input.value);
          if (isNaN(counted) || counted < 0) { UI.toast('Valor contado inválido.', 'error'); return; }
          const diff = counted - summary.balance;
          const s = Store.get();
          s.cashHistory.unshift({
            id: s.cashSession.id,
            openedAt: s.cashSession.openedAt,
            closedAt: Utils.nowISO(),
            openedBy: s.cashSession.openedBy,
            openingAmount: summary.openingAmount,
            totalIn: summary.totalIn,
            totalOut: summary.totalOut,
            expectedAmount: summary.balance,
            countedAmount: counted,
            difference: diff,
            notes: dlg.querySelector('#cc-notes').value.trim()
          });
          s.cashSession = { isOpen: false, movements: [] };
          Store.logActivity('info', 'Cierre de caja realizado. Contado: ' + Utils.currency(counted));
          Store.save();
          UI.toast('Cierre de caja guardado en el historial.', 'success');
          close();
          if (onDone) onDone();
        });
      }
    });
  }

  const CashView = {
    render(container) {
      const paint = function () {
        const s = Store.get();
        const sum = Store.getCashSummary();

        const movRows = sum.movements.length
          ? sum.movements.map(function (m) {
            const isIn = m.type === 'in';
            return (
              '<tr>' +
              '<td>' + Utils.formatDateTime(m.date) + '</td>' +
              '<td>' + Utils.escapeHtml(m.concept) + '</td>' +
              '<td><span class="badge ' + (isIn ? 'badge-success' : 'badge-danger') + '">' + (isIn ? 'Ingreso' : 'Egreso') + '</span></td>' +
              '<td>' + Utils.escapeHtml(m.method || 'Efectivo') + '</td>' +
              '<td class="text-right tabular" style="font-weight:700;color:' + (isIn ? 'var(--success-text)' : 'var(--danger-text)') + '">' + (isIn ? '+' : '-') + Utils.currency(m.amount) + '</td>' +
              '</tr>'
            );
          }).join('')
          : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:1.5rem">No hay movimientos registrados en este turno.</td></tr>';

        const histRows = s.cashHistory.length
          ? s.cashHistory.map(function (h) {
            return (
              '<tr>' +
              '<td><div>' + Utils.formatDateTime(h.closedAt) + '</div><div class="cell-sub">Abierta por: ' + Utils.escapeHtml(h.openedBy || '—') + '</div></td>' +
              '<td class="text-right tabular">' + Utils.currency(h.openingAmount) + '</td>' +
              '<td class="text-right tabular" style="color:var(--success-text)">+' + Utils.currency(h.totalIn) + '</td>' +
              '<td class="text-right tabular" style="color:var(--danger-text)">-' + Utils.currency(h.totalOut) + '</td>' +
              '<td class="text-right tabular"><strong>' + Utils.currency(h.countedAmount) + '</strong></td>' +
              '<td class="text-right tabular" style="font-weight:600;color:' + (h.difference === 0 ? 'var(--success-text)' : (h.difference < 0 ? 'var(--danger-text)' : 'var(--warning-text)')) + '">' + (h.difference > 0 ? '+' : '') + Utils.currency(h.difference) + '</td>' +
              '</tr>'
            );
          }).join('')
          : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:1.5rem">Sin cierres anteriores.</td></tr>';

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Control de Caja</h1><p>Apertura, ingresos, egresos, saldo disponible e historial de cierres.</p></div>' +
          '<div class="view-header-actions">' +
          (sum.isOpen
            ? '<button type="button" class="btn btn-secondary" id="cash-mov">' + icon('plus', 15) + 'Movimiento manual</button>' +
              '<button type="button" class="btn btn-danger" id="cash-close">' + icon('lock', 15) + 'Cerrar caja</button>'
            : '<button type="button" class="btn btn-success" id="cash-open">' + icon('unlock', 15) + 'Abrir caja</button>') +
          '</div></div>' +

          '<section class="kpi-grid kpi-grid-4">' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Base de apertura</span><span class="kpi-icon">' + icon('wallet', 17) + '</span></div><div class="kpi-value">' + Utils.currency(sum.openingAmount) + '</div><div class="kpi-footer"><span>' + (sum.isOpen ? 'Estado: Abierta' : 'Estado: Cerrada') + '</span>' + UI.badge(sum.isOpen ? 'Abierta' : 'Cerrada') + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Ingresos del turno</span><span class="kpi-icon success">' + icon('arrowDownLeft', 17) + '</span></div><div class="kpi-value">' + Utils.currency(sum.totalIn) + '</div><div class="kpi-footer"><span>Ventas y servicios: ' + Utils.currency(sum.salesTotal) + '</span></div></div>' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Egresos del turno</span><span class="kpi-icon danger">' + icon('arrowUpRight', 17) + '</span></div><div class="kpi-value">' + Utils.currency(sum.totalOut) + '</div><div class="kpi-footer"><span>Gastos registrados: ' + Utils.currency(sum.expensesTotal) + '</span></div></div>' +
          '<div class="kpi-card" style="border-color:var(--border-strong)"><div class="kpi-top"><span class="kpi-label">Saldo disponible</span><span class="kpi-icon accent">' + icon('dollar', 17) + '</span></div><div class="kpi-value">' + Utils.currency(sum.balance) + '</div><div class="kpi-footer"><span>Base + ingresos − egresos</span></div></div>' +
          '</section>' +

          '<div class="card" style="margin-bottom:1.25rem">' +
          '<div class="card-header"><div><div class="card-title">Movimientos de la sesión actual</div><div class="card-subtitle">' + (sum.isOpen ? 'Abierta el ' + Utils.formatDateTime(sum.openedAt) + ' por ' + Utils.escapeHtml(sum.openedBy) : 'Abre caja para registrar ingresos y egresos del día.') + '</div></div></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Fecha / Hora</th><th>Concepto</th><th>Tipo</th><th>Método</th><th class="text-right">Monto</th></tr></thead><tbody>' + movRows + '</tbody></table></div>' +
          '</div>' +

          '<div class="card">' +
          '<div class="card-header"><div><div class="card-title">Historial de cierres de caja</div><div class="card-subtitle">Arqueos y diferencias de turnos anteriores</div></div></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Fecha cierre</th><th class="text-right">Base</th><th class="text-right">Ingresos</th><th class="text-right">Egresos</th><th class="text-right">Contado</th><th class="text-right">Diferencia</th></tr></thead><tbody>' + histRows + '</tbody></table></div>' +
          '</div>';

        const openBtn = container.querySelector('#cash-open');
        const movBtn = container.querySelector('#cash-mov');
        const closeBtn = container.querySelector('#cash-close');
        if (openBtn) openBtn.addEventListener('click', function () { openCashModal(paint); });
        if (movBtn) movBtn.addEventListener('click', function () { openMovementModal(paint); });
        if (closeBtn) closeBtn.addEventListener('click', function () { openCloseCashModal(sum, paint); });
      };

      paint();
    }
  };

  global.Moto.app.registerView('cash', CashView);
})(window);
