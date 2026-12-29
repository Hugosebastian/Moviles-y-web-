// Rutas con sesión iniciada. Comparten catálogo, carrito y favoritos.
import { Stack } from 'expo-router';
import { ProveedorTienda } from '../../datos/tienda';

export const unstable_settings = { initialRouteName: 'inicio' };

export default function Tienda() {
  return (
    <ProveedorTienda>
      <Stack screenOptions={{ headerShown: false }} />
    </ProveedorTienda>
  );
}
