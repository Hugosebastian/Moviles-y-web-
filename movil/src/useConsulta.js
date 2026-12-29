import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSesion } from './datos/sesion';

// Pide datos a la API cada vez que se abre la pantalla. accion recibe el token y debe estar
// definida fuera del componente o con useCallback.
export function useConsulta(accion) {
  const { conToken } = useSesion();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  const recargar = useCallback(async () => {
    setError('');
    try {
      setDatos(await conToken(accion));
    } catch (e) {
      setError(e.message);
    }
  }, [accion, conToken]);

  useFocusEffect(useCallback(() => { recargar(); }, [recargar]));
  return { datos, setDatos, error, recargar };
}
