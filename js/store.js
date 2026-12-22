/* ============================================================================
   MotoTorque — LocalStorage State Manager & Business Logic Helpers
   ============================================================================ */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'mototorque_demo_state_v1';
  const SESSION_KEY = 'mototorque_demo_user_v1';

  let state = null;
  const listeners = [];

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.products) && parsed.settings) {
          state = parsed;
          return state;
        }
      }
    } catch (e) {
      // Fallback to seed data if storage is corrupted or unavailable
    }
    state = global.Moto.buildSeedData();
    save();
    return state;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore quota errors gracefully
    }
    listeners.forEach(function (fn) {
      try { fn(state); } catch (err) { /* ignore */ }
    });
  }

  const Store = {
    init() {
      if (!state) load();
      return state;
    },

    get() {
      if (!state) load();
      return state;
    },

    subscribe(fn) {
      listeners.push(fn);
    },

    save,

    resetDemo() {
      state = global.Moto.buildSeedData();
      save();
    },

    exportJSON() {
      return JSON.stringify(state, null, 2);
    },

    importJSON(jsonText) {
      const parsed = JSON.parse(jsonText);
      if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.sales) || !parsed.settings) {
        throw new Error('El archivo no tiene el formato válido de MotoTorque.');
      }
      state = parsed;
      save();
    },

    // --- Auth Demo Session ---
    getUser() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    setUser(user) {
      try {
        if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
        else localStorage.removeItem(SESSION_KEY);
      } catch (e) { /* ignore */ }
    },

    // --- Activity Log ---
    logActivity(type, text) {
      const s = Store.get();
      s.activities.unshift({
        id: global.Moto.utils.uid('act'),
        type: type || 'info',
        text: text,
        date: global.Moto.utils.nowISO()
      });
      if (s.activities.length > 60) s.activities.length = 60;
    },

    // --- Sequential Numbering ---
    nextReceiptNumber() {
      const s = Store.get();
      const num = s.settings.nextReceiptNum || 1;
      s.settings.nextReceiptNum = num + 1;
      return (s.settings.receiptPrefix || 'CMP') + '-' + global.Moto.utils.padNum(num, 5);
    },

    nextOrderNumber() {
      const s = Store.get();
      const num = s.settings.nextOrderNum || 1;
      s.settings.nextOrderNum = num + 1;
      return 'OS-' + global.Moto.utils.padNum(num, 5);
    },

    nextPurchaseNumber() {
      const s = Store.get();
      const num = s.settings.nextPurchaseNum || 1;
      s.settings.nextPurchaseNum = num + 1;
      return 'COM-' + global.Moto.utils.padNum(num, 5);
    },

    // --- Lookup Helpers ---
    getProduct(id) {
      return Store.get().products.find(function (p) { return p.id === id; }) || null;
    },

    getClient(id) {
      return Store.get().clients.find(function (c) { return c.id === id; }) || null;
    },

    getMoto(id) {
      return Store.get().motorcycles.find(function (m) { return m.id === id; }) || null;
    },

    getSupplier(id) {
      return Store.get().suppliers.find(function (sup) { return sup.id === id; }) || null;
    },

    getCategories() {
      const cats = new Set([
        'Aceites y Lubricantes',
        'Bujías y Encendido',
        'Filtros',
        'Llantas',
        'Cadenas y Arrastre',
        'Frenos',
        'Cascos y Protección',
        'Accesorios'
      ]);
      Store.get().products.forEach(function (p) {
        if (p.category) cats.add(p.category);
      });
      return Array.from(cats);
    },

    getStockStatus(product) {
      if (Number(product.stock) <= 0) return 'Agotado';
      if (Number(product.stock) <= Number(product.minStock || 0)) return 'Stock bajo';
      return 'Disponible';
    },

    getLowStockProducts() {
      return Store.get().products.filter(function (p) {
        return Number(p.stock) <= Number(p.minStock || 0);
      });
    },

    // --- Cash Register Helpers ---
    getCashSummary() {
      const cs = Store.get().cashSession;
      if (!cs || !cs.isOpen) {
        return { isOpen: false, openingAmount: 0, totalIn: 0, totalOut: 0, balance: 0, salesTotal: 0, expensesTotal: 0, movements: [] };
      }
      let totalIn = 0;
      let totalOut = 0;
      let salesTotal = 0;
      let expensesTotal = 0;
      (cs.movements || []).forEach(function (m) {
        const amt = Number(m.amount) || 0;
        if (m.type === 'in') {
          totalIn += amt;
          if (/venta|servicio|comprobante/i.test(m.concept || '')) salesTotal += amt;
        } else {
          totalOut += amt;
          if (/gasto|egreso/i.test(m.concept || '')) expensesTotal += amt;
        }
      });
      const opening = Number(cs.openingAmount) || 0;
      return {
        isOpen: true,
        openingAmount: opening,
        totalIn: totalIn,
        totalOut: totalOut,
        salesTotal: salesTotal,
        expensesTotal: expensesTotal,
        balance: opening + totalIn - totalOut,
        movements: cs.movements || [],
        openedAt: cs.openedAt,
        openedBy: cs.openedBy
      };
    },

    addCashMovement(type, concept, amount, method) {
      const cs = Store.get().cashSession;
      if (!cs || !cs.isOpen) return false;
      cs.movements.unshift({
        id: global.Moto.utils.uid('cm'),
        type: type,
        concept: concept,
        amount: Number(amount) || 0,
        method: method || 'Efectivo',
        date: global.Moto.utils.nowISO()
      });
      return true;
    },

    // --- Adjust Stock ---
    adjustStock(productId, delta) {
      const p = Store.getProduct(productId);
      if (!p) return;
      p.stock = Math.max(0, (Number(p.stock) || 0) + Number(delta));
    }
  };

  global.Moto = global.Moto || {};
  global.Moto.store = Store;
})(window);
