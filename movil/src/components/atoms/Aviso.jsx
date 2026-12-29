// Mensaje de error o de éxito.
import { Text } from 'react-native-paper';
import { COLORES, FUENTES } from '../../tema';

export default function Aviso({ texto, tipo = 'error' }) {
  if (!texto) return null;
  const color = tipo === 'error' ? COLORES.rojo : '#1b7f3a';
  return (
    <Text
      accessibilityRole="alert"
      style={{ fontFamily: FUENTES.media, fontSize: 14, borderWidth: 1, borderRadius: 10, padding: 10, color, borderColor: color }}
    >
      {texto}
    </Text>
  );
}
