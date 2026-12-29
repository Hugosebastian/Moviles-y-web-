// Recuadro naranja con el resumen de una cotización ya solicitada y su PDF.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { cotizacionPdf } from '../../documentos';
import { COLORES, FUENTES } from '../../tema';
import { fechaLocal, formatoCLP } from '../../utiles';
import Aviso from '../atoms/Aviso';
import AppButton from '../atoms/Button';
import Fila from '../atoms/Fila';

export default function ResumenCotizacion({ cotizacion }) {
  const [error, setError] = useState('');
  const total = cotizacion.lineas.reduce((s, l) => s + l.precioNum * l.cantidad, 0);

  const descargar = async () => {
    setError('');
    try {
      await cotizacionPdf(cotizacion);
    } catch {
      setError('No se pudo crear el PDF. Inténtalo otra vez.');
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={estilos.caja}>
        <Text style={estilos.titulo}>Resumen de cotización N° {cotizacion.id}</Text>
        <Fila nombre="Fecha de emisión" valor={fechaLocal(cotizacion.emision)} />
        <Fila nombre="Fecha de expiración" valor={fechaLocal(cotizacion.expiracion)} />
        {cotizacion.lineas.map(l => (
          <Fila key={l.id} nombre={`${l.cantidad} × ${l.titulo}`} valor={formatoCLP(l.precioNum * l.cantidad)} />
        ))}
        <Fila destacada nombre="Total" valor={formatoCLP(total)} />
      </View>
      <Aviso texto={error} />
      <AppButton label="Descargar PDF" onPress={descargar} style={{ borderRadius: 10 }} />
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { backgroundColor: COLORES.naranja, borderRadius: 10, padding: 14, gap: 8 },
  titulo: { fontFamily: FUENTES.seminegrita, fontSize: 15 },
});
