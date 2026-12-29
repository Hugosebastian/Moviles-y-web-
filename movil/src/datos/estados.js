// Estados de una venta, con el texto que ve quien compra y el paso que sigue.
import { COLORES } from '../tema';

export const ESTADOS = {
  Pendiente: { comprador: 'En preparación', color: '#a84300', siguiente: 'Enviado', accion: 'Marcar enviado' },
  Enviado: { comprador: 'En camino', color: '#005fb3', siguiente: 'Completado', accion: 'Marcar entregado' },
  Completado: { comprador: 'Entregado', color: '#1b7f3a' },
  Cancelado: { comprador: 'Cancelado', color: COLORES.rojo },
  Devolución: { comprador: 'Devuelto', color: COLORES.textoSuave },
};
