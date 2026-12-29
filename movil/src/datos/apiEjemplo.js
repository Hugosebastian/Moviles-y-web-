// API de ejemplo: tiene las mismas funciones que la API real (ver api.js), pero guarda todo en
// el teléfono con AsyncStorage. El "token" es solo el RUN de la persona.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { calcularTotales, REGIONES } from './calculos';
import { CRECIMIENTO_EJEMPLO, datosIniciales } from './ejemplos';
import { ESTADOS } from './estados';

const CLAVE = 'compraventa.ejemplo.v1';
let carga = null;

function leer() {
  carga ??= AsyncStorage.getItem(CLAVE)
    .then(texto => (texto ? JSON.parse(texto) : datosIniciales()))
    .catch(() => datosIniciales());
  return carga;
}

const fallar = mensaje => { throw new Error(mensaje); };
const copia = valor => JSON.parse(JSON.stringify(valor));
const nuevoId = lista => Math.max(0, ...lista.map(x => x.id)) + 1;
const buscar = (lista, id, mensaje) => lista.find(x => x.id === Number(id)) ?? fallar(mensaje);

// Ejecuta una función sobre los datos y entrega una copia, como lo haría un servidor.
const consulta = accion => async (...args) => copia(accion(await leer(), ...args) ?? null);

// Igual que consulta, pero guarda los cambios en el teléfono.
const cambio = accion => async (...args) => {
  const datos = await leer();
  const resultado = copia(accion(datos, ...args) ?? null);
  // Si el teléfono no puede guardar, los cambios duran hasta cerrar la app.
  await AsyncStorage.setItem(CLAVE, JSON.stringify(datos)).catch(() => {});
  return resultado;
};

const nombreDe = (d, run) => d.usuarios.find(u => u.run === run)?.nombreCompleto ?? run;
const propia = (d, run, id) => {
  const item = buscar(d.publicaciones, id, 'Publicación no encontrada.');
  return item.vendedorRun === run ? item : fallar('Esta publicación no es tuya.');
};

const exigirAdmin = (d, run) => {
  if (!d.usuarios.find(u => u.run === run)?.tipoPerfil.includes('Administrador')) fallar('No tienes permiso de administrador.');
};

const verPedido = (d, p) => ({ ...p, compradorNombre: nombreDe(d, p.compradorRun), ...calcularTotales(p.lineas, p.region) });

// El id de una conversación es "publicación_RUN de quien compra".
function verConversacion(d, run, id) {
  const [idPublicacion, compradorRun] = String(id).split('_');
  const publicacion = buscar(d.publicaciones, idPublicacion, 'Esta publicación ya no está disponible.');
  if (run !== compradorRun && run !== publicacion.vendedorRun) fallar('Esta conversación no es tuya.');
  if (compradorRun === publicacion.vendedorRun) fallar('No puedes escribirte a ti mismo.');
  const guardada = d.conversaciones.find(c => c.id === id);
  const otroRun = run === compradorRun ? publicacion.vendedorRun : compradorRun;
  return { id, publicacion, otro: nombreDe(d, otroRun), mensajes: guardada?.mensajes ?? [] };
}

// La contraseña nunca se guarda: solo una huella SHA-256 con un texto al azar distinto por cuenta.
// Alcanza para el modo de ejemplo. En la API real la contraseña la protege el servidor.
const huella = (sal, contrasena) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${sal}:${contrasena}`);

const guardarCuenta = cambio((d, { run, nombreCompleto, correo, fechaNacimiento }, clave) => {
  if (d.usuarios.some(u => u.run === run || u.correo.toLowerCase() === correo.toLowerCase())) {
    fallar('El RUN o correo ya está registrado.');
  }
  d.usuarios.push({ run, nombreCompleto, correo, fechaNacimiento, tipoPerfil: ['Cliente'], estadoCuenta: 'Activa' });
  d.claves = { ...d.claves, [run]: clave };
});

export const apiEjemplo = {
  registrar: async ({ clave, ...datos }) => {
    const sal = Crypto.randomUUID();
    return guardarCuenta(datos, { sal, huella: await huella(sal, clave) });
  },
  iniciarSesion: async (run, contrasena) => {
    const d = await leer();
    const clave = d.claves?.[run];
    if (!clave || await huella(clave.sal, contrasena) !== clave.huella) fallar('RUN o contraseña incorrectos.');
    const usuario = copia(d.usuarios.find(u => u.run === run));
    if (usuario.estadoCuenta !== 'Activa') fallar('Esta cuenta está bloqueada.');
    return { token: run, usuario };
  },

  publicaciones: consulta(d => d.publicaciones),
  categorias: consulta(d => d.categorias),

  perfil: consulta((d, run) => d.usuarios.find(u => u.run === run)),
  actualizarPerfil: cambio((d, run, { nombreCompleto, correo }) => {
    if (d.usuarios.some(u => u.run !== run && u.correo.toLowerCase() === correo.toLowerCase())) fallar('El correo ya está registrado.');
    Object.assign(d.usuarios.find(u => u.run === run), { nombreCompleto, correo });
    return { nombreCompleto, correo };
  }),

  empresas: consulta((d, run) => d.empresas.filter(e => e.propietarioRun === run)),
  crearEmpresa: cambio((d, run, { rut, nombre }) => {
    if (d.empresas.some(e => e.rut === rut)) fallar('Ya existe una empresa con ese RUT.');
    d.empresas.push({ rut, nombre, propietarioRun: run });
    const { tipoPerfil } = d.usuarios.find(u => u.run === run);
    if (!tipoPerfil.includes('Emprendedor')) tipoPerfil.push('Emprendedor');
  }),

  crearPublicacion: cambio((d, run, datos) => {
    const empresa = d.empresas.find(e => e.rut === datos.rutEmpresa && e.propietarioRun === run) ?? fallar('La empresa no es tuya.');
    d.publicaciones.unshift({
      id: nuevoId(d.publicaciones), titulo: datos.titulo, descripcion: datos.descripcion, precioNum: datos.precio,
      precioAnterior: null, tipo: datos.tipo.toLowerCase(), stock: datos.stock ?? null,
      categoria: d.categorias.find(c => c.id === datos.categoriaId)?.nombre, empresaNombre: empresa.nombre, vendedorRun: run,
    });
  }),
  editarPublicacion: cambio((d, run, id, { precio, stock }) => {
    const item = propia(d, run, id);
    item.precioNum = precio;
    if (stock !== undefined) item.stock = stock;
  }),
  eliminarPublicacion: cambio((d, run, id) => {
    propia(d, run, id);
    d.publicaciones = d.publicaciones.filter(p => p.id !== id);
  }),

  crearPedido: cambio((d, run, { lineas, region, medioPago }) => {
    if (!lineas.length) fallar('Tu carrito está vacío.');
    const items = lineas.map(({ id, cantidad }) => {
      const item = buscar(d.publicaciones, id, 'Una publicación de tu carrito ya no está disponible.');
      if (item.vendedorRun === run) fallar(`"${item.titulo}" es tu propia publicación.`);
      if (item.tipo === 'producto' && item.stock < cantidad) fallar(`No queda stock suficiente de "${item.titulo}".`);
      return { item, cantidad };
    });
    const conDespacho = items.some(({ item }) => item.tipo === 'producto');
    if (conDespacho && !REGIONES.some(r => r.nombre === region)) fallar('Elige la ubicación de despacho.');
    const ahora = Date.now();
    const pedido = {
      id: nuevoId(d.pedidos), seguimiento: `EJEMPLO${String(nuevoId(d.pedidos)).padStart(5, '0')}`,
      fecha: new Date(ahora).toISOString(), llegada: new Date(ahora + 10 * 86400000).toISOString(),
      compradorRun: run, region, medioPago,
      lineas: items.map(({ item, cantidad }) => ({
        idPublicacion: item.id, titulo: item.titulo, precioNum: item.precioNum, categoria: item.categoria,
        empresaNombre: item.empresaNombre, tipo: item.tipo, vendedorRun: item.vendedorRun,
        cantidad, estado: 'Pendiente', nota: 0,
      })),
    };
    items.forEach(({ item, cantidad }) => { if (item.tipo === 'producto') item.stock -= cantidad; });
    d.pedidos.push(pedido);
    return { id: pedido.id };
  }),
  pedidos: consulta((d, run) => d.pedidos.filter(p => p.compradorRun === run).reverse().map(p => verPedido(d, p))),
  pedido: consulta((d, run, id) => {
    const p = d.pedidos.find(x => x.id === Number(id) && x.compradorRun === run) ?? fallar('Compra no encontrada.');
    return verPedido(d, p);
  }),
  calificar: cambio((d, run, id, idPublicacion, nota) => {
    const linea = d.pedidos.find(p => p.id === id && p.compradorRun === run)?.lineas.find(l => l.idPublicacion === idPublicacion);
    if (linea?.estado !== 'Completado') fallar('Podrás calificar cuando recibas el producto.');
    linea.nota = nota;
  }),

  // Cada venta es una línea de un pedido: un mismo pedido puede tener varios vendedores.
  ventas: consulta((d, run) => d.pedidos.flatMap(p => p.lineas.filter(l => l.vendedorRun === run).map(l => ({
    ...l, idPedido: p.id, fecha: p.fecha, region: p.region, compradorRun: p.compradorRun,
    compradorNombre: nombreDe(d, p.compradorRun), total: l.precioNum * l.cantidad,
  }))).reverse()),
  cambiarEstadoVenta: cambio((d, run, idPedido, idPublicacion, estado) => {
    const linea = d.pedidos.find(p => p.id === idPedido)?.lineas
      .find(l => l.idPublicacion === idPublicacion && l.vendedorRun === run) ?? fallar('Venta no encontrada.');
    const permitido = ESTADOS[linea.estado].siguiente === estado || (linea.estado === 'Pendiente' && estado === 'Cancelado');
    if (!permitido) fallar('La venta ya cambió de estado.');
    linea.estado = estado;
    const item = d.publicaciones.find(p => p.id === idPublicacion);
    if (estado === 'Cancelado' && item?.tipo === 'producto') item.stock += linea.cantidad;
  }),

  conversaciones: consulta((d, run) => d.conversaciones
    .filter(c => d.publicaciones.some(p => p.id === c.idPublicacion && (c.compradorRun === run || p.vendedorRun === run)))
    .map(c => verConversacion(d, run, c.id))
    .sort((a, b) => b.mensajes.at(-1).fecha.localeCompare(a.mensajes.at(-1).fecha))),
  conversacion: consulta(verConversacion),
  enviarMensaje: cambio((d, run, id, texto) => {
    const { publicacion } = verConversacion(d, run, id);
    let guardada = d.conversaciones.find(c => c.id === id);
    if (!guardada) {
      guardada = { id, idPublicacion: publicacion.id, compradorRun: id.split('_')[1], mensajes: [] };
      d.conversaciones.push(guardada);
    }
    const primera = !guardada.mensajes.some(m => m.de === run);
    const fecha = new Date().toISOString();
    guardada.mensajes.push({ de: run, texto, fecha });
    if (primera) {
      const otro = run === publicacion.vendedorRun ? guardada.compradorRun : publicacion.vendedorRun;
      guardada.mensajes.push({ de: otro, texto: 'Respuesta automática de ejemplo: gracias por escribir.', fecha });
    }
    return verConversacion(d, run, id);
  }),

  crearCotizacion: cambio((d, run, lineas) => {
    if (!lineas.length) fallar('Selecciona al menos un producto.');
    const emision = new Date();
    const expiracion = new Date(emision);
    expiracion.setDate(expiracion.getDate() + 30);
    const nueva = {
      id: nuevoId(d.cotizaciones), run, estado: 'Solicitada',
      emision: emision.toISOString(), expiracion: expiracion.toISOString(),
      lineas: lineas.map(({ id, cantidad }) => {
        const { titulo, precioNum } = buscar(d.publicaciones, id, 'Una publicación ya no está disponible.');
        return { id, titulo, precioNum, cantidad };
      }),
    };
    d.cotizaciones.push(nueva);
    return nueva;
  }),
  cotizaciones: consulta((d, run) => d.cotizaciones.filter(c => c.run === run).reverse()),

  adminResumen: consulta((d, run) => {
    exigirAdmin(d, run);
    return { usuarios: d.usuarios, empresas: d.empresas, publicaciones: d.publicaciones, crecimiento: CRECIMIENTO_EJEMPLO };
  }),
  adminEstadoUsuario: cambio((d, run, runUsuario, estado) => {
    exigirAdmin(d, run);
    if (run === runUsuario) fallar('No puedes cambiar el estado de tu propia cuenta.');
    d.usuarios.find(u => u.run === runUsuario).estadoCuenta = estado;
  }),
  adminEditarPublicacion: cambio((d, run, id, { precioNum, stock }) => {
    exigirAdmin(d, run);
    const item = buscar(d.publicaciones, id, 'Publicación no encontrada.');
    item.precioNum = precioNum;
    if (item.tipo === 'producto') item.stock = stock;
  }),
  adminEliminarPublicacion: cambio((d, run, id) => {
    exigirAdmin(d, run);
    if (d.pedidos.some(p => p.lineas.some(l => l.idPublicacion === id))) fallar('No se puede eliminar: tiene compras asociadas.');
    d.publicaciones = d.publicaciones.filter(p => p.id !== id);
  }),

  restablecer: async () => {
    carga = Promise.resolve(datosIniciales());
    await AsyncStorage.removeItem(CLAVE).catch(() => {});
  },
};
