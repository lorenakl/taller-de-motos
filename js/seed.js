/* ============================================================================
   MotoTorque — Realistic Colombian Motorcycle Workshop Demo Seed Data
   Dates are generated dynamically relative to today so charts stay live.
   ============================================================================ */
(function (global) {
  'use strict';

  function daysAgo(n, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    d.setHours(hour || 10, minute || 15, 0, 0);
    return d.toISOString();
  }

  function isoDateAgo(n) {
    return daysAgo(n, 12, 0).slice(0, 10);
  }

  function buildSeedData() {
    const products = [
      { id: 'p_01', code: 'ACE-001', name: 'Aceite Motul 5100 10W-40 4T (1L)', category: 'Aceites y Lubricantes', brand: 'Motul', description: 'Lubricante semisintético con tecnología Ester para motores 4 tiempos.', cost: 34000, price: 48000, stock: 26, minStock: 8 },
      { id: 'p_02', code: 'ACE-002', name: 'Aceite Yamalube 4T 20W-50 (1L)', category: 'Aceites y Lubricantes', brand: 'Yamalube', description: 'Aceite mineral original Yamaha para trabajo pesado urbano.', cost: 24000, price: 35000, stock: 5, minStock: 10 },
      { id: 'p_03', code: 'ACE-003', name: 'Lubricante de Cadena Motul C2 Road', category: 'Aceites y Lubricantes', brand: 'Motul', description: 'Spray adherente blanco para cadenas O-Ring, X-Ring y Z-Ring (400 ml).', cost: 42000, price: 58000, stock: 14, minStock: 5 },
      { id: 'p_04', code: 'BUJ-001', name: 'Bujía NGK Iridium CR8EIX', category: 'Bujías y Encendido', brand: 'NGK', description: 'Bujía de alto rendimiento en iridio, mejor encendido y ahorro de combustible.', cost: 32000, price: 49000, stock: 18, minStock: 6 },
      { id: 'p_05', code: 'BUJ-002', name: 'Bujía Bosch UR4AC Estándar', category: 'Bujías y Encendido', brand: 'Bosch', description: 'Bujía convencional para motos 100cc - 150cc.', cost: 9500, price: 16000, stock: 3, minStock: 10 },
      { id: 'p_06', code: 'FIL-001', name: 'Filtro de Aceite K&N KN-145', category: 'Filtros', brand: 'K&N', description: 'Filtro de aceite de alto flujo compatible con Yamaha FZ16 / XT250.', cost: 29000, price: 45000, stock: 11, minStock: 4 },
      { id: 'p_07', code: 'FIL-002', name: 'Filtro de Aire Pulsar NS200 Original', category: 'Filtros', brand: 'Bajaj', description: 'Elemento filtrante de papel tratado para Bajaj Pulsar NS200 / RS200.', cost: 16000, price: 28000, stock: 4, minStock: 6 },
      { id: 'p_08', code: 'LLA-001', name: 'Llanta Pirelli Angel City 140/70-17', category: 'Llantas', brand: 'Pirelli', description: 'Llanta trasera sellomatic de excelente agarre en seco y mojado.', cost: 215000, price: 295000, stock: 4, minStock: 3 },
      { id: 'p_09', code: 'LLA-002', name: 'Llanta Kenda K6022 90/90-18', category: 'Llantas', brand: 'Kenda', description: 'Llanta delantera doble propósito con labrado mixto duradero.', cost: 118000, price: 168000, stock: 6, minStock: 3 },
      { id: 'p_10', code: 'LLA-003', name: 'Llanta Michelin Pilot Street 2 100/80-17', category: 'Llantas', brand: 'Michelin', description: 'Llanta urbana delantera de alta duración y precisión en curvas.', cost: 175000, price: 245000, stock: 2, minStock: 3 },
      { id: 'p_11', code: 'CAD-001', name: 'Kit de Arrastre DID 428H O-Ring', category: 'Cadenas y Arrastre', brand: 'DID', description: 'Cadena dorada reforzada con piñón y corona en acero 1045.', cost: 105000, price: 158000, stock: 9, minStock: 4 },
      { id: 'p_12', code: 'CAD-002', name: 'Cadena Choho 520H-118 Reforzada', category: 'Cadenas y Arrastre', brand: 'Choho', description: 'Cadena paso 520 con candado de clip para motos 200cc - 390cc.', cost: 72000, price: 112000, stock: 7, minStock: 3 },
      { id: 'p_13', code: 'FRE-001', name: 'Pastillas de Freno EBC Sinterizadas FA181', category: 'Frenos', brand: 'EBC', description: 'Pastillas sinterizadas delanteras de alta resistencia térmica.', cost: 48000, price: 75000, stock: 12, minStock: 5 },
      { id: 'p_14', code: 'FRE-002', name: 'Pastillas de Freno Brembo Carbon-Ceramic', category: 'Frenos', brand: 'Brembo', description: 'Frenado progresivo y silencioso para uso diario y carretera.', cost: 56000, price: 89000, stock: 2, minStock: 5 },
      { id: 'p_15', code: 'FRE-003', name: 'Líquido de Frenos DOT 4 Motul (500 ml)', category: 'Frenos', brand: 'Motul', description: 'Fluido 100% sintético para sistemas hidráulicos de disco.', cost: 22000, price: 34000, stock: 16, minStock: 6 },
      { id: 'p_16', code: 'CAS-001', name: 'Casco Integral LS2 FF353 Rapid Mate', category: 'Cascos y Protección', brand: 'LS2', description: 'Casco certificado ECE 22.05, visor anti-rayas y tapicería lavable.', cost: 198000, price: 289000, stock: 5, minStock: 3 },
      { id: 'p_17', code: 'CAS-002', name: 'Casco Abatible Shaft SH-581 Negro/Rojo', category: 'Cascos y Protección', brand: 'Shaft', description: 'Casco doble visor con certificación NTC 4533 y ventilación superior.', cost: 210000, price: 315000, stock: 3, minStock: 3 },
      { id: 'p_18', code: 'ACC-001', name: 'Guantes Impermeables Scoyco MC29', category: 'Accesorios', brand: 'Scoyco', description: 'Guantes con nudillos rígidos y palma antideslizante táctil.', cost: 58000, price: 95000, stock: 10, minStock: 4 },
      { id: 'p_19', code: 'ACC-002', name: 'Soporte Celular Aluminio Impermeable', category: 'Accesorios', brand: 'FP Moto', description: 'Base giratoria 360° en aluminio CNC para manubrio de moto.', cost: 28000, price: 52000, stock: 15, minStock: 5 },
      { id: 'p_20', code: 'ACC-003', name: 'Batería Gel Yuasa YTX7A-BS', category: 'Bujías y Encendido', brand: 'Yuasa', description: 'Batería sellada libre de mantenimiento 12V 6Ah.', cost: 122000, price: 179000, stock: 0, minStock: 3 }
    ];

    const clients = [
      { id: 'c_01', name: 'Carlos Andrés Gómez', document: '1037645210', phone: '3104528812', email: 'carlos.gomez@correo.com', address: 'Cra 45 # 72-18, Medellín', createdAt: daysAgo(90) },
      { id: 'c_02', name: 'Laura Marcela Ramírez', document: '1017234890', phone: '3148921103', email: 'laura.ramirez@correo.com', address: 'Cll 33 # 66-12, Medellín', createdAt: daysAgo(75) },
      { id: 'c_03', name: 'Julián Esteban Herrera', document: '71382940', phone: '3006712239', email: 'jherrera@correo.com', address: 'Cll 10 # 43A-20, Envigado', createdAt: daysAgo(62) },
      { id: 'c_04', name: 'Valentina Ospina Toro', document: '1152441098', phone: '3215590041', email: 'v.ospina@correo.com', address: 'Cra 80 # 49-15, Medellín', createdAt: daysAgo(45) },
      { id: 'c_05', name: 'Diego Alejandro Muñoz', document: '98712345', phone: '3163409988', email: 'diego.munoz@correo.com', address: 'Cll 50 # 32-11, Itagüí', createdAt: daysAgo(30) },
      { id: 'c_06', name: 'Santiago Mejía Patiño', document: '1036988123', phone: '3129087712', email: 'santi.mejia@correo.com', address: 'Cra 52 # 12-40, Bello', createdAt: daysAgo(18) }
    ];

    const motorcycles = [
      { id: 'm_01', clientId: 'c_01', plate: 'KLR48F', brand: 'Yamaha', model: 'MT-03 2023', cc: '321 cc', color: 'Negro Mate' },
      { id: 'm_02', clientId: 'c_02', plate: 'XZT92E', brand: 'Bajaj', model: 'Pulsar NS200 FI', cc: '199 cc', color: 'Gris Grafito' },
      { id: 'm_03', clientId: 'c_03', plate: 'FGH15G', brand: 'Honda', model: 'CB190R 2022', cc: '184 cc', color: 'Rojo Racing' },
      { id: 'm_04', clientId: 'c_04', plate: 'QWE71D', brand: 'Suzuki', model: 'Gixxer SF 150', cc: '155 cc', color: 'Azul' },
      { id: 'm_05', clientId: 'c_05', plate: 'MNB63F', brand: 'KTM', model: 'Duke 200 NG', cc: '199 cc', color: 'Naranja / Negro' },
      { id: 'm_06', clientId: 'c_06', plate: 'JKL24G', brand: 'AKT', model: 'NKD 125 2024', cc: '125 cc', color: 'Negro' },
      { id: 'm_07', clientId: 'c_01', plate: 'VBN09D', brand: 'Yamaha', model: 'XTZ 150', cc: '149 cc', color: 'Blanco / Rojo' }
    ];

    const suppliers = [
      { id: 's_01', company: 'Distribuidora MotoPartes del Valle S.A.S', nit: '900.412.880-1', phone: '6044442190', email: 'ventas@motopartesvalle.co', address: 'Av. Industriales Cra 48 # 18-30, Medellín', contact: 'Hernán Darío López' },
      { id: 's_02', company: 'Lubricantes y Filtros Antioquia Ltda.', nit: '811.093.442-7', phone: '6043227710', email: 'pedidos@lubriantioquia.co', address: 'Cll 44 # 58-22, Medellín', contact: 'Patricia Salazar' },
      { id: 's_03', company: 'Importadora Llantas & Cascos Pro', nit: '901.205.611-3', phone: '3108843300', email: 'comercial@llantasycascospro.co', address: 'Cra 70 # 30-15, Bogotá', contact: 'Andrés Felipe Ríos' }
    ];

    const purchases = [
      {
        id: 'pur_01',
        number: 'COM-00018',
        supplierId: 's_02',
        date: isoDateAgo(19),
        status: 'Pagada',
        notes: 'Reposición mensual de aceites y filtros.',
        items: [
          { productId: 'p_01', name: 'Aceite Motul 5100 10W-40 4T (1L)', qty: 20, cost: 34000 },
          { productId: 'p_06', name: 'Filtro de Aceite K&N KN-145', qty: 10, cost: 29000 },
          { productId: 'p_03', name: 'Lubricante de Cadena Motul C2 Road', qty: 12, cost: 42000 }
        ],
        total: 1474000
      },
      {
        id: 'pur_02',
        number: 'COM-00019',
        supplierId: 's_03',
        date: isoDateAgo(11),
        status: 'Pagada',
        notes: 'Pedido de llantas y cascos certificados.',
        items: [
          { productId: 'p_08', name: 'Llanta Pirelli Angel City 140/70-17', qty: 4, cost: 215000 },
          { productId: 'p_16', name: 'Casco Integral LS2 FF353 Rapid Mate', qty: 4, cost: 198000 }
        ],
        total: 1652000
      },
      {
        id: 'pur_03',
        number: 'COM-00020',
        supplierId: 's_01',
        date: isoDateAgo(3),
        status: 'Pagada',
        notes: 'Compra urgente de kits de arrastre y frenos.',
        items: [
          { productId: 'p_11', name: 'Kit de Arrastre DID 428H O-Ring', qty: 6, cost: 105000 },
          { productId: 'p_13', name: 'Pastillas de Freno EBC Sinterizadas FA181', qty: 10, cost: 48000 }
        ],
        total: 1110000
      }
    ];

    const serviceOrders = [
      {
        id: 'os_01',
        number: 'OS-00104',
        clientId: 'c_01',
        motoId: 'm_01',
        technician: 'Mateo Restrepo',
        status: 'Entregada',
        diagnosis: 'Mantenimiento preventivo 15.000 km: cambio de aceite, bujía iridio y revisión de frenos.',
        createdAt: daysAgo(12, 9, 30),
        updatedAt: daysAgo(11, 16, 40),
        parts: [
          { productId: 'p_01', name: 'Aceite Motul 5100 10W-40 4T (1L)', qty: 2, price: 48000 },
          { productId: 'p_04', name: 'Bujía NGK Iridium CR8EIX', qty: 2, price: 49000 },
          { productId: 'p_15', name: 'Líquido de Frenos DOT 4 Motul (500 ml)', qty: 1, price: 34000 }
        ],
        labor: [
          { description: 'Mantenimiento preventivo general', price: 110000 },
          { description: 'Purga sistema de frenos delantero y trasero', price: 35000 }
        ],
        subtotal: 373000,
        discount: 0,
        total: 373000,
        paymentMethod: 'Transferencia',
        paid: true,
        receiptNumber: 'CMP-00120'
      },
      {
        id: 'os_02',
        number: 'OS-00105',
        clientId: 'c_02',
        motoId: 'm_02',
        technician: 'Jhonathan Vega',
        status: 'Entregada',
        diagnosis: 'Cambio de kit de arrastre completo y tensionado de cadena con lubricación.',
        createdAt: daysAgo(6, 10, 0),
        updatedAt: daysAgo(5, 17, 15),
        parts: [
          { productId: 'p_11', name: 'Kit de Arrastre DID 428H O-Ring', qty: 1, price: 158000 },
          { productId: 'p_03', name: 'Lubricante de Cadena Motul C2 Road', qty: 1, price: 58000 }
        ],
        labor: [
          { description: 'Instalación kit de arrastre y limpieza de piñón', price: 55000 }
        ],
        subtotal: 271000,
        discount: 10000,
        total: 261000,
        paymentMethod: 'Nequi',
        paid: true,
        receiptNumber: 'CMP-00124'
      },
      {
        id: 'os_03',
        number: 'OS-00106',
        clientId: 'c_05',
        motoId: 'm_05',
        technician: 'Mateo Restrepo',
        status: 'Finalizada',
        diagnosis: 'Cambio de pastillas delanteras y calibración de holgura de válvulas.',
        createdAt: daysAgo(2, 8, 45),
        updatedAt: daysAgo(0, 11, 20),
        parts: [
          { productId: 'p_13', name: 'Pastillas de Freno EBC Sinterizadas FA181', qty: 1, price: 75000 },
          { productId: 'p_01', name: 'Aceite Motul 5100 10W-40 4T (1L)', qty: 2, price: 48000 }
        ],
        labor: [
          { description: 'Calibración de válvulas y empaque culatín', price: 130000 },
          { description: 'Cambio de pastillas y limpieza de mordaza', price: 28000 }
        ],
        subtotal: 329000,
        discount: 0,
        total: 329000,
        paymentMethod: 'Efectivo',
        paid: false,
        receiptNumber: null
      },
      {
        id: 'os_04',
        number: 'OS-00107',
        clientId: 'c_03',
        motoId: 'm_03',
        technician: 'Jhonathan Vega',
        status: 'En reparación',
        diagnosis: 'Pérdida de potencia en altas RPM. Se revisa filtro de aire, bujía e inyector.',
        createdAt: daysAgo(1, 14, 10),
        updatedAt: daysAgo(0, 9, 5),
        parts: [
          { productId: 'p_07', name: 'Filtro de Aire Pulsar NS200 Original', qty: 1, price: 28000 },
          { productId: 'p_04', name: 'Bujía NGK Iridium CR8EIX', qty: 1, price: 49000 }
        ],
        labor: [
          { description: 'Diagnóstico y limpieza de cuerpo de aceleración', price: 85000 }
        ],
        subtotal: 162000,
        discount: 0,
        total: 162000,
        paymentMethod: 'Efectivo',
        paid: false,
        receiptNumber: null
      },
      {
        id: 'os_05',
        number: 'OS-00108',
        clientId: 'c_04',
        motoId: 'm_04',
        technician: 'Mateo Restrepo',
        status: 'Pendiente',
        diagnosis: 'Cliente reporta vibración en rueda trasera al superar 80 km/h. Solicita cambio de llanta.',
        createdAt: daysAgo(0, 9, 40),
        updatedAt: daysAgo(0, 9, 40),
        parts: [
          { productId: 'p_08', name: 'Llanta Pirelli Angel City 140/70-17', qty: 1, price: 295000 }
        ],
        labor: [
          { description: 'Desmonte, montaje y balanceo rueda trasera', price: 42000 }
        ],
        subtotal: 337000,
        discount: 0,
        total: 337000,
        paymentMethod: 'Tarjeta',
        paid: false,
        receiptNumber: null
      }
    ];

    const sales = [
      {
        id: 'sal_01', number: 'CMP-00120', type: 'Servicio', clientId: 'c_01', date: daysAgo(11, 16, 45),
        items: [
          { name: 'Aceite Motul 5100 10W-40 4T (1L)', qty: 2, price: 48000, productId: 'p_01' },
          { name: 'Bujía NGK Iridium CR8EIX', qty: 2, price: 49000, productId: 'p_04' },
          { name: 'Líquido de Frenos DOT 4 Motul (500 ml)', qty: 1, price: 34000, productId: 'p_15' },
          { name: 'Mano de obra: Mantenimiento preventivo general', qty: 1, price: 110000 },
          { name: 'Mano de obra: Purga sistema de frenos', qty: 1, price: 35000 }
        ],
        subtotal: 373000, discount: 0, total: 373000, paymentMethod: 'Transferencia', status: 'Pagada', serviceOrderId: 'os_01'
      },
      {
        id: 'sal_02', number: 'CMP-00121', type: 'POS', clientId: 'c_06', date: daysAgo(9, 11, 20),
        items: [
          { name: 'Casco Integral LS2 FF353 Rapid Mate', qty: 1, price: 289000, productId: 'p_16' },
          { name: 'Guantes Impermeables Scoyco MC29', qty: 1, price: 95000, productId: 'p_18' }
        ],
        subtotal: 384000, discount: 14000, total: 370000, paymentMethod: 'Tarjeta', status: 'Pagada'
      },
      {
        id: 'sal_03', number: 'CMP-00122', type: 'POS', clientId: 'c_03', date: daysAgo(8, 15, 5),
        items: [
          { name: 'Aceite Motul 5100 10W-40 4T (1L)', qty: 2, price: 48000, productId: 'p_01' },
          { name: 'Filtro de Aceite K&N KN-145', qty: 1, price: 45000, productId: 'p_06' }
        ],
        subtotal: 141000, discount: 0, total: 141000, paymentMethod: 'Efectivo', status: 'Pagada'
      },
      {
        id: 'sal_04', number: 'CMP-00123', type: 'POS', clientId: 'c_04', date: daysAgo(6, 12, 30),
        items: [
          { name: 'Llanta Kenda K6022 90/90-18', qty: 1, price: 168000, productId: 'p_09' },
          { name: 'Soporte Celular Aluminio Impermeable', qty: 1, price: 52000, productId: 'p_19' }
        ],
        subtotal: 220000, discount: 0, total: 220000, paymentMethod: 'Nequi', status: 'Pagada'
      },
      {
        id: 'sal_05', number: 'CMP-00124', type: 'Servicio', clientId: 'c_02', date: daysAgo(5, 17, 20),
        items: [
          { name: 'Kit de Arrastre DID 428H O-Ring', qty: 1, price: 158000, productId: 'p_11' },
          { name: 'Lubricante de Cadena Motul C2 Road', qty: 1, price: 58000, productId: 'p_03' },
          { name: 'Mano de obra: Instalación kit de arrastre', qty: 1, price: 55000 }
        ],
        subtotal: 271000, discount: 10000, total: 261000, paymentMethod: 'Nequi', status: 'Pagada', serviceOrderId: 'os_02'
      },
      {
        id: 'sal_06', number: 'CMP-00125', type: 'POS', clientId: 'c_01', date: daysAgo(4, 10, 45),
        items: [
          { name: 'Llanta Pirelli Angel City 140/70-17', qty: 1, price: 295000, productId: 'p_08' },
          { name: 'Pastillas de Freno Brembo Carbon-Ceramic', qty: 1, price: 89000, productId: 'p_14' }
        ],
        subtotal: 384000, discount: 0, total: 384000, paymentMethod: 'Transferencia', status: 'Pagada'
      },
      {
        id: 'sal_07', number: 'CMP-00126', type: 'POS', clientId: 'c_05', date: daysAgo(3, 14, 15),
        items: [
          { name: 'Cadena Choho 520H-118 Reforzada', qty: 1, price: 112000, productId: 'p_12' },
          { name: 'Lubricante de Cadena Motul C2 Road', qty: 1, price: 58000, productId: 'p_03' }
        ],
        subtotal: 170000, discount: 0, total: 170000, paymentMethod: 'Efectivo', status: 'Pagada'
      },
      {
        id: 'sal_08', number: 'CMP-00127', type: 'POS', clientId: 'c_02', date: daysAgo(2, 16, 0),
        items: [
          { name: 'Casco Abatible Shaft SH-581 Negro/Rojo', qty: 1, price: 315000, productId: 'p_17' }
        ],
        subtotal: 315000, discount: 15000, total: 300000, paymentMethod: 'Tarjeta', status: 'Pagada'
      },
      {
        id: 'sal_09', number: 'CMP-00128', type: 'POS', clientId: null, date: daysAgo(1, 13, 10),
        items: [
          { name: 'Aceite Yamalube 4T 20W-50 (1L)', qty: 3, price: 35000, productId: 'p_02' },
          { name: 'Bujía Bosch UR4AC Estándar', qty: 2, price: 16000, productId: 'p_05' },
          { name: 'Soporte Celular Aluminio Impermeable', qty: 1, price: 52000, productId: 'p_19' }
        ],
        subtotal: 189000, discount: 0, total: 189000, paymentMethod: 'Efectivo', status: 'Pagada'
      },
      {
        id: 'sal_10', number: 'CMP-00129', type: 'POS', clientId: 'c_06', date: daysAgo(0, 10, 5),
        items: [
          { name: 'Aceite Motul 5100 10W-40 4T (1L)', qty: 2, price: 48000, productId: 'p_01' },
          { name: 'Pastillas de Freno EBC Sinterizadas FA181', qty: 1, price: 75000, productId: 'p_13' }
        ],
        subtotal: 171000, discount: 0, total: 171000, paymentMethod: 'Efectivo', status: 'Pagada'
      },
      {
        id: 'sal_11', number: 'CMP-00130', type: 'POS', clientId: 'c_01', date: daysAgo(0, 11, 50),
        items: [
          { name: 'Llanta Michelin Pilot Street 2 100/80-17', qty: 1, price: 245000, productId: 'p_10' }
        ],
        subtotal: 245000, discount: 0, total: 245000, paymentMethod: 'Nequi', status: 'Pagada'
      }
    ];

    const expenses = [
      { id: 'exp_01', category: 'Servicios públicos', description: 'Pago factura energía eléctrica del taller', amount: 342000, date: isoDateAgo(14), paymentMethod: 'Transferencia' },
      { id: 'exp_02', category: 'Arriendo', description: 'Canon de arrendamiento local comercial (cuota parcial)', amount: 1200000, date: isoDateAgo(10), paymentMethod: 'Transferencia' },
      { id: 'exp_03', category: 'Herramientas e insumos', description: 'Reposición de trapos microfibra, desengrasante y sellante', amount: 128000, date: isoDateAgo(5), paymentMethod: 'Efectivo' },
      { id: 'exp_04', category: 'Nómina y comisiones', description: 'Adelanto quincenal técnico auxiliar de taller', amount: 450000, date: isoDateAgo(2), paymentMethod: 'Transferencia' },
      { id: 'exp_05', category: 'Aseo y cafetería', description: 'Insumos de limpieza e hidratación para sala de espera', amount: 64000, date: isoDateAgo(0), paymentMethod: 'Efectivo' }
    ];

    const cashSession = {
      isOpen: true,
      id: 'cash_live',
      openedAt: daysAgo(0, 8, 0),
      openingAmount: 350000,
      openedBy: 'Administrador Demo',
      movements: [
        { id: 'cm_01', type: 'in', concept: 'Venta POS CMP-00129', amount: 171000, method: 'Efectivo', date: daysAgo(0, 10, 5) },
        { id: 'cm_02', type: 'in', concept: 'Venta POS CMP-00130', amount: 245000, method: 'Nequi', date: daysAgo(0, 11, 50) },
        { id: 'cm_03', type: 'out', concept: 'Gasto: Insumos de limpieza e hidratación', amount: 64000, method: 'Efectivo', date: daysAgo(0, 12, 10) }
      ]
    };

    const cashHistory = [
      {
        id: 'cash_prev_01',
        openedAt: daysAgo(1, 8, 0),
        closedAt: daysAgo(1, 18, 30),
        openedBy: 'Administrador Demo',
        openingAmount: 300000,
        totalIn: 189000,
        totalOut: 0,
        expectedAmount: 489000,
        countedAmount: 489000,
        difference: 0,
        notes: 'Cierre cuadrado sin novedades.'
      },
      {
        id: 'cash_prev_02',
        openedAt: daysAgo(2, 8, 5),
        closedAt: daysAgo(2, 18, 45),
        openedBy: 'Asesor / Cajero',
        openingAmount: 300000,
        totalIn: 300000,
        totalOut: 450000,
        expectedAmount: 150000,
        countedAmount: 148000,
        difference: -2000,
        notes: 'Diferencia menor por devuelta en efectivo.'
      }
    ];

    const activities = [
      { id: 'act_01', type: 'sale', text: 'Venta registrada CMP-00130 por $245.000 (Nequi)', date: daysAgo(0, 11, 50) },
      { id: 'act_02', type: 'service', text: 'Orden OS-00106 marcada como Finalizada (KTM Duke 200 NG)', date: daysAgo(0, 11, 20) },
      { id: 'act_03', type: 'sale', text: 'Venta registrada CMP-00129 por $171.000 (Efectivo)', date: daysAgo(0, 10, 5) },
      { id: 'act_04', type: 'service', text: 'Nueva orden de servicio OS-00108 creada para Suzuki Gixxer SF 150', date: daysAgo(0, 9, 40) },
      { id: 'act_05', type: 'inventory', text: 'Alerta de stock agotado en Batería Gel Yuasa YTX7A-BS', date: daysAgo(1, 16, 15) },
      { id: 'act_06', type: 'purchase', text: 'Compra COM-00020 ingresada desde Distribuidora MotoPartes ($1.110.000)', date: daysAgo(3, 15, 0) }
    ];

    const settings = {
      businessName: 'MotoTorque Taller & Repuestos',
      tagline: 'Servicio técnico especializado y repuestos multimarca',
      nit: '901.482.310-4',
      address: 'Av. El Poblado # 14-82, Medellín, Antioquia',
      phone: '604 512 8840 / 310 445 9920',
      email: 'administracion@mototorque.co',
      receiptPrefix: 'CMP',
      nextReceiptNum: 131,
      nextOrderNum: 109,
      nextPurchaseNum: 21,
      receiptFooter: 'Gracias por confiar en nuestro taller. Comprobante comercial no electrónico — Garantía de 30 días en mano de obra.',
      defaultMinStock: 4,
      technicians: ['Mateo Restrepo', 'Jhonathan Vega', 'Andrés Castro']
    };

    return {
      version: 1,
      products,
      clients,
      motorcycles,
      suppliers,
      purchases,
      serviceOrders,
      sales,
      expenses,
      cashSession,
      cashHistory,
      activities,
      settings
    };
  }

  global.Moto = global.Moto || {};
  global.Moto.buildSeedData = buildSeedData;
})(window);
