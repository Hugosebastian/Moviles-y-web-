// Crea un PDF y abre el menú del teléfono para guardarlo o enviarlo.
import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { fechaLocal, formatoCLP } from './utiles';

const REEMPLAZOS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const seguro = texto => String(texto ?? '').replace(/[&<>"]/g, c => REEMPLAZOS[c]);

const filas = pares => pares.map(([a, b]) => `<tr><td>${seguro(a)}</td><td class="n">${seguro(b)}</td></tr>`).join('');

async function compartir(titulo, datos, montos) {
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${seguro(titulo)}</title><style>
    body{font-family:sans-serif;padding:32px;color:#000} h1{border-bottom:5px solid #ff6600;padding-bottom:8px}
    table{width:100%;border-collapse:collapse;margin-bottom:24px} td{padding:8px 0;border-bottom:1px solid #ccc}
    .n{text-align:right}</style></head><body><h1>CompraVenta</h1><h2>${seguro(titulo)}</h2>
    <table>${filas(datos)}</table><table>${filas(montos)}</table>
    <p>Documento de ejemplo de un proyecto universitario. No es una boleta ni acredita un pago real.</p></body></html>`;
  if (Platform.OS === 'web') return Print.printAsync({ html });
  const { uri } = await Print.printToFileAsync({ html });
  if (!await Sharing.isAvailableAsync()) throw new Error('Este teléfono no permite compartir archivos.');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: titulo });
}

const detalle = lineas => lineas.map(l => [`${l.cantidad} × ${l.titulo}`, formatoCLP(l.precioNum * l.cantidad)]);

export const comprobantePdf = compra => compartir('Comprobante de compra', [
  ['Compra', `N° ${compra.id}`], ['Número de seguimiento', compra.seguimiento], ['Fecha', fechaLocal(compra.fecha)],
  ['Despacho', compra.conDespacho ? compra.region : 'Sin despacho'],
], [
  ...detalle(compra.lineas), ['IVA (19%)', formatoCLP(compra.iva)], ['Costo envío', formatoCLP(compra.envio)],
  ['Total', formatoCLP(compra.total)],
]);

export const cotizacionPdf = c => compartir(`Cotización N° ${c.id}`, [
  ['Fecha de emisión', fechaLocal(c.emision)], ['Fecha de expiración', fechaLocal(c.expiracion)],
], [...detalle(c.lineas), ['Total', formatoCLP(c.lineas.reduce((s, l) => s + l.precioNum * l.cantidad, 0))]]);
