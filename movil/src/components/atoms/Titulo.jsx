// Título principal de una pantalla.
import { Text } from 'react-native-paper';
import { FUENTES } from '../../tema';

export default function Titulo({ children }) {
  return (
    <Text accessibilityRole="header" style={{ fontFamily: FUENTES.negra, fontSize: 17, textAlign: 'center' }}>
      {children}
    </Text>
  );
}
