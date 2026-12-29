import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORES } from '../../tema';
import Encabezado from '../molecules/Encabezado';

// Pantalla con el encabezado naranja y el recuadro de borde naranja del diseño.
export default function Marco({ children }) {
  const margen = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: COLORES.blanco }}>
      <Encabezado />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, padding: 10, paddingBottom: margen.bottom + 10 }}
        >
          <View style={estilos.recuadro}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const estilos = StyleSheet.create({
  recuadro: { flexGrow: 1, borderWidth: 5, borderColor: COLORES.naranja, borderRadius: 20, padding: 14, gap: 14 },
});
