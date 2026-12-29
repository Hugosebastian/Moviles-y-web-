import { StyleSheet, View } from 'react-native';
import { HelperText, RadioButton, Text } from 'react-native-paper';
import { COLORES, FUENTES } from '../../tema';

// Lista de opciones con círculos, como en el diseño. opciones: [{ valor, texto }]
export default function Opciones({ etiqueta, opciones, valor, onCambio, error }) {
  return (
    <View>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <RadioButton.Group value={valor} onValueChange={onCambio}>
        <View style={estilos.lista}>
          {opciones.map(o => (
            <RadioButton.Item
              key={o.valor} value={o.valor} label={o.texto} mode="android" position="leading"
              color={COLORES.naranja} uncheckedColor={COLORES.naranja} style={estilos.opcion} labelStyle={estilos.texto}
            />
          ))}
        </View>
      </RadioButton.Group>
      {error ? <HelperText type="error" padding="none">{error}</HelperText> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  etiqueta: { fontFamily: FUENTES.seminegrita, fontSize: 15 },
  lista: { flexDirection: 'row', flexWrap: 'wrap' },
  opcion: { paddingVertical: 0, paddingHorizontal: 0, minHeight: 44, marginRight: 14 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14, textAlign: 'left' },
});
