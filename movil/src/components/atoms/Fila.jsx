// Una línea de un resumen: nombre a la izquierda y valor a la derecha.
import { View } from 'react-native';
import { Text } from 'react-native-paper';
import { FUENTES } from '../../tema';

export default function Fila({ nombre, valor, destacada }) {
  const estilo = { fontFamily: destacada ? FUENTES.seminegrita : FUENTES.normal, fontSize: 14 };
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={[estilo, { flexShrink: 1 }]}>{nombre}</Text>
      <Text style={[estilo, { flexShrink: 1, textAlign: 'right' }]}>{valor}</Text>
    </View>
  );
}
