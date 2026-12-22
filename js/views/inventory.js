/* ============================================================================
   MotoTorque — Inventory Module (CRUD, Search, Filters, Stock Alerts & Adjust)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  const state = {
    search: '',
    category: 'ALL',
    stockFilter: 'ALL',
    page: 1,
    pageSize: 8
  };

  function getFiltered() {
    const q = Utils.normalize(state.search);
    return Store.get().products.filter(function (p) {
      if (state.category !== 'ALL' && p.category !== state.category) return false;
      const st = Store.getStockStatus(p);
      if (state.stockFilter === 'ALERT' && st === 'Disponible') return false;
      if (state.stockFilter !== 'ALL' && state.stockFilter !== 'ALERT' && st !== state.stockFilter) return false;
      if (q) {
        const hay = Utils.normalize(p.code + ' ' + p.name + ' ' + p.brand + ' ' + p.category);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function openProductModal(product, onSaved) {
    const isEdit = !!product;
    const p = product || {
      code: '', name: '', category: Store.getCategories()[0], brand: '',
      description: '', cost: '', price: '', stock: 0,
      minStock: Store.get().settings.defaultMinStock || 4
    };
    const catOpts = Store.getCategories().map(function (c) {
      return '<option value="' + Utils.escapeHtml(c) + '"' + (p.category === c ? ' selected' : '') + '>' + Utils.escapeHtml(c) + '</option>';
    }).join('');

    UI.openModal({
      title: isEdit ? 'Editar producto' : 'Registrar nuevo producto',
      subtitle: isEdit ? 'Actualiza información, precios y niveles de stock.' : 'Completa los campos para agregar el artículo al inventario.',
      size: 'lg',
      bodyHtml:
        '<form id="product-form" novalidate>' +
        '<div class="form-grid">' +
        '<div class="form-group">' +
        '<label class="form-label">Código <span class="req">*</span></label>' +
        '<input type="text" name="code" class="form-control mono" value="' + Utils.escapeHtml(p.code) + '" placeholder="Ej: ACE-004" />' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">Marca <span class="req">*</span></label>' +
        '<input type="text" name="brand" class="form-control" value="' + Utils.escapeHtml(p.brand) + '" placeholder="Ej: Motul, NGK, Pirelli" />' +
        '</div>' +
        '<div class="form-group span-2">' +
        '<label class="form-label">Nombre del producto <span class="req">*</span></label>' +
        '<input type="text" name="name" class="form-control" value="' + Utils.escapeHtml(p.name) + '" placeholder="Ej: Aceite Motul 7100 10W-40 Sintético 1L" />' +
        '</div>' +
        '<div class="form-group span-2">' +
        '<label class="form-label">Categoría <span class="req">*</span></label>' +
        '<select name="category" class="form-control">' + catOpts + '</select>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">Precio de compra (COP) <span class="req">*</span></label>' +
        '<input type="number" name="cost" min="0" step="100" class="form-control tabular" value="' + Utils.escapeHtml(p.cost) + '" placeholder="0" />' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">Precio de venta (COP) <span class="req">*</span></label>' +
        '<input type="number" name="price" min="0" step="100" class="form-control tabular" value="' + Utils.escapeHtml(p.price) + '" placeholder="0" />' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">Cantidad disponible <span class="req">*</span></label>' +
        '<input type="number" name="stock" min="0" step="1" class="form-control tabular" value="' + Utils.escapeHtml(p.stock) + '" />' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">Stock mínimo <span class="req">*</span></label>' +
        '<input type="number" name="minStock" min="0" step="1" class="form-control tabular" value="' + Utils.escapeHtml(p.minStock) + '" />' +
        '</div>' +
        '<div class="form-group span-2">' +
        '<label class="form-label">Descripción</label>' +
        '<textarea name="description" class="form-control" placeholder="Compatibilidad, especificaciones o notas del repuesto...">' + Utils.escapeHtml(p.description || '') + '</textarea>' +
        '</div>' +
        '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="prod-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-primary" id="prod-save">' + icon('check', 15) + (isEdit ? 'Guardar cambios' : 'Registrar producto') + '</button>',
      onOpen: function (dlg, close) {
        dlg.querySelector('#prod-cancel').addEventListener('click', close);
        dlg.querySelector('#prod-save').addEventListener('click', function () {
          const form = dlg.querySelector('#product-form');
          Utils.clearFormErrors(form);

          const code = form.code.value.trim().toUpperCase();
          const name = form.name.value.trim();
          const brand = form.brand.value.trim();
          const category = form.category.value;
          const cost = Number(form.cost.value);
          const price = Number(form.price.value);
          const stock = Number(form.stock.value);
          const minStock = Number(form.minStock.value);
          const description = form.description.value.trim();

          let ok = true;
          if (!code) { Utils.showFieldError(form, 'code', 'El código es obligatorio.'); ok = false; }
          const dup = Store.get().products.find(function (x) { return x.code.toUpperCase() === code && (!isEdit || x.id !== product.id); });
          if (dup) { Utils.showFieldError(form, 'code', 'Ya existe un producto con este código.'); ok = false; }
          if (!name) { Utils.showFieldError(form, 'name', 'Ingresa el nombre del producto.'); ok = false; }
          if (!brand) { Utils.showFieldError(form, 'brand', 'Indica la marca.'); ok = false; }
          if (isNaN(cost) || cost < 0 || form.cost.value === '') { Utils.showFieldError(form, 'cost', 'Costo inválido.'); ok = false; }
          if (isNaN(price) || price <= 0) { Utils.showFieldError(form, 'price', 'El precio de venta debe ser mayor a 0.'); ok = false; }
          if (isNaN(stock) || stock < 0) { Utils.showFieldError(form, 'stock', 'Cantidad inválida.'); ok = false; }
          if (isNaN(minStock) || minStock < 0) { Utils.showFieldError(form, 'minStock', 'Stock mínimo inválido.'); ok = false; }
          if (!ok) return;

          const s = Store.get();
          if (isEdit) {
            Object.assign(product, { code, name, brand, category, cost, price, stock, minStock, description });
            Store.logActivity('inventory', 'Producto actualizado: ' + code + ' — ' + name);
            UI.toast('Producto actualizado correctamente.', 'success');
          } else {
            s.products.unshift({ id: Utils.uid('p'), code, name, brand, category, cost, price, stock, minStock, description });
            Store.logActivity('inventory', 'Nuevo producto registrado: ' + code + ' — ' + name);
            UI.toast('Producto agregado al inventario.', 'success');
          }
          Store.save();
          close();
          if (onSaved) onSaved();
        });
      }
    });
  }

  function openAdjustModal(product, onSaved) {
    UI.openModal({
      title: 'Ajustar existencias',
      subtitle: product.code + ' · ' + product.name,
      size: 'sm',
      bodyHtml:
        '<form id="adj-form" novalidate>' +
        '<div class="alert alert-info" style="margin-bottom:1rem">' + icon('package', 16) + '<div>Stock actual: <strong>' + product.stock + ' unidades</strong></div></div>' +
        '<div class="form-group" style="margin-bottom:0.85rem">' +
        '<label class="form-label">Tipo de ajuste</label>' +
        '<select name="type" class="form-control">' +
        '<option value="add">Sumar unidades (Entrada)</option>' +
        '<option value="sub">Restar unidades (Salida)</option>' +
        '<option value="set">Establecer cantidad exacta</option>' +
        '</select>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">Cantidad <span class="req">*</span></label>' +
        '<input type="number" name="qty" min="0" value="1" class="form-control tabular" />' +
        '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" id="adj-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-primary" id="adj-save">Aplicar ajuste</button>',
      onOpen: function (dlg, close) {
        dlg.querySelector('#adj-cancel').addEventListener('click', close);
        dlg.querySelector('#adj-save').addEventListener('click', function () {
          const form = dlg.querySelector('#adj-form');
          const qty = Number(form.qty.value);
          if (isNaN(qty) || qty < 0) {
            UI.toast('Ingresa una cantidad válida.', 'error');
            return;
          }
          const t = form.type.value;
          const prev = product.stock;
          if (t === 'add') product.stock += qty;
          else if (t === 'sub') product.stock = Math.max(0, product.stock - qty);
          else product.stock = qty;

          Store.logActivity('inventory', 'Ajuste de stock en ' + product.code + ': ' + prev + ' → ' + product.stock + ' uds.');
          Store.save();
          UI.toast('Existencias actualizadas a ' + product.stock + ' uds.', 'success');
          close();
          if (onSaved) onSaved();
        });
      }
    });
  }

  const InventoryView = {
    render(container, params) {
      if (params && params.search !== undefined) {
        state.search = params.search;
        state.page = 1;
      }
      if (params && params.filter !== undefined) {
        state.stockFilter = params.filter;
        state.page = 1;
      }

      const paint = function () {
        const all = Store.get().products;
        const lowCount = all.filter(function (p) { return Store.getStockStatus(p) === 'Stock bajo'; }).length;
        const outCount = all.filter(function (p) { return Store.getStockStatus(p) === 'Agotado'; }).length;
        const invValue = all.reduce(function (acc, p) { return acc + (Number(p.stock) * Number(p.cost)); }, 0);

        const filtered = getFiltered();
        const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
        if (state.page > totalPages) state.page = totalPages;
        const start = (state.page - 1) * state.pageSize;
        const rows = filtered.slice(start, start + state.pageSize);

        const catOptions = '<option value="ALL">Todas las categorías</option>' +
          Store.getCategories().map(function (c) {
            return '<option value="' + Utils.escapeHtml(c) + '"' + (state.category === c ? ' selected' : '') + '>' + Utils.escapeHtml(c) + '</option>';
          }).join('');

        const tbody = rows.length
          ? rows.map(function (p) {
            const st = Store.getStockStatus(p);
            const margin = p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0;
            return (
              '<tr>' +
              '<td><span class="mono" style="font-size:0.78125rem;font-weight:600;color:var(--text-secondary)">' + Utils.escapeHtml(p.code) + '</span></td>' +
              '<td><div class="cell-primary">' + Utils.escapeHtml(p.name) + '</div><div class="cell-sub">' + Utils.escapeHtml(p.brand) + ' · ' + Utils.escapeHtml(p.category) + '</div></td>' +
              '<td class="text-right tabular">' + Utils.currency(p.cost) + '</td>' +
              '<td class="text-right tabular"><div style="font-weight:700">' + Utils.currency(p.price) + '</div><div class="cell-sub">Margen ' + margin + '%</div></td>' +
              '<td class="text-center tabular"><strong style="font-size:0.9rem">' + p.stock + '</strong><div class="cell-sub">Mín. ' + p.minStock + '</div></td>' +
              '<td>' + UI.badge(st) + '</td>' +
              '<td class="text-right">' +
              '<div class="cell-actions">' +
              '<button type="button" class="icon-btn info" data-adj="' + p.id + '" title="Ajustar stock">' + icon('adjust', 15) + '</button>' +
              '<button type="button" class="icon-btn" data-edit="' + p.id + '" title="Editar">' + icon('edit', 15) + '</button>' +
              '<button type="button" class="icon-btn danger" data-del="' + p.id + '" title="Eliminar">' + icon('trash', 15) + '</button>' +
              '</div></td>' +
              '</tr>'
            );
          }).join('')
          : '<tr><td colspan="7">' + UI.emptyState('package', 'Sin productos encontrados', 'Prueba cambiando los filtros o registra un nuevo producto.') + '</td></tr>';

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Inventario de Repuestos y Accesorios</h1><p>Administra existencias, costos, precios de venta y alertas de reposición.</p></div>' +
          '<div class="view-header-actions">' +
          '<button type="button" class="btn btn-secondary" id="inv-export">' + icon('download', 15) + 'Exportar CSV</button>' +
          '<button type="button" class="btn btn-primary" id="inv-new">' + icon('plus', 15) + 'Nuevo producto</button>' +
          '</div></div>' +

          '<section class="kpi-grid kpi-grid-4">' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Total referencias</span><span class="kpi-icon">' + icon('layers', 17) + '</span></div><div class="kpi-value">' + all.length + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Valor en inventario (costo)</span><span class="kpi-icon success">' + icon('dollar', 17) + '</span></div><div class="kpi-value">' + Utils.currency(invValue) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Stock bajo</span><span class="kpi-icon warning">' + icon('alert', 17) + '</span></div><div class="kpi-value">' + lowCount + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Agotados</span><span class="kpi-icon danger">' + icon('xCircle', 17) + '</span></div><div class="kpi-value">' + outCount + '</div></div>' +
          '</section>' +

          '<div class="card">' +
          '<div class="toolbar">' +
          '<div class="toolbar-group">' +
          '<div class="search-box">' +
          '<span class="search-box-icon">' + icon('search', 15) + '</span>' +
          '<input type="text" id="inv-search" placeholder="Buscar por nombre, código o marca..." value="' + Utils.escapeHtml(state.search) + '" />' +
          '</div>' +
          '<select id="inv-cat" class="select-inline">' + catOptions + '</select>' +
          '<select id="inv-stock" class="select-inline">' +
          '<option value="ALL"' + (state.stockFilter === 'ALL' ? ' selected' : '') + '>Todos los estados</option>' +
          '<option value="Disponible"' + (state.stockFilter === 'Disponible' ? ' selected' : '') + '>Disponible</option>' +
          '<option value="Stock bajo"' + (state.stockFilter === 'Stock bajo' ? ' selected' : '') + '>Stock bajo</option>' +
          '<option value="Agotado"' + (state.stockFilter === 'Agotado' ? ' selected' : '') + '>Agotado</option>' +
          '<option value="ALERT"' + (state.stockFilter === 'ALERT' ? ' selected' : '') + '>Solo alertas (bajo/agotado)</option>' +
          '</select>' +
          '</div>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="inv-reset-filters">Limpiar filtros</button>' +
          '</div>' +

          '<div class="table-wrap">' +
          '<table class="data-table">' +
          '<thead><tr><th>Código</th><th>Producto</th><th class="text-right">Costo</th><th class="text-right">P. Venta</th><th class="text-center">Stock</th><th>Estado</th><th class="text-right">Acciones</th></tr></thead>' +
          '<tbody>' + tbody + '</tbody>' +
          '</table></div>' +
          '<div id="inv-pagination"></div>' +
          '</div>';

        UI.renderPagination(container.querySelector('#inv-pagination'), {
          total: filtered.length, page: state.page, pageSize: state.pageSize
        }, function (newPage) {
          state.page = newPage;
          paint();
        });

        const searchEl = container.querySelector('#inv-search');
        searchEl.addEventListener('input', Utils.debounce(function () {
          state.search = searchEl.value;
          state.page = 1;
          paint();
          const f = container.querySelector('#inv-search');
          if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
        }, 180));

        container.querySelector('#inv-cat').addEventListener('change', function (e) {
          state.category = e.target.value; state.page = 1; paint();
        });
        container.querySelector('#inv-stock').addEventListener('change', function (e) {
          state.stockFilter = e.target.value; state.page = 1; paint();
        });
        container.querySelector('#inv-reset-filters').addEventListener('click', function () {
          state.search = ''; state.category = 'ALL'; state.stockFilter = 'ALL'; state.page = 1; paint();
        });
        container.querySelector('#inv-new').addEventListener('click', function () {
          openProductModal(null, paint);
        });
        container.querySelector('#inv-export').addEventListener('click', function () {
          const rowsCsv = filtered.map(function (p) {
            return [p.code, p.name, p.category, p.brand, p.cost, p.price, p.stock, p.minStock, Store.getStockStatus(p)];
          });
          Utils.exportCSV('inventario_mototorque.csv', ['Código', 'Nombre', 'Categoría', 'Marca', 'Costo', 'Precio Venta', 'Stock', 'Stock Mínimo', 'Estado'], rowsCsv);
          UI.toast('Archivo CSV descargado.', 'success');
        });

        container.querySelectorAll('[data-edit]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const p = Store.getProduct(btn.getAttribute('data-edit'));
            if (p) openProductModal(p, paint);
          });
        });
        container.querySelectorAll('[data-adj]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const p = Store.getProduct(btn.getAttribute('data-adj'));
            if (p) openAdjustModal(p, paint);
          });
        });
        container.querySelectorAll('[data-del]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const p = Store.getProduct(btn.getAttribute('data-del'));
            if (!p) return;
            UI.confirm({
              title: 'Eliminar producto',
              message: '¿Seguro que deseas eliminar "' + p.name + '" (' + p.code + ') del inventario?',
              confirmText: 'Sí, eliminar',
              onConfirm: function () {
                const s = Store.get();
                s.products = s.products.filter(function (x) { return x.id !== p.id; });
                Store.logActivity('inventory', 'Producto eliminado: ' + p.code + ' — ' + p.name);
                Store.save();
                UI.toast('Producto eliminado del catálogo.', 'info');
                paint();
              }
            });
          });
        });
      };

      paint();
    }
  };

  global.Moto.app.registerView('inventory', InventoryView);
})(window);
