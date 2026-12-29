// Cliente de la API .NET del proyecto. Todas las respuestas tienen la forma
// { success, message, data, errors }.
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

export const api = {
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
};
