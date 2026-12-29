// Pantalla /cotizacion: cotiza una publicación (?id=) o todo el carrito.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import Marco from '../../components/templates/Marco';
import Aviso from '../../components/atoms/Aviso';
import AppButton from '../../components/atoms/Button';
import BotonIcono from '../../components/atoms/BotonIcono';
import Titulo from '../../components/atoms/Titulo';
import ResumenCotizacion from '../../components/molecules/ResumenCotizacion';
import { api } from '../../datos/api';
import { useSesion } from '../../datos/sesion';
import { useTienda } from '../../datos/tienda';
import { COLORES, FUENTES } from '../../tema';
import { formatoCLP } from '../../utiles';

export default function Cotizacion() {
  const { id } = useLocalSearchParams();
  const { conToken } = useSesion();
  const { publicaciones, lineas } = useTienda();
  // Cotizar no reserva stock: aquí las cantidades no dependen del carrito.
  const [items, setItems] = useState(() => (id
    ? publicaciones.filter(p => String(p.id) === id).map(item => ({ item, cantidad: 1 }))
    : lineas
  ).map(({ item, cantidad }) => ({ id: item.id, titulo: item.titulo, precioNum: item.precioNum, cantidad, elegido: true })));
  const [creada, setCreada] = useState(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (clave, cambios) => setItems(lista => lista.map(x => (x.id === clave ? { ...x, ...cambios } : x)));
  const elegidos = items.filter(x => x.elegido);
  const total = elegidos.reduce((s, x) => s + x.precioNum * x.cantidad, 0);

  const solicitar = async () => {
    if (enviando) return;
    if (!elegidos.length) return setError('Selecciona al menos un producto.');
    setError('');
    setEnviando(true);
    try {
      setCreada(await conToken(t => api.crearCotizacion(t, elegidos.map(x => ({ id: x.id, cantidad: x.cantidad })))));
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  };

  if (creada) {
    return (
      <Marco>
        <Aviso tipo="exito" texto={`Cotización N° ${creada.id} solicitada.`} />
        <ResumenCotizacion cotizacion={creada} />
        <AppButton label="Ver mis cotizaciones" color={COLORES.blanco} style={{ borderWidth: 2 }} onPress={() => router.replace('/cotizaciones')} />
      </Marco>
    );
  }

  return (
    <Marco>
      <Titulo>Solicitud de cotización</Titulo>
      {!items.length && <Text style={{ textAlign: 'center' }}>No hay productos para cotizar.</Text>}
      {items.length > 0 && (
        <View style={estilos.caja}>
          <Text style={estilos.negrita}>Productos seleccionados</Text>
          {items.map(x => (
            <View key={x.id} style={estilos.item}>
              <BotonIcono
                nombre={x.elegido ? 'casillaMarcada' : 'casilla'} etiqueta={`${x.elegido ? 'Quitar' : 'Seleccionar'}: ${x.titulo}`}
                onPress={() => cambiar(x.id, { elegido: !x.elegido })}
              />
              <View style={{ flex: 1 }}>
                <Text style={estilos.negrita}>{x.titulo}</Text>
                <Text style={estilos.negrita}>{formatoCLP(x.precioNum)}</Text>
              </View>
              <BotonIcono nombre="menos" tamano={16} etiqueta={`Quitar uno: ${x.titulo}`} disabled={x.cantidad <= 1} onPress={() => cambiar(x.id, { cantidad: x.cantidad - 1 })} />
              <Text style={estilos.negrita}>{x.cantidad}</Text>
              <BotonIcono nombre="mas" tamano={20} etiqueta={`Agregar uno: ${x.titulo}`} disabled={x.cantidad >= 999} onPress={() => cambiar(x.id, { cantidad: x.cantidad + 1 })} />
            </View>
          ))}
          <View style={[estilos.item, { justifyContent: 'space-between' }]}>
            <Text style={estilos.negrita}>Total (productos: {elegidos.length})</Text>
            <Text style={estilos.negrita}>{formatoCLP(total)}</Text>
          </View>
        </View>
      )}
      <Text style={estilos.nota}>El total no incluye IVA ni envío. La cotización dura 30 días.</Text>
      <Aviso texto={error} />
      <AppButton label="Solicitar cotización" disabled={!items.length} loading={enviando} onPress={solicitar} style={{ borderRadius: 10 }} />
      <AppButton label="Cancelar" color={COLORES.blanco} style={{ borderWidth: 2, borderRadius: 10 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/inicio'))} />
    </Marco>
  );
}

const estilos = StyleSheet.create({
  caja: { backgroundColor: COLORES.naranja, borderRadius: 10, padding: 12, gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, paddingTop: 10 },
  negrita: { fontFamily: FUENTES.seminegrita, fontSize: 14 },
  nota: { fontFamily: FUENTES.normal, fontSize: 13, textAlign: 'center' },
});
