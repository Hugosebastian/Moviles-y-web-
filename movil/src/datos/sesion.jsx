// Sesión del usuario. El token se guarda cifrado con expo-secure-store; la contraseña nunca se guarda.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { api, MODO_EJEMPLO } from './api';
import { USUARIO_EJEMPLO } from './ejemplos';

const CLAVE = 'compraventa.sesion';
// En la vista previa web no hay almacenamiento seguro: la sesión vive solo en memoria.
const PUEDE_GUARDAR = Platform.OS !== 'web';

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

  const entrar = useCallback(async (run, contrasena) => {
    const { token, expiraUtc, usuario } = await api.iniciarSesion(run, contrasena);
    await cambiar({ token, expiraUtc, usuario });
  }, [cambiar]);

  const entrarEjemplo = useCallback(
    () => setSesion({ token: null, usuario: USUARIO_EJEMPLO }), []);
  const salir = useCallback(() => cambiar(null), [cambiar]);

  const valor = useMemo(
    () => ({ sesion, lista, entrar, entrarEjemplo, salir }),
    [sesion, lista, entrar, entrarEjemplo, salir]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
