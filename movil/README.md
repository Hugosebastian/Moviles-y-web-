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

Sin configuración, la app abre en **modo de ejemplo**: puedes recorrerla completa sin la Raspberry Pi. Puedes registrar una cuenta e iniciar sesión con ella, o usar las dos ya preparadas: "Entrar con datos de ejemplo" (cliente y vendedor) y "Entrar como administrador".

En este modo los datos son inventados y los cambios se guardan solo en ese teléfono. Las compras no cobran dinero. "Restablecer datos de ejemplo", en Mi perfil, borra los cambios y las cuentas creadas. No uses una contraseña real: la app guarda solo una huella (SHA-256 con sal), pero este modo es para pruebas.

Si aparece "No se pudo conectar con el servidor", existe un archivo `.env` con la dirección de la API. Para volver al modo de ejemplo, bórralo y ejecuta `npx expo start --clear`.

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
| Administrador: totales, bloquear cuentas, editar y eliminar publicaciones | Conectadas a la API. El gráfico de crecimiento solo aparece en modo de ejemplo |
| Carrito y favoritos | Solo en memoria: se borran al cerrar la app |
| Ayuda | Textos fijos |
| Comprar, comprobante, mis compras, mis ventas, chat, cotización, ofertas | **Solo en modo de ejemplo**: la API todavía no los tiene |

### Pasar una función de ejemplo a la API

Con la API conectada, la app nunca mezcla datos de ejemplo: esas pantallas avisan que la API todavía no tiene la función. Cuando la API la tenga:

1. En `src/datos/api.js`, reemplaza la línea `falta(...)` de esa función por su llamada a `solicitar(...)`. Debe devolver lo mismo que la función con igual nombre de `apiEjemplo.js`.
2. Cuando estén todas, cambia `HAY_COMPRAS` a `true` en el mismo archivo.

Las pantallas no cambian. Las ofertas aparecen solas si la API entrega `precioAnterior` en cada publicación.

## Estructura

- `src/app/`: pantallas (cada archivo es una ruta de Expo Router).
- `src/components/`: `atoms`, `molecules` y `templates`, con React Native Paper.
- `src/datos/`: API, sesión (token en `expo-secure-store`), carrito y API de ejemplo (`apiEjemplo.js` y `ejemplos.js`).
- `src/tema.js`: colores y tipografías del diseño.
