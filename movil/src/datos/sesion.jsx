// Sesión del usuario. El token se guarda cifrado con expo-secure-store; la contraseña nunca se guarda.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { api, MODO_EJEMPLO } from './api';

const CLAVE = 'compraventa.sesion';
// En la vista previa web no hay almacenamiento seguro: la sesión vive solo en memoria.
const PUEDE_GUARDAR = Platform.OS !== 'web';

// Lee los roles que la API guardó en el token. Solo decide qué pantalla mostrar:
// los permisos los comprueba siempre la API.
function tieneRol(token, rol) {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const datos = JSON.parse(atob(parte.padEnd(Math.ceil(parte.length / 4) * 4, '=')));
    const roles = datos.role ?? datos['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
    return [].concat(roles ?? []).includes(rol);
  } catch {
    return false;
  }
}

const Contexto = createContext(null);
export const useSesion = () => useContext(Contexto);

export function ProveedorSesion({ children }) {
  const [sesion, setSesion] = useState(null);
  const [lista, setLista] = useState(!PUEDE_GUARDAR || MODO_EJEMPLO);

  useEffect(() => {
    if (!PUEDE_GUARDAR || MODO_EJEMPLO) return;
    SecureStore.getItemAsync(CLAVE)
      .then(texto => {
        const guardada = texto ? JSON.parse(texto) : null;
        if (guardada?.token && new Date(guardada.expiraUtc) > new Date()) setSesion(guardada);
      })
      .catch(() => {})
      .finally(() => setLista(true));
  }, []);

  const cambiar = useCallback(async nueva => {
    setSesion(nueva);
    if (!PUEDE_GUARDAR || MODO_EJEMPLO) return;
    try {
      if (nueva) await SecureStore.setItemAsync(CLAVE, JSON.stringify(nueva));
      else await SecureStore.deleteItemAsync(CLAVE);
    } catch {
      // Si el teléfono no permite guardar, la sesión sigue activa hasta cerrar la app.
    }
  }, []);

  // Devuelve true si la cuenta tiene el rol Emprendedor.
  const entrar = useCallback(async (run, contrasena) => {
    const { token, expiraUtc, usuario } = await api.iniciarSesion(run, contrasena);
    await cambiar({ token, expiraUtc, usuario });
    return tieneRol(token, 'Emprendedor');
  }, [cambiar]);

  // Modo de ejemplo: el RUN hace de token y los roles vienen con el usuario.
  const entrarEjemplo = useCallback(async run =>
    setSesion({ token: run, usuario: await api.perfil(run) }), []);
  const salir = useCallback(() => cambiar(null), [cambiar]);

  const token = sesion?.token;

  // Ejecuta una llamada con el token. Si venció (dura 2 horas), vuelve al inicio de sesión.
  const conToken = useCallback(async accion => {
    try {
      return await accion(token);
    } catch (e) {
      if (e.estado === 401) salir();
      throw e;
    }
  }, [token, salir]);

  const esVendedor = useMemo(() => MODO_EJEMPLO || tieneRol(token, 'Emprendedor'), [token]);
  const esAdmin = useMemo(() => (MODO_EJEMPLO
    ? Boolean(sesion?.usuario.tipoPerfil.includes('Administrador')) : tieneRol(token, 'Administrador')), [sesion, token]);

  const valor = useMemo(
    () => ({ sesion, lista, entrar, entrarEjemplo, salir, conToken, esVendedor, esAdmin }),
    [sesion, lista, entrar, entrarEjemplo, salir, conToken, esVendedor, esAdmin]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
