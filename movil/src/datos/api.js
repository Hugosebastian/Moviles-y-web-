// Cliente de la API .NET del proyecto. Todas las respuestas tienen la forma
// { success, message, data, errors }.
const URL_API = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

export const MODO_EJEMPLO = !URL_API;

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
      cuerpo?.message || errores[0] || 'El servidor no pudo completar la solicitud.',
      respuesta.status,
    );
  }
  return cuerpo.data;
}

export const api = {
  iniciarSesion: (run, contrasena) =>
    solicitar('/auth/login', { metodo: 'POST', datos: { run, contrasena } }),
  registrar: datos => solicitar('/usuarios', { metodo: 'POST', datos }),
  publicaciones: () => solicitar('/publicaciones'),
  categorias: () => solicitar('/categorias'),
  perfil: token => solicitar('/perfil', { token }),
  actualizarPerfil: (token, datos) => solicitar('/perfil', { metodo: 'PUT', token, datos }),
};
