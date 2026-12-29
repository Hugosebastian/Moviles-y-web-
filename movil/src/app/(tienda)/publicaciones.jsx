// Pantalla /publicaciones: productos y servicios propios. Edita con PATCH y elimina con
// DELETE /api/publicaciones/:id.
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Marco from '../../components/templates/Marco';
import EditorPublicacion from '../../components/molecules/EditorPublicacion';
import Aviso from '../../components/atoms/Aviso';
import AppButton from '../../components/atoms/Button';
import { api, MODO_EJEMPLO } from '../../datos/api';
import { useSesion } from '../../datos/sesion';
import { useTienda } from '../../datos/tienda';
import { FUENTES } from '../../tema';

export default function Publicaciones() {
  const { sesion, conToken } = useSesion();
  const { publicaciones, cargando, error, recargar } = useTienda();
  const propias = publicaciones.filter(p => p.vendedorRun === sesion?.usuario.run);

  const enviar = async accion => {
    if (MODO_EJEMPLO) throw new Error('Conecta la app a la API para guardar cambios.');
    await conToken(accion);
    await recargar();
  };

  return (
    <Marco>
      <Text style={{ fontFamily: FUENTES.negra, fontSize: 17, textAlign: 'center' }} accessibilityRole="header">
        Productos/Servicios publicados
      </Text>
      <Aviso texto={error} />
      {propias.map((item, i) => (
        <EditorPublicacion
          key={item.id} item={item} numero={i + 1}
          onGuardar={cambios => enviar(t => api.editarPublicacion(t, item.id, cambios))}
          onEliminar={() => enviar(t => api.eliminarPublicacion(t, item.id))}
        />
      ))}
      {!propias.length && !error && (
        <Text style={{ textAlign: 'center' }}>{cargando ? 'Cargando...' : 'Todavía no publicas nada.'}</Text>
      )}
      <AppButton
        label={error ? 'Reintentar' : 'Publicar algo nuevo'} style={{ alignSelf: 'center' }}
        onPress={error ? recargar : () => router.navigate('/vender')}
      />
    </Marco>
  );
}
