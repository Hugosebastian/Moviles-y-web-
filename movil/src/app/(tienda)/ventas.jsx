// Pantalla /ventas: lo que otras personas compraron en mi empresa. Permite avanzar el estado.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Marco from '../../components/templates/Marco';
import Aviso from '../../components/atoms/Aviso';
import AppButton from '../../components/atoms/Button';
import Fila from '../../components/atoms/Fila';
import Titulo from '../../components/atoms/Titulo';
import Confirmacion from '../../components/molecules/Confirmacion';
import Espera from '../../components/molecules/Espera';
import { api } from '../../datos/api';
import { ESTADOS } from '../../datos/estados';
import { useSesion } from '../../datos/sesion';
import { useTienda } from '../../datos/tienda';
import { COLORES, FUENTES } from '../../tema';
import { useConsulta } from '../../useConsulta';
import { fechaLocal, formatoCLP } from '../../utiles';

export default function MisVentas() {
  const { conToken } = useSesion();
  const { recargar: recargarCatalogo } = useTienda();
  const { datos: ventas, error, recargar } = useConsulta(api.ventas);
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [cancelar, setCancelar] = useState(null); // venta que se quiere cancelar

  const cambiar = async (venta, estado) => {
    setAviso('');
    setOcupado(true);
    try {
      await conToken(t => api.cambiarEstadoVenta(t, venta.idPedido, venta.idPublicacion, estado));
      if (estado === 'Cancelado') recargarCatalogo(); // El stock vuelve a la publicación.
      await recargar();
    } catch (e) {
      setAviso(e.message);
    } finally {
      setOcupado(false);
    }
  };

  const publicaciones = (
    <AppButton label="Ver mis publicaciones" color={COLORES.blanco} style={{ borderWidth: 2 }} onPress={() => router.navigate('/publicaciones')} />
  );
  if (!ventas || error) {
    return <Marco><Titulo>Mis ventas</Titulo><Espera error={error} onReintentar={recargar} />{publicaciones}</Marco>;
  }

  return (
    <Marco>
      <Titulo>Mis ventas</Titulo>
      <Aviso texto={aviso} />
      {!ventas.length && <Text style={{ textAlign: 'center' }}>Todavía no tienes ventas.</Text>}
      {ventas.map(v => {
        const { color, siguiente, accion } = ESTADOS[v.estado];
        return (
          <View key={`${v.idPedido}-${v.idPublicacion}`} style={estilos.tarjeta}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={estilos.titulo}>Venta N° {v.idPedido}</Text>
              <Text style={[estilos.titulo, { color }]}>{v.estado}</Text>
            </View>
            <Fila nombre="Fecha" valor={fechaLocal(v.fecha)} />
            <Fila nombre="Producto" valor={`${v.cantidad} × ${v.titulo}`} />
            <Fila nombre="Comprador" valor={v.compradorNombre} />
            {v.tipo === 'producto' && <Fila nombre="Despacho" valor={v.region} />}
            <Fila destacada nombre="Total sin IVA ni envío" valor={formatoCLP(v.total)} />
            {siguiente && <AppButton label={accion} color={COLORES.verde} disabled={ocupado} style={estilos.boton} onPress={() => cambiar(v, siguiente)} />}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <AppButton
                label="Escribir" color={COLORES.blanco} style={[estilos.boton, { flex: 1 }]}
                onPress={() => router.push({ pathname: '/chat/[id]', params: { id: `${v.idPublicacion}_${v.compradorRun}` } })}
              />
              {v.estado === 'Pendiente' && (
                <AppButton label="Cancelar" color={COLORES.blanco} disabled={ocupado} style={[estilos.boton, { flex: 1 }]} onPress={() => setCancelar(v)} />
              )}
            </View>
          </View>
        );
      })}
      {publicaciones}
      <Confirmacion
        visible={Boolean(cancelar)} titulo="¿Cancelar esta venta?" accion="Sí, cancelar"
        texto="La persona que compró verá la compra como cancelada y el stock volverá a tu publicación."
        onCerrar={() => setCancelar(null)} onConfirmar={() => cambiar(cancelar, 'Cancelado')}
      />
    </Marco>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { borderWidth: 2, borderRadius: 10, padding: 12, gap: 8 },
  titulo: { fontFamily: FUENTES.seminegrita, fontSize: 14 },
  boton: { borderWidth: 1, borderColor: COLORES.naranja, borderRadius: 12 },
});
