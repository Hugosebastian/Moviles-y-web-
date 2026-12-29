// Pantalla /compra/:id: resultado del pago, seguimiento y comprobante en PDF.
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import Marco from '../../../components/templates/Marco';
import Aviso from '../../../components/atoms/Aviso';
import AppButton from '../../../components/atoms/Button';
import Fila from '../../../components/atoms/Fila';
import ImagenProducto from '../../../components/atoms/ImagenProducto';
import Titulo from '../../../components/atoms/Titulo';
import Espera from '../../../components/molecules/Espera';
import { api } from '../../../datos/api';
import { MEDIOS_PAGO } from '../../../datos/calculos';
import { ESTADOS } from '../../../datos/estados';
import { comprobantePdf } from '../../../documentos';
import { COLORES, FUENTES } from '../../../tema';
import { useConsulta } from '../../../useConsulta';
import { fechaLocal, formatoCLP } from '../../../utiles';

export default function Compra() {
  const { id, nueva } = useLocalSearchParams();
  const { datos: compra, error, recargar } = useConsulta(useCallback(t => api.pedido(t, id), [id]));
  const [fallo, setFallo] = useState('');

  const descargar = async () => {
    setFallo('');
    try {
      await comprobantePdf(compra);
    } catch {
      setFallo('No se pudo crear el PDF. Inténtalo otra vez.');
    }
  };

  if (!compra || error) return <Marco><Espera error={error} onReintentar={recargar} /></Marco>;

  return (
    <Marco>
      {nueva ? (
        <>
          <Text style={estilos.pagado} accessibilityRole="header">PAGO REALIZADO CORRECTAMENTE</Text>
          <Text style={[estilos.texto, { textAlign: 'center' }]}>Pago de prueba: no se cobró dinero.</Text>
        </>
      ) : <Titulo>Compra N° {compra.id}</Titulo>}
      {compra.lineas.map(l => (
        <View key={l.idPublicacion} style={estilos.linea}>
          <ImagenProducto item={l} tamano={62} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[estilos.texto, { fontFamily: FUENTES.seminegrita }]}>{l.titulo}</Text>
            <Text style={estilos.texto}>{l.cantidad} × {formatoCLP(l.precioNum)}</Text>
            <Text style={[estilos.texto, { color: ESTADOS[l.estado].color }]}>{ESTADOS[l.estado].comprador}</Text>
          </View>
        </View>
      ))}
      <View style={estilos.seguimiento}>
        <Text style={estilos.texto}>Número de seguimiento</Text>
        <Text selectable style={{ fontFamily: FUENTES.seminegrita, fontSize: 18 }}>{compra.seguimiento}</Text>
      </View>
      <Fila nombre="Fecha" valor={fechaLocal(compra.fecha)} />
      {compra.conDespacho && <Fila nombre="Despacho" valor={compra.region} />}
      <Fila nombre="Medio de pago" valor={MEDIOS_PAGO.find(m => m.valor === compra.medioPago)?.texto} />
      <Fila nombre="Productos" valor={formatoCLP(compra.subtotal)} />
      <Fila nombre="IVA (19%)" valor={formatoCLP(compra.iva)} />
      <Fila nombre="Costo envío" valor={formatoCLP(compra.envio)} />
      <Fila destacada nombre="Total" valor={formatoCLP(compra.total)} />
      <Aviso texto={fallo} />
      <AppButton label="Descargar comprobante" onPress={descargar} />
      <AppButton label="Ir a mis compras" color={COLORES.blanco} style={{ borderWidth: 2 }} onPress={() => router.navigate('/compras')} />
    </Marco>
  );
}

const estilos = StyleSheet.create({
  pagado: { fontFamily: FUENTES.seminegrita, fontSize: 16, textAlign: 'center', backgroundColor: COLORES.verde, borderRadius: 10, padding: 14 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
  linea: { flexDirection: 'row', gap: 10, borderWidth: 2, borderRadius: 10, padding: 8 },
  seguimiento: { backgroundColor: COLORES.tarjeta, borderRadius: 10, padding: 12, gap: 4, alignItems: 'center' },
});
