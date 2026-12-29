// Pantalla /carrito: cantidades, despacho, medio de pago y compra (simulada: no cobra nada).
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Marco from '../../components/templates/Marco';
import Aviso from '../../components/atoms/Aviso';
import AppButton from '../../components/atoms/Button';
import BotonIcono from '../../components/atoms/BotonIcono';
import Fila from '../../components/atoms/Fila';
import ImagenProducto from '../../components/atoms/ImagenProducto';
import Selector from '../../components/atoms/Selector';
import { api, HAY_COMPRAS } from '../../datos/api';
import { calcularTotales, MEDIOS_PAGO, REGIONES } from '../../datos/calculos';
import { useSesion } from '../../datos/sesion';
import { maximo, useTienda } from '../../datos/tienda';
import { COLORES, FUENTES } from '../../tema';
import { formatoCLP } from '../../utiles';

export default function Carrito() {
  const { lineas, cambiarCantidad, vaciarCarrito, recargar } = useTienda();
  const { conToken } = useSesion();
  const [region, setRegion] = useState(null);
  const [medioPago, setMedioPago] = useState('Debito');
  const [error, setError] = useState('');
  const [comprando, setComprando] = useState(false);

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
  const totales = calcularTotales(lineas.map(l => ({ ...l.item, cantidad: l.cantidad })), region);
  const faltaRegion = totales.conDespacho && !region;

  const comprar = async () => {
    if (comprando) return;
    if (faltaRegion) return setError('Elige la ubicación de despacho.');
    setError('');
    setComprando(true);
    try {
      const { id } = await conToken(t => api.crearPedido(t, {
        lineas: lineas.map(l => ({ id: l.item.id, cantidad: l.cantidad })), region, medioPago,
      }));
      vaciarCarrito();
      recargar(); // El stock cambió.
      router.replace({ pathname: '/compra/[id]', params: { id: String(id), nueva: '1' } });
    } catch (e) {
      setError(e.message);
      setComprando(false);
    }
  };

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
        <Fila nombre={`Productos (${unidades})`} valor={formatoCLP(totales.subtotal)} />
        <Fila nombre="IVA (19%)" valor={formatoCLP(totales.iva)} />
        {HAY_COMPRAS && totales.conDespacho && (
          <Selector
            etiqueta="Elige ubicación de despacho" valor={region} onCambio={v => { setRegion(v); setError(''); }}
            opciones={REGIONES.map(r => ({ valor: r.nombre, texto: r.nombre }))}
          />
        )}
        <Fila nombre="Costo envío" valor={faltaRegion ? 'Por definir' : formatoCLP(totales.envio)} />
        <View style={estilos.divisor} />
        <Fila destacada nombre={faltaRegion ? 'Total sin envío' : 'Total'} valor={formatoCLP(totales.total)} />
        {HAY_COMPRAS && <Selector etiqueta="Seleccionar medio de pago" opciones={MEDIOS_PAGO} valor={medioPago} onCambio={setMedioPago} />}
        <Aviso texto={error} />
        <AppButton
          label="COMPRAR" color={COLORES.azul} disabled={!HAY_COMPRAS} loading={comprando} onPress={comprar}
          style={{ alignSelf: 'center', minWidth: 155, borderRadius: 50 }}
        />
        {HAY_COMPRAS && <AppButton label="Pedir cotización" color={COLORES.blanco} style={{ alignSelf: 'center', borderWidth: 2 }} onPress={() => router.push('/cotizacion')} />}
        <Text style={[estilos.empresa, { textAlign: 'center' }]}>
          {HAY_COMPRAS ? 'Compra de prueba: no se cobra dinero ni se piden datos de tarjeta.'
            : 'La compra se activará cuando la API permita crear pedidos.'}
        </Text>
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
});
