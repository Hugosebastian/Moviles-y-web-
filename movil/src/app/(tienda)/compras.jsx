// Pantalla /compras: una tarjeta por cada producto comprado, como en el diseño.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Marco from '../../components/templates/Marco';
import Aviso from '../../components/atoms/Aviso';
import AppButton from '../../components/atoms/Button';
import BotonIcono from '../../components/atoms/BotonIcono';
import ImagenProducto from '../../components/atoms/ImagenProducto';
import Titulo from '../../components/atoms/Titulo';
import Espera from '../../components/molecules/Espera';
import { api } from '../../datos/api';
import { ESTADOS } from '../../datos/estados';
import { useSesion } from '../../datos/sesion';
import { maximo, useTienda } from '../../datos/tienda';
import { COLORES, FUENTES } from '../../tema';
import { useConsulta } from '../../useConsulta';
import { fechaLocal } from '../../utiles';

export default function MisCompras() {
  const { conToken } = useSesion();
  const { publicaciones, carrito, cambiarCantidad } = useTienda();
  const { datos: compras, error, recargar } = useConsulta(api.pedidos);
  const [calificando, setCalificando] = useState(null); // clave de la tarjeta abierta
  const [aviso, setAviso] = useState(null);

  const calificar = async (compra, linea, nota) => {
    try {
      await conToken(t => api.calificar(t, compra.id, linea.idPublicacion, nota));
      setCalificando(null);
      await recargar();
    } catch (e) {
      setAviso(e.message);
    }
  };

  const volverAComprar = linea => {
    const item = publicaciones.find(p => p.id === linea.idPublicacion);
    if (!item || !maximo(item)) return setAviso(`"${linea.titulo}" ya no está disponible.`);
    cambiarCantidad(item, (carrito.find(x => x.id === item.id)?.cantidad ?? 0) + 1);
    router.navigate('/carrito');
  };

  if (!compras || error) return <Marco><Titulo>Mis compras</Titulo><Espera error={error} onReintentar={recargar} /></Marco>;

  return (
    <Marco>
      <Titulo>Mis compras</Titulo>
      <Aviso texto={aviso} />
      {!compras.length && <Text style={{ textAlign: 'center' }}>Todavía no compras nada.</Text>}
      {compras.flatMap(compra => compra.lineas.map(linea => {
        const clave = `${compra.id}-${linea.idPublicacion}`;
        const estado = ESTADOS[linea.estado];
        const recibido = linea.estado === 'Completado';
        const enCamino = ['Pendiente', 'Enviado'].includes(linea.estado);
        const verCompra = () => router.push({ pathname: '/compra/[id]', params: { id: String(compra.id) } });
        return (
          <View key={clave} style={estilos.tarjeta}>
            <Text style={estilos.texto}>{fechaLocal(compra.fecha)}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ImagenProducto item={linea} tamano={62} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[estilos.texto, { color: estado.color, fontFamily: FUENTES.seminegrita }]}>{estado.comprador}</Text>
                {enCamino && linea.tipo === 'producto' && <Text style={estilos.texto}>Llega aproximadamente el {fechaLocal(compra.llegada)}</Text>}
                <Text style={estilos.texto}>{linea.titulo}{linea.cantidad > 1 ? ` (${linea.cantidad})` : ''}</Text>
                {linea.nota > 0 && <Text style={estilos.texto}>Tu calificación: {linea.nota} de 5</Text>}
              </View>
            </View>
            {calificando === clave && (
              <View style={estilos.estrellas}>
                {[1, 2, 3, 4, 5].map(n => (
                  <BotonIcono
                    key={n} nombre={n <= linea.nota ? 'estrellaLlena' : 'estrella'} tamano={34} color={COLORES.naranja}
                    etiqueta={`${n} de 5 estrellas`} onPress={() => calificar(compra, linea, n)}
                  />
                ))}
              </View>
            )}
            <View style={estilos.botones}>
              {recibido ? (
                <>
                  <AppButton compacto label="Ver compra" color={COLORES.verde} style={estilos.boton} onPress={verCompra} />
                  <AppButton compacto label="Calificar" color={COLORES.blanco} style={estilos.boton} onPress={() => setCalificando(calificando === clave ? null : clave)} />
                  <AppButton compacto label="Volver a comprar" style={estilos.boton} onPress={() => volverAComprar(linea)} />
                </>
              ) : (
                <>
                  <AppButton compacto label="Ver producto" color={COLORES.verde} style={estilos.boton} onPress={() => router.push({ pathname: '/producto/[id]', params: { id: String(linea.idPublicacion) } })} />
                  <AppButton compacto label="Seguimiento" color={COLORES.blanco} style={estilos.boton} onPress={verCompra} />
                </>
              )}
            </View>
          </View>
        );
      }))}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { borderWidth: 2, borderRadius: 10, padding: 10, gap: 10 },
  texto: { fontFamily: FUENTES.normal, fontSize: 13 },
  botones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  boton: { flexGrow: 1, borderWidth: 1, borderColor: COLORES.naranja, borderRadius: 12 },
  estrellas: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
});
