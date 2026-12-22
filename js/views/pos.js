/* ============================================================================
   MotoTorque — Point of Sale (POS) Module
   Catalog, Cart, Discounts, Payment Methods, Stock Deduction & Printable Receipt
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  const posState = {
    search: '',
    category: 'ALL',
    cart: [], // { productId, name, price, qty, maxStock }
    clientId: '',
    discountType: 'fixed', // 'fixed' | 'percent'
    discountValue: 0,
    paymentMethod: 'Efectivo'
  };

  function calcTotals() {
    const subtotal = posState.cart.reduce(function (a, it) { return a + (it.price * it.qty); }, 0);
    const rawDisc = Number(posState.discountValue) || 0;
    let discount = posState.discountType === 'percent'
      ? Math.round(subtotal * Math.min(100, Math.max(0, rawDisc)) / 100)
      : Math.max(0, rawDisc);
    if (discount > subtotal) discount = subtotal;
    return { subtotal: subtotal, discount: discount, total: subtotal - discount };
  }

  function addToCart(product) {
    if (!product || product.stock <= 0) {
      UI.toast('Este producto no tiene existencias disponibles.', 'warning');
      return;
    }
    const existing = posState.cart.find(function (c) { return c.productId === product.id; });
    if (existing) {
      if (existing.qty >= product.stock) {
        UI.toast('Solo hay ' + product.stock + ' unidad(es) disponible(s).', 'warning');
        return;
      }
      existing.qty += 1;
    } else {
      posState.cart.push({
        productId: product.id,
        name: product.name,
        price: Number(product.price) || 0,
        qty: 1,
        maxStock: Number(product.stock) || 0
      });
    }
  }

  const PosView = {
    render(container) {
      const paint = function () {
        const s = Store.get();
        const q = Utils.normalize(posState.search);
        const cats = ['ALL'].concat(Store.getCategories());

        const filteredProds = s.products.filter(function (p) {
          if (posState.category !== 'ALL' && p.category !== posState.category) return false;
          if (q && !Utils.normalize(p.name + ' ' + p.code + ' ' + p.brand).includes(q)) return false;
          return true;
        });

        const totals = calcTotals();

        const catPillsHtml = cats.map(function (c) {
          const label = c === 'ALL' ? 'Todos' : c;
          return '<button type="button" class="pos-cat-pill' + (posState.category === c ? ' active' : '') + '" data-cat="' + Utils.escapeHtml(c) + '">' + Utils.escapeHtml(label) + '</button>';
        }).join('');

        const prodsHtml = filteredProds.length
          ? filteredProds.map(function (p) {
            const st = Store.getStockStatus(p);
            const inCart = posState.cart.find(function (c) { return c.productId === p.id; });
            return (
              '<button type="button" class="pos-product-card" data-add="' + p.id + '"' + (p.stock <= 0 ? ' disabled' : '') + '>' +
              '<div>' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.35rem">' +
              '<span class="pos-product-code">' + Utils.escapeHtml(p.code) + '</span>' +
              (inCart ? '<span class="badge badge-accent">' + inCart.qty + ' en carrito</span>' : UI.badge(st)) +
              '</div>' +
              '<div class="pos-product-name">' + Utils.escapeHtml(p.name) + '</div>' +
              '<div class="pos-product-brand">' + Utils.escapeHtml(p.brand) + '</div>' +
              '</div>' +
              '<div class="pos-product-bottom">' +
              '<span class="pos-product-price">' + Utils.currency(p.price) + '</span>' +
              '<span style="font-size:0.75rem;color:var(--text-muted)">Disp: ' + p.stock + '</span>' +
              '</div></button>'
            );
          }).join('')
          : '<div style="grid-column:1/-1">' + UI.emptyState('search', 'Sin resultados', 'No hay repuestos que coincidan con tu búsqueda.') + '</div>';

        const cartItemsHtml = posState.cart.length
          ? posState.cart.map(function (item) {
            return (
              '<div class="pos-cart-item">' +
              '<div class="pos-cart-item-info">' +
              '<div class="pos-cart-item-name">' + Utils.escapeHtml(item.name) + '</div>' +
              '<div class="pos-cart-item-price">' + Utils.currency(item.price) + ' c/u</div>' +
              '<div class="qty-stepper">' +
              '<button type="button" data-dec="' + item.productId + '" aria-label="Restar">−</button>' +
              '<span>' + item.qty + '</span>' +
              '<button type="button" data-inc="' + item.productId + '" aria-label="Sumar">+</button>' +
              '</div>' +
              '</div>' +
              '<div style="text-align:right;flex-shrink:0">' +
              '<div class="tabular" style="font-weight:700;font-size:0.84375rem">' + Utils.currency(item.price * item.qty) + '</div>' +
              '<button type="button" class="icon-btn danger" style="margin-top:0.35rem" data-rm="' + item.productId + '" title="Quitar">' + icon('trash', 14) + '</button>' +
              '</div></div>'
            );
          }).join('')
          : '<div style="text-align:center;padding:2.2rem 1rem;color:var(--text-muted);font-size:0.8125rem">' +
          '<div style="margin-bottom:0.5rem;opacity:0.6">' + icon('pos', 28) + '</div>' +
          'Agrega productos del catálogo para iniciar la venta.' +
          '</div>';

        const clientOptions = '<option value="">Cliente mostrador (Consumidor final)</option>' +
          s.clients.map(function (c) {
            return '<option value="' + c.id + '"' + (posState.clientId === c.id ? ' selected' : '') + '>' + Utils.escapeHtml(c.name) + ' — ' + Utils.escapeHtml(c.document) + '</option>';
          }).join('');

        const methods = ['Efectivo', 'Nequi', 'Daviplata', 'Transferencia', 'Tarjeta'];
        const methodOptions = methods.map(function (m) {
          return '<option value="' + m + '"' + (posState.paymentMethod === m ? ' selected' : '') + '>' + m + '</option>';
        }).join('');

        const cashOpen = Store.getCashSummary().isOpen;

        container.innerHTML =
          '<div class="view-header">' +
          '<div class="view-header-title"><h1>Punto de Venta (POS)</h1><p>Registra ventas de repuestos y accesorios con generación instantánea de comprobante.</p></div>' +
          '<div class="view-header-actions">' +
          (!cashOpen ? '<button type="button" class="btn btn-secondary" id="pos-open-cash">' + icon('unlock', 15) + 'Abrir caja</button>' : '') +
          '<button type="button" class="btn btn-ghost" id="pos-clear-cart"' + (!posState.cart.length ? ' disabled' : '') + '>' + icon('trash', 15) + 'Vaciar carrito</button>' +
          '</div></div>' +

          (!cashOpen ? '<div class="alert alert-warning">' + icon('alert', 16) + '<div><strong>La caja se encuentra cerrada.</strong> Las ventas registradas se guardarán, pero te recomendamos abrir caja para llevar el arqueo diario.</div></div>' : '') +

          '<div class="pos-layout">' +
          '<div class="card pos-catalog-card">' +
          '<div class="toolbar">' +
          '<div class="search-box" style="max-width:none">' +
          '<span class="search-box-icon">' + icon('search', 15) + '</span>' +
          '<input type="text" id="pos-search" placeholder="Buscar producto por nombre, código o marca..." value="' + Utils.escapeHtml(posState.search) + '" />' +
          '</div></div>' +
          '<div class="pos-categories">' + catPillsHtml + '</div>' +
          '<div class="pos-products-grid">' + prodsHtml + '</div>' +
          '</div>' +

          '<div class="card pos-cart-card">' +
          '<div class="card-header" style="padding:0.9rem 1.15rem">' +
          '<div class="card-title">Carrito de venta</div>' +
          '<span class="badge badge-neutral">' + posState.cart.reduce(function (a, b) { return a + b.qty; }, 0) + ' ítem(s)</span>' +
          '</div>' +

          '<div style="padding:0.85rem 1.15rem 0.25rem;border-bottom:1px solid var(--border-subtle)">' +
          '<label class="form-label" style="display:block;margin-bottom:0.35rem">Cliente</label>' +
          '<select id="pos-client" class="form-control form-control-sm" style="margin-bottom:0.65rem">' + clientOptions + '</select>' +
          '</div>' +

          '<div class="pos-cart-items">' + cartItemsHtml + '</div>' +

          '<div class="pos-cart-summary">' +
          '<div class="form-grid" style="gap:0.55rem;margin-bottom:0.75rem">' +
          '<div class="form-group">' +
          '<label class="form-label">Descuento</label>' +
          '<div style="display:flex;gap:0.3rem">' +
          '<input type="number" id="pos-disc-val" min="0" class="form-control form-control-sm tabular" value="' + (posState.discountValue || '') + '" placeholder="0" />' +
          '<select id="pos-disc-type" class="select-inline" style="height:34px;padding:0 0.4rem">' +
          '<option value="fixed"' + (posState.discountType === 'fixed' ? ' selected' : '') + '>$</option>' +
          '<option value="percent"' + (posState.discountType === 'percent' ? ' selected' : '') + '>%</option>' +
          '</select>' +
          '</div>' +
          '</div>' +
          '<div class="form-group">' +
          '<label class="form-label">Método de pago</label>' +
          '<select id="pos-method" class="form-control form-control-sm">' + methodOptions + '</select>' +
          '</div>' +
          '</div>' +

          '<div class="summary-row"><span>Subtotal</span><span class="tabular">' + Utils.currency(totals.subtotal) + '</span></div>' +
          '<div class="summary-row"><span>Descuento</span><span class="tabular" style="color:' + (totals.discount > 0 ? 'var(--danger-text)' : 'inherit') + '">-' + Utils.currency(totals.discount) + '</span></div>' +
          '<div class="summary-row total"><span>Total</span><span class="tabular">' + Utils.currency(totals.total) + '</span></div>' +

          '<button type="button" class="btn btn-primary btn-lg btn-block" id="pos-checkout"' + (!posState.cart.length ? ' disabled' : '') + '>' +
          icon('checkCircle', 17) + 'Registrar venta' +
          '</button>' +
          '</div>' +
          '</div>' +
          '</div>';

        const searchEl = container.querySelector('#pos-search');
        searchEl.addEventListener('input', Utils.debounce(function () {
          posState.search = searchEl.value;
          paint();
          const f = container.querySelector('#pos-search');
          if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
        }, 160));

        container.querySelectorAll('[data-cat]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            posState.category = btn.getAttribute('data-cat');
            paint();
          });
        });

        container.querySelectorAll('[data-add]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const p = Store.getProduct(btn.getAttribute('data-add'));
            addToCart(p);
            paint();
          });
        });

        container.querySelectorAll('[data-inc]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const id = btn.getAttribute('data-inc');
            const item = posState.cart.find(function (c) { return c.productId === id; });
            const prod = Store.getProduct(id);
            if (item && prod) {
              if (item.qty >= prod.stock) { UI.toast('Stock máximo alcanzado (' + prod.stock + ').', 'warning'); return; }
              item.qty += 1;
              paint();
            }
          });
        });

        container.querySelectorAll('[data-dec]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const id = btn.getAttribute('data-dec');
            const item = posState.cart.find(function (c) { return c.productId === id; });
            if (item) {
              item.qty -= 1;
              if (item.qty <= 0) posState.cart = posState.cart.filter(function (c) { return c.productId !== id; });
              paint();
            }
          });
        });

        container.querySelectorAll('[data-rm]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const id = btn.getAttribute('data-rm');
            posState.cart = posState.cart.filter(function (c) { return c.productId !== id; });
            paint();
          });
        });

        container.querySelector('#pos-client').addEventListener('change', function (e) { posState.clientId = e.target.value; });
        container.querySelector('#pos-method').addEventListener('change', function (e) { posState.paymentMethod = e.target.value; });
        container.querySelector('#pos-disc-type').addEventListener('change', function (e) { posState.discountType = e.target.value; paint(); });
        container.querySelector('#pos-disc-val').addEventListener('input', function (e) {
          posState.discountValue = Math.max(0, Number(e.target.value) || 0);
          const t = calcTotals();
          const rows = container.querySelectorAll('.pos-cart-summary .summary-row');
          if (rows[1]) {
            rows[1].lastChild.textContent = '-' + Utils.currency(t.discount);
            rows[1].lastChild.style.color = t.discount > 0 ? 'var(--danger-text)' : 'inherit';
          }
          if (rows[2]) rows[2].lastChild.textContent = Utils.currency(t.total);
        });

        container.querySelector('#pos-clear-cart').addEventListener('click', function () {
          posState.cart = [];
          posState.discountValue = 0;
          paint();
        });

        const openCashBtn = container.querySelector('#pos-open-cash');
        if (openCashBtn) {
          openCashBtn.addEventListener('click', function () { global.Moto.app.navigate('cash'); });
        }

        container.querySelector('#pos-checkout').addEventListener('click', function () {
          if (!posState.cart.length) return;
          const t = calcTotals();
          const storeData = Store.get();
          const number = Store.nextReceiptNumber();

          // Deduct stock
          posState.cart.forEach(function (it) {
            Store.adjustStock(it.productId, -it.qty);
          });

          const sale = {
            id: Utils.uid('sal'),
            number: number,
            type: 'POS',
            clientId: posState.clientId || null,
            date: Utils.nowISO(),
            items: posState.cart.map(function (it) {
              return { productId: it.productId, name: it.name, qty: it.qty, price: it.price };
            }),
            subtotal: t.subtotal,
            discount: t.discount,
            total: t.total,
            paymentMethod: posState.paymentMethod,
            status: 'Pagada'
          };

          storeData.sales.unshift(sale);
          Store.addCashMovement('in', 'Venta POS ' + number, t.total, posState.paymentMethod);
          Store.logActivity('sale', 'Venta registrada ' + number + ' por ' + Utils.currency(t.total) + ' (' + posState.paymentMethod + ')');
          Store.save();

          posState.cart = [];
          posState.discountValue = 0;
          posState.clientId = '';
          UI.toast('Venta ' + number + ' registrada con éxito.', 'success');
          paint();
          UI.openReceiptModal(sale);
        });
      };

      paint();
    }
  };

  global.Moto.app.registerView('pos', PosView);
})(window);
