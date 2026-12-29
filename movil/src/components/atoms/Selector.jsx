// Lista desplegable. opciones: [{ valor, texto }]
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { COLORES, FUENTES } from '../../tema';
import Icono from './Icono';

export default function Selector({ etiqueta, opciones, valor, onCambio }) {
  const [abierto, setAbierto] = useState(false);
  const actual = opciones.find(o => o.valor === valor)?.texto;
  return (
    <View style={{ gap: 4 }}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <Pressable
        onPress={() => setAbierto(true)} style={estilos.caja} accessibilityRole="button"
        accessibilityLabel={`${etiqueta}: ${actual ?? 'sin elegir'}`}
      >
        <Text style={[estilos.texto, { flex: 1 }]}>{actual ?? 'Seleccionar'}</Text>
        <Icono nombre="abajo" />
      </Pressable>
      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <Pressable style={estilos.velo} onPress={() => setAbierto(false)} accessibilityLabel="Cerrar lista">
          <View style={estilos.lista}>
            <ScrollView>
              {opciones.map(o => (
                <Pressable
                  key={o.valor} style={estilos.opcion} accessibilityRole="button"
                  onPress={() => { onCambio(o.valor); setAbierto(false); }}
                >
                  <Text style={[estilos.texto, o.valor === valor && { fontFamily: FUENTES.negra }]}>{o.texto}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  etiqueta: { fontFamily: FUENTES.normal, fontSize: 14 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
  caja: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 12, borderWidth: 1, borderRadius: 10, backgroundColor: COLORES.blanco },
  velo: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.35)' },
  lista: { maxHeight: '75%', backgroundColor: COLORES.blanco, borderWidth: 2, borderRadius: 10 },
  opcion: { minHeight: 46, paddingHorizontal: 14, justifyContent: 'center' },
});
