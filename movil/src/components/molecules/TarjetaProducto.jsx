// Tarjeta del catálogo: imagen, título, precio, favorito y botón Detalle.
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { enOferta, useTienda } from '../../datos/tienda';
import { COLORES, FUENTES } from '../../tema';
import { formatoCLP } from '../../utiles';
import BotonIcono from '../atoms/BotonIcono';
import ImagenProducto from '../atoms/ImagenProducto';

export default function TarjetaProducto({ item }) {
  const { favoritos, alternarFavorito } = useTienda();
  const favorito = favoritos.includes(item.id);
  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.arriba}>
        <ImagenProducto item={item} tamano={62} />
        <View style={estilos.textos}>
          <BotonIcono
            nombre={favorito ? 'corazonLleno' : 'corazon'} tamano={20}
            color={favorito ? COLORES.rojo : COLORES.negro} style={{ alignSelf: 'flex-end' }}
            etiqueta={`${favorito ? 'Quitar de' : 'Agregar a'} favoritos: ${item.titulo}`}
            onPress={() => alternarFavorito(item.id)}
          />
          <Text numberOfLines={3} style={estilos.titulo}>{item.titulo}</Text>
        </View>
      </View>
      <View style={estilos.abajo}>
        <View style={{ flex: 1 }}>
          {enOferta(item) && <Text style={estilos.anterior} accessibilityLabel={`Antes ${formatoCLP(item.precioAnterior)}`}>{formatoCLP(item.precioAnterior)}</Text>}
          <Text style={estilos.precio} numberOfLines={1} adjustsFontSizeToFit>{formatoCLP(item.precioNum)}</Text>
        </View>
        <Pressable
          style={estilos.detalle} hitSlop={10} accessibilityRole="button"
          accessibilityLabel={`Ver detalle: ${item.titulo}`}
          onPress={() => router.push({ pathname: '/producto/[id]', params: { id: String(item.id) } })}
        >
          <Text style={estilos.detalleTexto}>Detalle</Text>
        </Pressable>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    flex: 1, maxWidth: '48.5%', backgroundColor: COLORES.tarjeta, borderWidth: 2, borderRadius: 10,
    padding: 8, gap: 10, justifyContent: 'space-between',
  },
  arriba: { flexDirection: 'row', gap: 8 },
  textos: { flex: 1, gap: 2 },
  titulo: { fontFamily: FUENTES.seminegrita, fontSize: 12, lineHeight: 15 },
  abajo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  anterior: { fontFamily: FUENTES.normal, fontSize: 12, color: COLORES.textoSuave, textDecorationLine: 'line-through' },
  precio: { fontFamily: FUENTES.normal, fontSize: 15 },
  detalle: { backgroundColor: COLORES.verde, paddingHorizontal: 10, paddingVertical: 5 },
  detalleTexto: { fontFamily: FUENTES.media, fontSize: 12 },
});
