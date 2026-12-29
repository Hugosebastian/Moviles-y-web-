// Botón de un solo ícono. "etiqueta" es el texto que leen los lectores de pantalla.
import { TouchableRipple } from 'react-native-paper';
import Icono from './Icono';

export default function BotonIcono({ nombre, etiqueta, onPress, tamano, color, disabled, style }) {
  return (
    <TouchableRipple
      onPress={onPress} disabled={disabled} hitSlop={10} borderless
      accessibilityRole="button" accessibilityLabel={etiqueta}
      style={[{ opacity: disabled ? 0.35 : 1, borderRadius: 6 }, style]}
    >
      <Icono nombre={nombre} tamano={tamano} color={color} />
    </TouchableRipple>
  );
}
