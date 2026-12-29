// Pantalla de administración: encabezado naranja con el nombre del administrador.
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MODO_EJEMPLO } from '../../datos/api';
import { useSesion } from '../../datos/sesion';
import { COLORES, FUENTES } from '../../tema';
import BotonIcono from '../atoms/BotonIcono';

export default function MarcoAdmin({ titulo, children }) {
  const margen = useSafeAreaInsets();
  const { sesion } = useSesion();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/inicio'));
  return (
    <View style={{ flex: 1, backgroundColor: COLORES.blanco }}>
      <View style={[estilos.barra, { paddingTop: margen.top + 8 }]}>
        <Pressable onPress={() => router.navigate('/inicio')} accessibilityRole="button" accessibilityLabel="Ir al inicio">
          <Image source={require('../../../assets/logo.png')} style={{ width: 72, height: 72 }} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: FUENTES.seminegrita, fontSize: 15 }}>Administrador</Text>
          <Text style={estilos.texto}>{sesion.usuario.nombreCompleto}</Text>
          {MODO_EJEMPLO && <Text style={estilos.texto}>Modo de ejemplo: los datos no son reales</Text>}
        </View>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 14, gap: 14, paddingBottom: margen.bottom + 20 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <BotonIcono nombre="atras" tamano={30} etiqueta="Volver" onPress={volver} />
            <Text style={{ flex: 1, fontFamily: FUENTES.normal, fontSize: 20 }} accessibilityRole="header">{titulo}</Text>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: COLORES.naranja, paddingHorizontal: 10, paddingBottom: 8, borderBottomWidth: 1 },
  texto: { fontFamily: FUENTES.normal, fontSize: 12 },
});
