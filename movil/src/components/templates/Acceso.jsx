import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORES } from '../../tema';

// Fondo común de iniciar sesión y registro: logo sobre naranja y formulario debajo.
export default function Acceso({ children }) {
  const margen = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: COLORES.blanco }} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: margen.bottom + 24 }}
      >
        <View style={[estilos.cabecera, { paddingTop: margen.top + 24 }]}>
          <Image source={require('../../../assets/logo.png')} style={estilos.logo} accessibilityLabel="CompraVenta" />
        </View>
        <View style={estilos.formulario}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  cabecera: { backgroundColor: COLORES.naranja, alignItems: 'center', paddingBottom: 16 },
  logo: { width: 190, height: 190 },
  formulario: { padding: 34, paddingTop: 26, gap: 16, width: '100%', maxWidth: 480, alignSelf: 'center' },
});
