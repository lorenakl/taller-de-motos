/* ============================================================================
   MotoTorque — Expenses Module (CRUD, Categories, Filters & Totals)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  const CATEGORIES = ['Arriendo', 'Servicios públicos', 'Nómina y comisiones', 'Herramientas e insumos', 'Aseo y cafetería', 'Publicidad', 'Transporte y fletes', 'Otros'];
  let catFilter = 'ALL';
  let search = '';

  function openExpenseModal(exp, onSaved) {
    const isEdit = !!exp;
    const e = exp || { category: CATEGORIES[0], date: Utils.todayISO(), description: '', amount: '', paymentMethod: 'Efectivo' };
    UI.openModal({
      title: isEdit ? 'Editar gasto' : 'Registrar gasto operativo',
      subtitle: 'El egreso se reflejará en reportes y en la caja activa si es un nuevo gasto.',
      size: 'sm',
      bodyHtml:
        '<form id="exp-form" novalidate>' +
        '<div class="form-group" style="margin-bottom:0.85rem"><label class="form-label">Categoría <span class="req">*</span></label><select name="category" class="form-control">' +
        CATEGORIES.map(function (c) { return '<option value="' + c + '"' + (e.category === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="form-group" style="margin-bottom:0.85rem"><label class="form-label">Fecha <span class="req">*</span></label><input type="date" name="date" class="form-control" value="' + e.date + '" /></div>' +
        '<div class="form-group" style="margin-bottom:0.85rem"><label class="form-label">Descripción <span class="req">*</span></label><textarea name="description" class="form-control" placeholder="Detalle del gasto...">' + Utils.escapeHtml(e.description) + '</textarea></div>' +
        '<div class="form-grid">' +
        '<div class="form-group"><label class="form-label">Valor (COP) <span class="req">*</span></label><input type="number" name="amount" min="1" step="500" class="form-control tabular" value="' + Utils.escapeHtml(e.amount) + '" placeholder="0" /></div>' +
        '<div class="form-group"><label class="form-label">Método</label><select name="paymentMethod" class="form-control">' +
        ['Efectivo', 'Transferencia', 'Nequi', 'Daviplata', 'Tarjeta'].map(function (m) {
          return '<option value="' + m + '"' + (e.paymentMethod === m ? ' selected' : '') + '>' + m + '</option>';
        }).join('') + '</select></div>' +
        '</div></form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="exp-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-primary" id="exp-save">' + icon('check', 15) + (isEdit ? 'Guardar' : 'Registrar gasto') + '</button>',
      onOpen: function (dlg, close) {
        dlg.querySelector('#exp-cancel').addEventListener('click', close);
        dlg.querySelector('#exp-save').addEventListener('click', function () {
          const f = dlg.querySelector('#exp-form');
          Utils.clearFormErrors(f);
          const category = f.category.value;
          const date = f.date.value;
          const description = f.description.value.trim();
          const amount = Number(f.amount.value);
          const paymentMethod = f.paymentMethod.value;
          let ok = true;
          if (!date) { Utils.showFieldError(f, 'date', 'Selecciona fecha.'); ok = false; }
          if (!description) { Utils.showFieldError(f, 'description', 'Describe el gasto.'); ok = false; }
          if (isNaN(amount) || amount <= 0) { Utils.showFieldError(f, 'amount', 'Valor mayor a 0.'); ok = false; }
          if (!ok) return;

          if (isEdit) {
            Object.assign(exp, { category, date, description, amount, paymentMethod });
            UI.toast('Gasto actualizado.', 'success');
          } else {
            Store.get().expenses.unshift({ id: Utils.uid('exp'), category, date, description, amount, paymentMethod });
            Store.addCashMovement('out', 'Gasto: ' + description, amount, paymentMethod);
            Store.logActivity('expense', 'Gasto registrado (' + category + '): ' + Utils.currency(amount));
            UI.toast('Gasto registrado correctamente.', 'success');
          }
          Store.save();
          close();
          if (onSaved) onSaved();
        });
      }
    });
  }

  const ExpensesView = {
    render(container) {
      const paint = function () {
        const all = Store.get().expenses;
        const q = Utils.normalize(search);
        const filtered = all.filter(function (e) {
          if (catFilter !== 'ALL' && e.category !== catFilter) return false;
          if (q && !Utils.normalize(e.description + ' ' + e.category).includes(q)) return false;
          return true;
        });

        const monthTotal = all.filter(function (e) { return Utils.monthKey(e.date) === Utils.currentMonthKey(); }).reduce(function (a, b) { return a + Number(b.amount); }, 0);
        const filteredTotal = filtered.reduce(function (a, b) { return a + Number(b.amount); }, 0);

        const tbody = filtered.length
          ? filtered.map(function (e) {
            return (
              '<tr>' +
              '<td>' + Utils.formatDate(e.date) + '</td>' +
              '<td><span class="badge badge-neutral">' + Utils.escapeHtml(e.category) + '</span></td>' +
              '<td>' + Utils.escapeHtml(e.description) + '</td>' +
              '<td>' + Utils.escapeHtml(e.paymentMethod || 'Efectivo') + '</td>' +
              '<td class="text-right tabular" style="font-weight:700;color:var(--danger-text)">-' + Utils.currency(e.amount) + '</td>' +
              '<td class="text-right"><div class="cell-actions">' +
              '<button type="button" class="icon-btn" data-edit="' + e.id + '" title="Editar">' + icon('edit', 15) + '</button>' +
              '<button type="button" class="icon-btn danger" data-del="' + e.id + '" title="Eliminar">' + icon('trash', 15) + '</button>' +
              '</div></td>' +
              '</tr>'
            );
          }).join('')
          : '<tr><td colspan="6">' + UI.emptyState('trendingDown', 'Sin gastos encontrados', 'Registra los gastos operativos del taller para llevar el control financiero.') + '</td></tr>';

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Gastos Operativos</h1><p>Registra, categoriza y controla los egresos diarios del negocio.</p></div>' +
          '<div class="view-header-actions"><button type="button" class="btn btn-primary" id="exp-new">' + icon('plus', 15) + 'Registrar gasto</button></div>' +
          '</div>' +

          '<section class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Gastos del mes actual</span><span class="kpi-icon danger">' + icon('trendingDown', 17) + '</span></div><div class="kpi-value">' + Utils.currency(monthTotal) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Total según filtros</span><span class="kpi-icon">' + icon('dollar', 17) + '</span></div><div class="kpi-value">' + Utils.currency(filteredTotal) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Registros totales</span><span class="kpi-icon">' + icon('receipt', 17) + '</span></div><div class="kpi-value">' + filtered.length + '</div></div>' +
          '</section>' +

          '<div class="card">' +
          '<div class="toolbar"><div class="toolbar-group">' +
          '<div class="search-box"><span class="search-box-icon">' + icon('search', 15) + '</span>' +
          '<input type="text" id="exp-search" placeholder="Buscar por descripción o categoría..." value="' + Utils.escapeHtml(search) + '" /></div>' +
          '<select id="exp-cat" class="select-inline"><option value="ALL">Todas las categorías</option>' +
          CATEGORIES.map(function (c) { return '<option value="' + c + '"' + (catFilter === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
          '</select>' +
          '</div></div>' +
          '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th>Método</th><th class="text-right">Valor</th><th class="text-right">Acciones</th></tr></thead>' +
          '<tbody>' + tbody + '</tbody>' +
          '</table></div></div>';

        const searchEl = container.querySelector('#exp-search');
        searchEl.addEventListener('input', Utils.debounce(function () {
          search = searchEl.value; paint();
          const f = container.querySelector('#exp-search');
          if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
        }, 180));
        container.querySelector('#exp-cat').addEventListener('change', function (e) { catFilter = e.target.value; paint(); });
        container.querySelector('#exp-new').addEventListener('click', function () { openExpenseModal(null, paint); });
        container.querySelectorAll('[data-edit]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const ex = Store.get().expenses.find(function (x) { return x.id === btn.getAttribute('data-edit'); });
            if (ex) openExpenseModal(ex, paint);
          });
        });
        container.querySelectorAll('[data-del]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const ex = Store.get().expenses.find(function (x) { return x.id === btn.getAttribute('data-del'); });
            if (!ex) return;
            UI.confirm({
              title: 'Eliminar gasto',
              message: '¿Seguro que deseas eliminar "' + ex.description + '" por ' + Utils.currency(ex.amount) + '?',
              confirmText: 'Eliminar',
              onConfirm: function () {
                Store.get().expenses = Store.get().expenses.filter(function (x) { return x.id !== ex.id; });
                Store.save();
                UI.toast('Gasto eliminado.', 'info');
                paint();
              }
            });
          });
        });
      };

      paint();
    }
  };

  global.Moto.app.registerView('expenses', ExpensesView);
})(window);
