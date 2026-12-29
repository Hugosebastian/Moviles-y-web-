// Pantalla /producto/:id: detalle. No permite agregar más unidades que el stock.
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import Marco from '../../../components/templates/Marco';
import AppButton from '../../../components/atoms/Button';
import BotonIcono from '../../../components/atoms/BotonIcono';
import ImagenProducto from '../../../components/atoms/ImagenProducto';
import { HAY_COMPRAS } from '../../../datos/api';
import { useSesion } from '../../../datos/sesion';
import { enOferta, esServicio, maximo, useTienda } from '../../../datos/tienda';
import { COLORES, FUENTES } from '../../../tema';
import { formatoCLP } from '../../../utiles';

export default function Detalle() {
  const { id } = useLocalSearchParams();
  const { publicaciones, cargando, favoritos, alternarFavorito, carrito, cambiarCantidad } = useTienda();
  const { sesion } = useSesion();
  const item = publicaciones.find(p => String(p.id) === id);

  if (!item) {
    return <Marco><Text style={estilos.texto}>{cargando ? 'Cargando...' : 'Esta publicación ya no está disponible.'}</Text></Marco>;
  }

  const propia = item.vendedorRun === sesion.usuario.run;
  const favorito = favoritos.includes(item.id);
  const enCarrito = carrito.find(x => x.id === item.id)?.cantidad ?? 0;
  const agotado = maximo(item) === 0;
  const alLimite = enCarrito >= maximo(item);

  return (
    <Marco>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <ImagenProducto item={item} tamano={124} />
        <View style={{ flex: 1, gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Text style={estilos.titulo} accessibilityRole="header">{item.titulo}</Text>
            <BotonIcono
              nombre={favorito ? 'corazonLleno' : 'corazon'} color={favorito ? COLORES.rojo : COLORES.negro}
              etiqueta={favorito ? 'Quitar de favoritos' : 'Agregar a favoritos'} onPress={() => alternarFavorito(item.id)}
            />
          </View>
          {enOferta(item) && <Text style={[estilos.texto, { textDecorationLine: 'line-through' }]}>{formatoCLP(item.precioAnterior)}</Text>}
          <Text style={estilos.precio}>{formatoCLP(item.precioNum)}</Text>
          {item.empresaNombre ? <Text style={estilos.texto}>{item.empresaNombre}</Text> : null}
          <Text style={estilos.texto}>
            {esServicio(item) ? 'Servicio' : agotado ? 'Sin stock' : `Stock disponible: ${item.stock}`}
          </Text>
        </View>
      </View>
      <Text style={estilos.seccion}>Descripción</Text>
      <View style={estilos.caja}>
        <Text style={estilos.texto}>{item.descripcion || 'El vendedor no agregó una descripción.'}</Text>
      </View>
      <View style={{ flex: 1, minHeight: 16 }} />
      {enCarrito > 0 && <Text style={[estilos.texto, { textAlign: 'center' }]}>En tu carrito: {enCarrito}</Text>}
      <AppButton
        label={propia ? 'Es tu publicación' : agotado ? 'Sin stock' : alLimite ? 'Ya está en tu carrito' : 'Agregar al carrito'} disabled={propia || alLimite}
        onPress={() => cambiarCantidad(item, enCarrito + 1)} style={estilos.boton}
      />
      {enCarrito > 0 && <AppButton label="Ver carrito" color={COLORES.blanco} style={estilos.boton} onPress={() => router.navigate('/carrito')} />}
      {HAY_COMPRAS && !propia && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <AppButton
            compacto label="Preguntar" color={COLORES.blanco} style={estilos.secundario}
            onPress={() => router.push({ pathname: '/chat/[id]', params: { id: `${item.id}_${sesion.usuario.run}` } })}
          />
          <AppButton
            compacto label="Cotizar" color={COLORES.blanco} style={estilos.secundario}
            onPress={() => router.push({ pathname: '/cotizacion', params: { id: String(item.id) } })}
          />
        </View>
      )}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  titulo: { flex: 1, fontFamily: FUENTES.negra, fontSize: 16 },
  precio: { fontFamily: FUENTES.normal, fontSize: 20 },
  seccion: { fontFamily: FUENTES.negra, fontSize: 15, marginTop: 4 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14, lineHeight: 20 },
  caja: { borderWidth: 2, borderColor: COLORES.naranja, borderRadius: 10, padding: 12 },
  secundario: { flex: 1, borderWidth: 2, borderRadius: 10 },
  boton: { alignSelf: 'center', minWidth: 190, borderWidth: 2, borderRadius: 10 },
});
