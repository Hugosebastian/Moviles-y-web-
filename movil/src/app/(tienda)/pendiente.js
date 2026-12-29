import { StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Marco from '../../componentes/Marco';
import { Boton } from '../../componentes/basicos';
import { FUENTES } from '../../tema';

// Secciones del diseño que aún no se construyen.
export default function Pendiente() {
  const { titulo } = useLocalSearchParams();
  return (
    <Marco>
      <Text style={estilos.titulo} accessibilityRole="header">{titulo ?? 'Sección'}</Text>
      <Text style={estilos.texto}>Esta sección está en construcción.</Text>
      <Boton titulo="Volver al inicio" onPress={() => router.navigate('/inicio')} style={{ alignSelf: 'center' }} />
    </Marco>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: FUENTES.negra, fontSize: 18, textAlign: 'center' },
  texto: { fontFamily: FUENTES.normal, fontSize: 15, textAlign: 'center' },
});
