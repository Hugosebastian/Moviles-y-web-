// Cliente de la API .NET del proyecto. Todas las respuestas tienen la forma
// { success, message, data, errors }. Sin EXPO_PUBLIC_API_URL se usa apiEjemplo.js.
import { apiEjemplo } from './apiEjemplo';

const URL_API = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

export const MODO_EJEMPLO = !URL_API;

// La API exige una comuna y aún no entrega la lista. El sitio web usa la misma
// comuna ficticia de la base de datos de prueba.
export const COMUNA_PRUEBA = 9001;

export class ErrorApi extends Error {
  constructor(mensaje, estado) {
    super(mensaje);
    this.estado = estado;
  }
}

async function solicitar(ruta, { metodo = 'GET', datos, token } = {}) {
  const control = new AbortController();
  const limite = setTimeout(() => control.abort(), 15000);
  let respuesta;
  let cuerpo = null;
  try {
    respuesta = await fetch(URL_API + ruta, {
      method: metodo,
      signal: control.signal,
      headers: {
        Accept: 'application/json',
        ...(datos ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: datos ? JSON.stringify(datos) : undefined,
    });
    const texto = await respuesta.text();
    try { cuerpo = texto ? JSON.parse(texto) : null; } catch { cuerpo = null; }
  } catch {
    throw new ErrorApi('No se pudo conectar con el servidor. Revisa tu conexión.', 0);
  } finally {
    clearTimeout(limite);
  }

  if (!respuesta.ok || !cuerpo?.success) {
    // Las validaciones automáticas de ASP.NET devuelven errors como objeto.
    const errores = cuerpo?.errors && !Array.isArray(cuerpo.errors)
      ? Object.values(cuerpo.errors).flat() : [];
    throw new ErrorApi(
      cuerpo?.message || errores[0]
        || (respuesta.status === 401 && 'Tu sesión venció. Vuelve a iniciar sesión.')
        || (respuesta.status === 403 && 'Tu cuenta no tiene permiso para hacer esto.')
        || 'El servidor no pudo completar la solicitud.',
      respuesta.status,
    );
  }
  return cuerpo.data;
}

// Funciones del diseño que la API todavía no tiene. Cuando exista cada una, reemplaza la línea
// por su llamada a solicitar(...) con el mismo nombre: las pantallas no cambian.
const falta = que => async () => { throw new ErrorApi(`La API todavía no tiene ${que}.`, 501); };

const apiReal = {
  iniciarSesion: (run, contrasena) =>
    solicitar('/auth/login', { metodo: 'POST', datos: { run, contrasena } }),
  registrar: datos => solicitar('/usuarios', { metodo: 'POST', datos }),
  publicaciones: () => solicitar('/publicaciones'),
  categorias: () => solicitar('/categorias'),
  perfil: token => solicitar('/perfil', { token }),
  actualizarPerfil: (token, datos) => solicitar('/perfil', { metodo: 'PUT', token, datos }),
  empresas: token => solicitar('/empresas', { token }),
  crearEmpresa: (token, datos) => solicitar('/empresas', { metodo: 'POST', token, datos }),
  crearPublicacion: (token, datos) => solicitar('/publicaciones', { metodo: 'POST', token, datos }),
  editarPublicacion: (token, id, datos) => solicitar(`/publicaciones/${id}`, { metodo: 'PATCH', token, datos }),
  eliminarPublicacion: (token, id) => solicitar(`/publicaciones/${id}`, { metodo: 'DELETE', token }),

  adminResumen: token => solicitar('/admin/resumen', { token }),
  adminEstadoUsuario: (token, run, estado) =>
    solicitar(`/admin/usuarios/${run}/estado`, { metodo: 'PATCH', token, datos: { estado } }),
  adminEditarPublicacion: (token, id, datos) => solicitar(`/admin/publicaciones/${id}`, { metodo: 'PATCH', token, datos }),
  adminEliminarPublicacion: (token, id) => solicitar(`/admin/publicaciones/${id}`, { metodo: 'DELETE', token }),

  crearPedido: falta('compras'),
  pedidos: falta('compras'),
  pedido: falta('compras'),
  calificar: falta('calificaciones'),
  ventas: falta('ventas'),
  cambiarEstadoVenta: falta('ventas'),
  conversaciones: falta('mensajes'),
  conversacion: falta('mensajes'),
  enviarMensaje: falta('mensajes'),
  crearCotizacion: falta('cotizaciones'),
  cotizaciones: falta('cotizaciones'),
};

export const api = MODO_EJEMPLO ? apiEjemplo : apiReal;

// Compras, ventas, mensajes y cotizaciones solo existen en el modo de ejemplo.
// Cámbialo a true cuando la API las tenga.
export const HAY_COMPRAS = MODO_EJEMPLO;
