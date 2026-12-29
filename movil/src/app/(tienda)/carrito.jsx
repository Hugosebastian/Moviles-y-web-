// Pantalla /carrito: cantidades y resumen de compra.
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Marco from '../../components/templates/Marco';
import AppButton from '../../components/atoms/Button';
import BotonIcono from '../../components/atoms/BotonIcono';
import ImagenProducto from '../../components/atoms/ImagenProducto';
import { maximo, useTienda } from '../../datos/tienda';
import { COLORES, FUENTES } from '../../tema';
import { formatoCLP } from '../../utiles';

const Fila = ({ nombre, valor }) => (
  <View style={estilos.fila}><Text style={estilos.texto}>{nombre}</Text><Text style={estilos.texto}>{valor}</Text></View>
);

export default function Carrito() {
  const { publicaciones, carrito, cambiarCantidad } = useTienda();
  const lineas = carrito.flatMap(({ id, cantidad }) => {
    const item = publicaciones.find(p => p.id === id);
    return item ? [{ item, cantidad }] : [];
  });

  if (!lineas.length) {
    return (
      <Marco>
        <Text style={estilos.titulo} accessibilityRole="header">Todos los productos</Text>
        <Text style={[estilos.texto, { textAlign: 'center' }]}>Tu carrito está vacío.</Text>
        <AppButton label="Ver productos" onPress={() => router.navigate('/inicio')} style={{ alignSelf: 'center' }} />
      </Marco>
    );
  }

  const unidades = lineas.reduce((s, l) => s + l.cantidad, 0);
  const subtotal = lineas.reduce((s, l) => s + l.item.precioNum * l.cantidad, 0);
  const iva = Math.round(subtotal * 0.19); // Igual que el sitio web y el diseño: se suma al precio.

  return (
    <Marco>
      <Text style={estilos.titulo} accessibilityRole="header">Todos los productos</Text>
      {lineas.map(({ item, cantidad }) => (
        <View key={item.id} style={estilos.linea}>
          <ImagenProducto item={item} tamano={62} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={estilos.nombre} numberOfLines={2}>{item.titulo}</Text>
            {item.empresaNombre ? <Text style={estilos.empresa}>{item.empresaNombre}</Text> : null}
            <View style={estilos.cantidad}>
              <BotonIcono nombre="menos" tamano={16} etiqueta={`Quitar uno: ${item.titulo}`} onPress={() => cambiarCantidad(item, cantidad - 1)} />
              <Text style={{ fontFamily: FUENTES.normal, fontSize: 16 }}>{cantidad}</Text>
              <BotonIcono nombre="mas" tamano={20} etiqueta={`Agregar uno: ${item.titulo}`} disabled={cantidad >= maximo(item)} onPress={() => cambiarCantidad(item, cantidad + 1)} />
            </View>
          </View>
          <View style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <Text style={estilos.texto}>{formatoCLP(item.precioNum * cantidad)}</Text>
            <BotonIcono nombre="basura" tamano={22} etiqueta={`Eliminar del carrito: ${item.titulo}`} onPress={() => cambiarCantidad(item, 0)} />
          </View>
        </View>
      ))}
      <View style={estilos.resumen}>
        <Text style={estilos.titulo}>Resumen de compra</Text>
        <View style={estilos.divisor} />
        <Fila nombre={`Productos (${unidades})`} valor={formatoCLP(subtotal)} />
        <Fila nombre="IVA (19%)" valor={formatoCLP(iva)} />
        <Fila nombre="Costo envío" valor="Por definir" />
        <View style={estilos.divisor} />
        <Fila nombre="Total sin envío" valor={formatoCLP(subtotal + iva)} />
        <AppButton label="COMPRAR" color={COLORES.azul} disabled style={{ alignSelf: 'center', minWidth: 155, borderRadius: 50 }} />
        <Text style={[estilos.empresa, { textAlign: 'center' }]}>La compra se activará cuando la API permita crear pedidos.</Text>
      </View>
    </Marco>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: FUENTES.normal, fontSize: 16, textAlign: 'center' },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
  linea: { flexDirection: 'row', gap: 10, borderWidth: 2, borderRadius: 10, padding: 8 },
  nombre: { fontFamily: FUENTES.normal, fontSize: 13 },
  empresa: { fontFamily: FUENTES.normal, fontSize: 12, color: COLORES.textoSuave },
  cantidad: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: 96, height: 30,
    paddingHorizontal: 8, backgroundColor: COLORES.separador,
  },
  resumen: { backgroundColor: COLORES.tarjeta, borderWidth: 2, borderColor: COLORES.azul, borderRadius: 10, padding: 16, gap: 12 },
  divisor: { height: 1, backgroundColor: COLORES.negro, marginHorizontal: -16 },
  fila: { flexDirection: 'row', justifyContent: 'space-between' },
});
