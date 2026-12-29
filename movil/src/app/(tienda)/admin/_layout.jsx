// Rutas de administración: solo para el rol Administrador. La API vuelve a comprobar el rol.
import { Redirect, Stack } from 'expo-router';
import { useSesion } from '../../../datos/sesion';

export const unstable_settings = { initialRouteName: 'index' };

export default function Admin() {
  const { esAdmin } = useSesion();
  if (!esAdmin) return <Redirect href="/inicio" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
