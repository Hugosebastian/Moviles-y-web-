// Reglas de precio y despacho. Son las mismas del carrito del sitio web.
export const REGIONES = [
  ['Arica y Parinacota', 12990], ['Tarapacá', 11990], ['Antofagasta', 9990], ['Atacama', 8990],
  ['Coquimbo', 6990], ['Valparaíso', 4990], ['Región Metropolitana', 3990],
  ["Libertador General Bernardo O'Higgins", 4990], ['Maule', 5490], ['Ñuble', 5990], ['Biobío', 5990],
  ['La Araucanía', 6990], ['Los Ríos', 8990], ['Los Lagos', 12000],
  ['Aysén del General Carlos Ibáñez del Campo', 16990], ['Magallanes y de la Antártica Chilena', 18990],
].map(([nombre, costo]) => ({ nombre, costo }));

export const MEDIOS_PAGO = [
  { valor: 'Debito', texto: 'Tarjeta de débito' },
  { valor: 'Credito', texto: 'Tarjeta de crédito' },
  { valor: 'Transferencia', texto: 'Transferencia bancaria' },
];

const IVA = 0.19;

// lineas: [{ precioNum, cantidad, tipo }]. El IVA se suma al precio, como en el sitio web.
// Los servicios no se despachan: si solo hay servicios, el envío cuesta 0.
export function calcularTotales(lineas, region) {
  const subtotal = lineas.reduce((s, l) => s + l.precioNum * l.cantidad, 0);
  const iva = Math.round(subtotal * IVA);
  const conDespacho = lineas.some(l => l.tipo !== 'servicio');
  const envio = conDespacho ? REGIONES.find(r => r.nombre === region)?.costo ?? 0 : 0;
  return { subtotal, iva, envio, total: subtotal + iva + envio, conDespacho };
}
