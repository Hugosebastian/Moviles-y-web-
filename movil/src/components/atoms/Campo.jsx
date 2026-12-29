import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { HelperText, Text, TextInput } from 'react-native-paper';
import { COLORES, FUENTES } from '../../tema';
import Icono from './Icono';

// TextInput de Paper con la etiqueta arriba y el borde naranja del diseño.
export default function Campo({ etiqueta, error, secreto, derecha, editable = true, ...props }) {
  const [oculto, setOculto] = useState(true);
  return (
    <View style={{ gap: 4 }}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={estilos.fila}>
        <TextInput
          mode="outlined" dense accessibilityLabel={etiqueta} editable={editable} error={Boolean(error)}
          secureTextEntry={Boolean(secreto) && oculto} placeholderTextColor="#757575"
          textColor={editable ? COLORES.negro : COLORES.textoSuave}
          outlineColor={COLORES.naranja} activeOutlineColor={COLORES.naranja}
          outlineStyle={estilos.borde} style={estilos.campo} contentStyle={estilos.texto}
          right={secreto ? (
            <TextInput.Icon
              icon={() => <Icono nombre={oculto ? 'ojoCerrado' : 'ojo'} tamano={22} />}
              accessibilityLabel={oculto ? 'Mostrar contraseña' : 'Ocultar contraseña'}
              onPress={() => setOculto(!oculto)}
            />
          ) : null}
          {...props}
        />
        {derecha}
      </View>
      {error ? <HelperText type="error" padding="none">{error}</HelperText> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  etiqueta: { fontFamily: FUENTES.seminegrita, fontSize: 15 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  campo: { flex: 1, backgroundColor: COLORES.campo },
  borde: { borderWidth: 3, borderRadius: 10 },
  texto: { fontFamily: FUENTES.normal, fontSize: 16 },
});
