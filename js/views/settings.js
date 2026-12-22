/* ============================================================================
   MotoTorque — Settings Module (Business Info, Receipts, Backup & Reset Demo)
   ============================================================================ */
(function (global) {
  'use strict';

  const icon = global.Moto.icon;
  const Utils = global.Moto.utils;
  const Store = global.Moto.store;
  const UI = global.Moto.ui;

  const SettingsView = {
    render(container) {
      const s = Store.get();
      const st = s.settings;

      container.innerHTML =
        '<div class="view-header">' +
        '<div class="view-header-title"><h1>Configuración del Sistema</h1><p>Personaliza los datos del negocio, numeración de comprobantes y respaldo de datos locales.</p></div>' +
        '</div>' +

        '<div class="settings-layout">' +
        '<div class="card">' +
        '<div class="card-header"><div><div class="card-title">Información del negocio</div><div class="card-subtitle">Estos datos aparecen en el encabezado de tus comprobantes imprimibles.</div></div></div>' +
        '<div class="card-body">' +
        '<form id="settings-form" novalidate>' +
        '<div class="form-grid">' +
        '<div class="form-group span-2"><label class="form-label">Nombre comercial <span class="req">*</span></label><input name="businessName" class="form-control" value="' + Utils.escapeHtml(st.businessName) + '" /></div>' +
        '<div class="form-group"><label class="form-label">NIT <span class="req">*</span></label><input name="nit" class="form-control tabular" value="' + Utils.escapeHtml(st.nit) + '" /></div>' +
        '<div class="form-group"><label class="form-label">Teléfono</label><input name="phone" class="form-control" value="' + Utils.escapeHtml(st.phone) + '" /></div>' +
        '<div class="form-group span-2"><label class="form-label">Dirección</label><input name="address" class="form-control" value="' + Utils.escapeHtml(st.address) + '" /></div>' +
        '<div class="form-group span-2"><label class="form-label">Correo electrónico</label><input name="email" type="email" class="form-control" value="' + Utils.escapeHtml(st.email || '') + '" /></div>' +
        '<div class="form-group"><label class="form-label">Prefijo comprobante</label><input name="receiptPrefix" class="form-control mono" value="' + Utils.escapeHtml(st.receiptPrefix || 'CMP') + '" style="text-transform:uppercase" /></div>' +
        '<div class="form-group"><label class="form-label">Stock mínimo predeterminado</label><input name="defaultMinStock" type="number" min="0" class="form-control tabular" value="' + (st.defaultMinStock || 4) + '" /></div>' +
        '<div class="form-group span-2"><label class="form-label">Técnicos del taller (separados por coma)</label><input name="technicians" class="form-control" value="' + Utils.escapeHtml((st.technicians || []).join(', ')) + '" /></div>' +
        '<div class="form-group span-2"><label class="form-label">Nota pie de comprobante</label><textarea name="receiptFooter" class="form-control">' + Utils.escapeHtml(st.receiptFooter || '') + '</textarea></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;margin-top:1.15rem">' +
        '<button type="submit" class="btn btn-primary">' + icon('check', 15) + 'Guardar configuración</button>' +
        '</div>' +
        '</form>' +
        '</div></div>' +

        '<div style="display:flex;flex-direction:column;gap:1.25rem">' +
        '<div class="card">' +
        '<div class="card-header"><div><div class="card-title">Respaldo de datos locales</div><div class="card-subtitle">Exporta o importa toda la información de demostración en JSON.</div></div></div>' +
        '<div class="card-body" style="display:flex;flex-direction:column;gap:0.75rem">' +
        '<div style="font-size:0.8125rem;color:var(--text-secondary);line-height:1.5">Este prototipo almacena todos los cambios en el navegador usando <code>localStorage</code>. Puedes descargar una copia de respaldo en cualquier momento.</div>' +
        '<button type="button" class="btn btn-secondary btn-block" id="cfg-export-json">' + icon('download', 15) + 'Descargar respaldo JSON</button>' +
        '<label class="btn btn-secondary btn-block" style="cursor:pointer">' + icon('upload', 15) + 'Importar respaldo JSON<input type="file" id="cfg-import-json" accept="application/json" class="hidden" /></label>' +
        '</div></div>' +

        '<div class="card">' +
        '<div class="card-header"><div class="card-title">Resumen de registros</div></div>' +
        '<div class="card-body">' +
        '<div class="detail-kv-grid" style="margin:0">' +
        '<div class="detail-kv"><div class="detail-kv-label">Productos</div><div class="detail-kv-value tabular">' + s.products.length + '</div></div>' +
        '<div class="detail-kv"><div class="detail-kv-label">Clientes / Motos</div><div class="detail-kv-value tabular">' + s.clients.length + ' / ' + s.motorcycles.length + '</div></div>' +
        '<div class="detail-kv"><div class="detail-kv-label">Órdenes taller</div><div class="detail-kv-value tabular">' + s.serviceOrders.length + '</div></div>' +
        '<div class="detail-kv"><div class="detail-kv-label">Comprobantes</div><div class="detail-kv-value tabular">' + s.sales.length + '</div></div>' +
        '</div></div></div>' +

        '<div class="card danger-zone">' +
        '<div class="card-header"><div class="card-title">Restaurar entorno demo</div></div>' +
        '<div class="card-body">' +
        '<p style="font-size:0.8125rem;color:var(--text-secondary);margin-bottom:0.9rem">Reinicia todos los módulos a los datos de demostración originales (se perderán los cambios locales realizados).</p>' +
        '<button type="button" class="btn btn-danger-soft btn-block" id="cfg-reset-demo">' + icon('refresh', 15) + 'Restaurar datos de demostración</button>' +
        '</div></div>' +
        '</div>' +
        '</div>';

      container.querySelector('#settings-form').addEventListener('submit', function (e) {
        e.preventDefault();
        const f = e.currentTarget;
        Utils.clearFormErrors(f);
        const businessName = f.businessName.value.trim();
        const nit = f.nit.value.trim();
        if (!businessName) { Utils.showFieldError(f, 'businessName', 'El nombre comercial es obligatorio.'); return; }
        if (!nit) { Utils.showFieldError(f, 'nit', 'El NIT es obligatorio.'); return; }

        Object.assign(st, {
          businessName: businessName,
          nit: nit,
          phone: f.phone.value.trim(),
          address: f.address.value.trim(),
          email: f.email.value.trim(),
          receiptPrefix: (f.receiptPrefix.value.trim().toUpperCase() || 'CMP'),
          defaultMinStock: Math.max(0, parseInt(f.defaultMinStock.value, 10) || 4),
          technicians: f.technicians.value.split(',').map(function (t) { return t.trim(); }).filter(Boolean),
          receiptFooter: f.receiptFooter.value.trim()
        });
        Store.logActivity('info', 'Configuración comercial actualizada.');
        Store.save();
        UI.toast('Configuración guardada correctamente.', 'success');
      });

      container.querySelector('#cfg-export-json').addEventListener('click', function () {
        const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'respaldo_mototorque_' + Utils.todayISO() + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        UI.toast('Respaldo JSON descargado.', 'success');
      });

      container.querySelector('#cfg-import-json').addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function () {
          try {
            Store.importJSON(reader.result);
            UI.toast('Respaldo importado con éxito.', 'success');
            global.Moto.app.navigate('settings');
          } catch (err) {
            UI.toast(err.message || 'No se pudo leer el archivo JSON.', 'error');
          }
        };
        reader.readAsText(file);
      });

      container.querySelector('#cfg-reset-demo').addEventListener('click', function () {
        UI.confirm({
          title: 'Restaurar datos de demostración',
          message: 'Esta acción reemplazará todos tus registros locales por los datos de ejemplo iniciales. ¿Deseas continuar?',
          confirmText: 'Sí, restaurar',
          onConfirm: function () {
            Store.resetDemo();
            UI.toast('Datos de demostración restaurados.', 'success');
            global.Moto.app.navigate('dashboard');
          }
        });
      });
    }
  };

  global.Moto.app.registerView('settings', SettingsView);
})(window);
