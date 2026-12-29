import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Dialog, Portal, Text } from 'react-native-paper';
import { esServicio } from '../../datos/tienda';
import { COLORES, FUENTES } from '../../tema';
import { useFormulario } from '../../useFormulario';
import { soloDigitos } from '../../utiles';
import Aviso from '../atoms/Aviso';
import AppButton from '../atoms/Button';
import Campo from '../atoms/Campo';
import Icono from '../atoms/Icono';

// Tarjeta de "Productos/Servicios publicados": cambia stock y precio, o elimina.
export default function EditorPublicacion({ item, numero, onGuardar, onEliminar }) {
  const conStock = !esServicio(item);
  const { datos, campo, revisar } = useFormulario({
    precio: String(Math.round(item.precioNum)), stock: String(item.stock ?? 0),
  });
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [preguntar, setPreguntar] = useState(false);

  const ejecutar = async (accion, exito) => {
    if (ocupado) return;
    setAviso(null);
    setOcupado(true);
    try {
      await accion();
      if (exito) setAviso({ tipo: 'exito', texto: exito });
    } catch (e) {
      setAviso({ texto: e.message });
    } finally {
      setOcupado(false);
    }
  };

  const confirmar = () => {
    const errores = {};
    if (!(Number(datos.precio) > 0)) errores.precio = 'Escribe el precio en pesos.';
    if (conStock && !datos.stock) errores.stock = 'Escribe el stock.';
    if (!revisar(errores)) return;
    ejecutar(
      () => onGuardar({ precio: Number(datos.precio), ...(conStock ? { stock: Number(datos.stock) } : {}) }),
      'Cambios guardados.');
  };

  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.cabecera}>
        <Text style={estilos.texto}>{String(numero).padStart(2, '0')}</Text>
        <Text style={estilos.nombre}>{item.titulo}</Text>
      </View>
      {conStock && (
        <Campo etiqueta="Stock disponible" keyboardType="number-pad" derecha={<Icono nombre="lapiz" />} {...campo('stock', t => soloDigitos(t, 6))} />
      )}
      <Campo etiqueta="Precio" keyboardType="number-pad" derecha={<Icono nombre="lapiz" />} {...campo('precio', t => soloDigitos(t, 9))} />
      <Aviso {...aviso} />
      <View style={estilos.botones}>
        <AppButton label="Eliminar" color="#ff383c" disabled={ocupado} onPress={() => setPreguntar(true)} style={estilos.boton} />
        <AppButton label="Confirmar" color={COLORES.verde} disabled={ocupado} onPress={confirmar} style={estilos.boton} />
      </View>
      <Portal>
        <Dialog visible={preguntar} onDismiss={() => setPreguntar(false)} style={{ backgroundColor: COLORES.blanco }}>
          <Dialog.Title>¿Eliminar publicación?</Dialog.Title>
          <Dialog.Content><Text style={estilos.texto}>{item.titulo} dejará de verse en el catálogo.</Text></Dialog.Content>
          <Dialog.Actions>
            <AppButton label="Cancelar" color={COLORES.blanco} onPress={() => setPreguntar(false)} />
            <AppButton label="Sí, eliminar" color="#ff383c" onPress={() => { setPreguntar(false); ejecutar(onEliminar); }} />
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { borderWidth: 2, borderColor: COLORES.naranja, borderRadius: 10, padding: 12, gap: 12 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nombre: { flex: 1, backgroundColor: '#d9d9d9', borderRadius: 10, padding: 10, textAlign: 'center', fontFamily: FUENTES.media, fontSize: 14 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
  botones: { flexDirection: 'row', gap: 12 },
  boton: { flex: 1, borderWidth: 2, borderRadius: 10 },
});
