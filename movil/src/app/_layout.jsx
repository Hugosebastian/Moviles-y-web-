// Raíz de la app: tema, sesión y rutas. Las pantallas de la tienda exigen sesión iniciada.
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { PaperProvider } from 'react-native-paper';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_900Black } from '@expo-google-fonts/inter/900Black';
import { Inter_900Black_Italic } from '@expo-google-fonts/inter/900Black_Italic';
import { ProveedorSesion, useSesion } from '../datos/sesion';
import { TEMA_PAPER } from '../tema';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Rutas() {
  const { sesion, lista } = useSesion();
  const [fuentes, errorFuentes] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_900Black, Inter_900Black_Italic,
  });
  const preparada = lista && (fuentes || errorFuentes);

  useEffect(() => {
    if (preparada) SplashScreen.hideAsync().catch(() => {});
  }, [preparada]);

  if (!preparada) return null;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!sesion}>
        <Stack.Screen name="index" />
        <Stack.Screen name="registro" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(sesion)}>
        <Stack.Screen name="(tienda)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function Raiz() {
  return (
    <PaperProvider theme={TEMA_PAPER}>
      <ProveedorSesion>
        <StatusBar style="dark" />
        <Rutas />
      </ProveedorSesion>
    </PaperProvider>
  );
}
