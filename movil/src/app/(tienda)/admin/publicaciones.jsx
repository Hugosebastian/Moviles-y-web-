// Pantalla /admin/publicaciones?tipo=producto|servicio: edita precio y stock o elimina
// cualquier publicación con PATCH y DELETE /api/admin/publicaciones/:id.
import { useState } from 'react';
import { Text } from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import MarcoAdmin from '../../../components/templates/MarcoAdmin';
import AppButton from '../../../components/atoms/Button';
import Campo from '../../../components/atoms/Campo';
import EditorPublicacion from '../../../components/molecules/EditorPublicacion';
import Espera from '../../../components/molecules/Espera';
import { api } from '../../../datos/api';
import { useSesion } from '../../../datos/sesion';
import { useTienda } from '../../../datos/tienda';
import { useConsulta } from '../../../useConsulta';
import { normalizar } from '../../../utiles';

const PAGINA = 20;

export default function AdminPublicaciones() {
  const { tipo } = useLocalSearchParams();
  const { conToken } = useSesion();
  const { recargar: recargarCatalogo } = useTienda();
  const { datos, error, recargar } = useConsulta(api.adminResumen);
  const [filtro, setFiltro] = useState('');
  const [limite, setLimite] = useState(PAGINA);
  const titulo = tipo === 'servicio' ? 'Gestionar servicios' : 'Gestionar productos';

  const enviar = async accion => {
    await conToken(accion);
    recargarCatalogo();
    await recargar();
  };

  if (!datos || error) return <MarcoAdmin titulo={titulo}><Espera error={error} onReintentar={recargar} /></MarcoAdmin>;
  const visibles = datos.publicaciones.filter(p => p.tipo === tipo
    && normalizar(`${p.titulo} ${p.empresaNombre ?? ''}`).includes(normalizar(filtro)));

  return (
    <MarcoAdmin titulo={titulo}>
      <Campo etiqueta="Buscar publicación" placeholder="Nombre o empresa" value={filtro} onChangeText={setFiltro} autoCorrect={false} />
      {!visibles.length && <Text>No encontramos publicaciones.</Text>}
      {visibles.slice(0, limite).map((item, i) => (
        <EditorPublicacion
          key={item.id} item={item} numero={i + 1}
          // La API pide todos los campos, aunque solo cambien el precio o el stock.
          onGuardar={({ precio, stock = 0 }) => enviar(t => api.adminEditarPublicacion(t, item.id, {
            titulo: item.titulo, categoria: item.categoria, precioNum: precio, stock,
          }))}
          onEliminar={() => enviar(t => api.adminEliminarPublicacion(t, item.id))}
        />
      ))}
      {visibles.length > limite && <AppButton label="Ver más" onPress={() => setLimite(limite + PAGINA)} />}
    </MarcoAdmin>
  );
}
