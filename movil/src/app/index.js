import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Acceso from '../componentes/Acceso';
import { Aviso, Boton, Campo } from '../componentes/basicos';
import { MODO_EJEMPLO } from '../datos/api';
import { useSesion } from '../datos/sesion';
import { FUENTES } from '../tema';
import { formatearRun, runValido } from '../utiles';

export default function IniciarSesion() {
  const { entrar, entrarEjemplo } = useSesion();
  const { registrado } = useLocalSearchParams();
  const [run, setRun] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const ingresar = async () => {
    if (enviando) return;
    if (!runValido(run)) return setError('Ingresa un RUN válido.');
    if (!contrasena) return setError('Ingresa tu contraseña.');
    setError('');
    setEnviando(true);
    try {
      await entrar(run, contrasena);
    } catch (e) {
      setError(e.message);
      setEnviando(false);
    }
  };

  return (
    <Acceso>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={estilos.titulo} accessibilityRole="header">Iniciar sesión</Text>
        <Text style={estilos.texto}>Iniciar sesión con cuenta</Text>
      </View>
      {registrado && !error ? <Aviso tipo="exito" texto="Tu cuenta fue creada. Ya puedes iniciar sesión." /> : null}
      {MODO_EJEMPLO ? (
        <>
          <Text style={[estilos.texto, { textAlign: 'center' }]}>
            La app todavía no está conectada a la API. Puedes recorrerla con datos de ejemplo.
          </Text>
          <Boton titulo="Entrar con datos de ejemplo" onPress={entrarEjemplo} />
        </>
      ) : (
        <>
          <Campo
            etiqueta="RUN" placeholder="11111111-1" value={run}
            onChangeText={t => { setRun(formatearRun(t)); setError(''); }}
            autoCapitalize="characters" autoCorrect={false} autoComplete="username"
          />
          <Campo
            etiqueta="Contraseña" placeholder="Introduce tu contraseña" secreto value={contrasena}
            onChangeText={t => { setContrasena(t); setError(''); }}
            autoCapitalize="none" autoComplete="current-password" onSubmitEditing={ingresar}
          />
          <Aviso texto={error} />
          <Boton titulo="Ingresar" onPress={ingresar} cargando={enviando} style={{ alignSelf: 'center', minWidth: 160 }} />
        </>
      )}
      <Pressable onPress={() => { setError(''); router.push('/registro'); }} accessibilityRole="link" hitSlop={10} style={{ alignSelf: 'center' }}>
        <Text style={estilos.texto}>¿No tienes cuenta? <Text style={{ fontFamily: FUENTES.seminegrita }}>Regístrate</Text></Text>
      </Pressable>
    </Acceso>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: FUENTES.negraCursiva, fontSize: 32 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
});
