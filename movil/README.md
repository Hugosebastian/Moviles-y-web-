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

Android bloquea las conexiones `http://` en una app instalada fuera de Expo Go. Antes de generar el APK hay que servir la API con `https://`.

## Qué funciona

| Pantalla | Estado |
| --- | --- |
| Iniciar sesión, registro, perfil | Conectadas a la API |
| Inicio, búsqueda, categorías, detalle | Conectadas a la API (sin fotos: la API no las entrega) |
| Carrito y favoritos | Solo en memoria: se borran al cerrar la app |
| Comprar, mis compras, mis ventas, vender, ofertas, ayuda, empresa, chat, cotización, administrador | Pendientes |

## Estructura

- `src/app/`: pantallas (cada archivo es una ruta de Expo Router).
- `src/componentes/`: encabezado, tarjetas, campos y botones.
- `src/datos/`: API, sesión, carrito y datos de ejemplo.
- `src/tema.js`: colores y tipografías del diseño.
