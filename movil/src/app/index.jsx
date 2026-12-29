// Pantalla /: iniciar sesión. Usa POST /api/auth/login a través de la sesión.
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import Acceso from '../components/templates/Acceso';
import Aviso from '../components/atoms/Aviso';
import AppButton from '../components/atoms/Button';
import LoginForm from '../components/molecules/LoginForm';
import { MODO_EJEMPLO } from '../datos/api';
import { RUN_ADMIN, RUN_CLIENTE } from '../datos/ejemplos';
import { useSesion } from '../datos/sesion';
import { COLORES, FUENTES } from '../tema';

export default function IniciarSesion() {
  const { entrar, entrarEjemplo } = useSesion();
  const { registrado } = useLocalSearchParams();

  return (
    <Acceso>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={estilos.titulo} accessibilityRole="header">Iniciar sesión</Text>
        <Text style={estilos.texto}>Iniciar sesión con cuenta</Text>
      </View>
      {registrado ? <Aviso tipo="exito" texto="Tu cuenta fue creada. Ya puedes iniciar sesión." /> : null}
      {MODO_EJEMPLO ? (
        <>
          <Text style={[estilos.texto, { textAlign: 'center' }]}>
            La app todavía no está conectada a la API. Puedes recorrerla con datos de ejemplo.
          </Text>
          <AppButton label="Entrar con datos de ejemplo" onPress={() => entrarEjemplo(RUN_CLIENTE)} />
          <AppButton label="Entrar como administrador" color={COLORES.blanco} style={{ borderWidth: 2 }} onPress={() => entrarEjemplo(RUN_ADMIN)} />
        </>
      ) : (
        <LoginForm onSubmit={entrar} />
      )}
      <Pressable onPress={() => router.push('/registro')} accessibilityRole="link" hitSlop={10} style={{ alignSelf: 'center' }}>
        <Text style={estilos.texto}>¿No tienes cuenta? <Text style={{ fontFamily: FUENTES.seminegrita }}>Regístrate</Text></Text>
      </Pressable>
    </Acceso>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: FUENTES.negraCursiva, fontSize: 32 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
});
