# CompraVenta móvil

App para Android y iPhone hecha con Expo (React Native), a partir de la página "Celulares" del Figma del proyecto. Usa la misma API que el sitio web.

## Probarla en tu celular

Necesitas Node.js 22.13 o posterior y la app **Expo Go** en el celular.

```bash
cd movil
npm ci
npx expo start
```

Escanea el código QR con Expo Go (Android) o con la cámara (iPhone). El computador y el celular deben estar en la misma red wifi.

Sin configuración, la app abre en **modo de ejemplo**, con los productos del diseño.

## Conectarla a la API

Copia `.env.example` como `.env`, pon la dirección de la Raspberry Pi y reinicia con `npx expo start --clear`:

```env
EXPO_PUBLIC_API_URL=http://IP_DE_LA_RASPBERRY:5000/api
```

No pongas contraseñas en ese archivo: las variables `EXPO_PUBLIC_` quedan dentro de la app.

## Generar el APK con EAS Build

`app.json` y `eas.json` ya están configurados: el perfil `preview` genera un APK. Necesitas una cuenta gratuita en expo.dev.

```bash
cd movil
npm ci
npm install -g eas-cli
eas login
eas init
eas env:create --environment preview --name EXPO_PUBLIC_API_URL --value http://IP_DE_LA_RASPBERRY:5000/api --visibility plaintext
eas build -p android --profile preview
```

El paso `eas env:create` es obligatorio: el archivo `.env` no se sube a EAS y, sin esa variable, el APK abre en modo de ejemplo. Si la IP cambia, actualiza la variable y vuelve a compilar.

Al terminar, abre el enlace que entrega EAS en el teléfono e instala el APK. El teléfono debe estar en la misma red que la Raspberry Pi.

> `usesCleartextTraffic` permite conectarse a la API por `http://`. Los datos, incluida la contraseña, viajan sin cifrar: úsalo solo en el laboratorio. Para publicar la app, la API necesita `https://`.

## Qué funciona

| Pantalla | Estado |
| --- | --- |
| Iniciar sesión, registro, perfil | Conectadas a la API |
| Inicio, búsqueda, categorías, detalle | Conectadas a la API (sin fotos: la API no las entrega) |
| Registrar empresa, vender, mis publicaciones | Conectadas a la API. Toda empresa queda en la comuna de prueba 9001, igual que en el sitio web |
| Carrito y favoritos | Solo en memoria: se borran al cerrar la app |
| Comprar, mis compras, mis ventas, ofertas, ayuda, chat, cotización, administrador | Pendientes |

## Estructura

- `src/app/`: pantallas (cada archivo es una ruta de Expo Router).
- `src/components/`: `atoms`, `molecules` y `templates`, con React Native Paper.
- `src/datos/`: API, sesión (token en `expo-secure-store`), carrito y datos de ejemplo.
- `src/tema.js`: colores y tipografías del diseño.
