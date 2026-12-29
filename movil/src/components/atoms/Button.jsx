// Botón de la app: Button de React Native Paper con los colores del diseño.
import { StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import { COLORES, FUENTES } from '../../tema';

const AppButton = ({ label, onPress, loading, disabled, color = COLORES.naranja, style }) => (
  <Button
    mode="contained" onPress={onPress} loading={loading} disabled={disabled || loading}
    buttonColor={color} textColor={COLORES.negro}
    style={[estilos.boton, (disabled || loading) && { backgroundColor: color, opacity: 0.5 }, style]}
    contentStyle={estilos.contenido} labelStyle={estilos.texto}
  >
    {label}
  </Button>
);

const estilos = StyleSheet.create({
  boton: { borderRadius: 20, borderColor: COLORES.negro },
  contenido: { minHeight: 48, paddingHorizontal: 8 },
  texto: { fontFamily: FUENTES.seminegrita, fontSize: 16, color: COLORES.negro },
});

export default AppButton;
