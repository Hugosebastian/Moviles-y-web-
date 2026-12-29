// Datos iniciales del modo de ejemplo, basados en el diseño de Figma. No son reales.
const p = (id, titulo, precioNum, categoria, empresaNombre, tipo = 'producto', stock = 10, precioAnterior = null) => ({
  id, titulo, precioNum, precioAnterior, categoria, empresaNombre, tipo,
  stock: tipo === 'producto' ? stock : null,
  vendedorRun: { 'Casa Patitas': '11111111-1', Digitel: '22222222-2', Panini: '12345678-5' }[empresaNombre],
  descripcion: 'Publicación de ejemplo tomada del diseño.',
});

const publicaciones = [
  p(1, 'Lenovo Pad 11', 109990, 'Tecnología', 'Digitel', 'producto', 10, 139990),
  p(2, 'Suscripción Prime Video', 10990, 'Servicios', 'Digitel', 'servicio'),
  p(3, 'PC Gamer completo 16 GB de RAM', 970990, 'Tecnología', 'Digitel', 'producto', 2),
  p(4, 'Consola PlayStation 5', 700000, 'Tecnología', 'Digitel', 'producto', 10, 799990),
  p(5, 'Cama mascota L', 19990, 'Hogar', 'Casa Patitas'),
  p(6, 'Pack sobres álbum mundial', 55500, 'Deportes', 'Panini'),
  p(7, 'Snack mascota', 2990, 'Hogar', 'Casa Patitas'),
  p(8, 'Secador de pelo', 19900, 'Hogar', 'Digitel', 'producto', 5, 24900),
  p(9, 'Suscripción Disney Plus', 15990, 'Servicios', 'Digitel', 'servicio'),
];

export const RUN_CLIENTE = '11111111-1';
export const RUN_ADMIN = '33333333-3';

const usuarios = [
  { run: RUN_CLIENTE, nombreCompleto: 'Juan Ignacio Pérez Gonzáles', correo: 'juanperez@correo.com', fechaNacimiento: '1995-05-20', tipoPerfil: ['Cliente', 'Emprendedor'] },
  { run: '22222222-2', nombreCompleto: 'Vendedor Digitel', correo: 'ventas@digitel.example', fechaNacimiento: '1988-03-11', tipoPerfil: ['Cliente', 'Emprendedor'] },
  { run: '12345678-5', nombreCompleto: 'Vendedor Panini', correo: 'ventas@panini.example', fechaNacimiento: '1990-10-02', tipoPerfil: ['Cliente', 'Emprendedor'] },
  { run: '44444444-4', nombreCompleto: 'Cliente de ejemplo', correo: 'cliente@correo.example', fechaNacimiento: '2000-01-15', tipoPerfil: ['Cliente'] },
  { run: RUN_ADMIN, nombreCompleto: 'Administrador de ejemplo', correo: 'admin@correo.example', fechaNacimiento: '1985-07-30', tipoPerfil: ['Cliente', 'Administrador'] },
].map(u => ({ ...u, estadoCuenta: 'Activa' }));

const haceDias = n => new Date(Date.now() - n * 86400000).toISOString();

// Pedido ya hecho, con una sola línea. Los estados son los de datos/estados.js.
const pedido = (id, dias, compradorRun, idPublicacion, cantidad, estado) => {
  const { titulo, precioNum, categoria, empresaNombre, tipo, vendedorRun } = publicaciones.find(x => x.id === idPublicacion);
  return {
    id, seguimiento: `EJEMPLO${String(id).padStart(5, '0')}`, fecha: haceDias(dias), llegada: haceDias(dias - 10),
    compradorRun, region: 'Los Lagos', medioPago: 'Debito',
    lineas: [{ idPublicacion, titulo, precioNum, categoria, empresaNombre, tipo, vendedorRun, cantidad, estado, nota: 0 }],
  };
};

// Función y no constante: "Restablecer datos de ejemplo" necesita una copia nueva.
export const datosIniciales = () => JSON.parse(JSON.stringify({
  publicaciones,
  usuarios,
  categorias: ['Tecnología', 'Vestuario', 'Hogar', 'Deportes', 'Servicios'].map((nombre, i) => ({ id: i + 1, nombre })),
  empresas: [
    { rut: '76123456-0', nombre: 'Casa Patitas', propietarioRun: RUN_CLIENTE },
    { rut: '76543210-3', nombre: 'Digitel', propietarioRun: '22222222-2' },
    { rut: '77111222-9', nombre: 'Panini', propietarioRun: '12345678-5' },
  ],
  pedidos: [
    pedido(1, 90, RUN_CLIENTE, 8, 1, 'Completado'),
    pedido(2, 60, '44444444-4', 5, 1, 'Devolución'),
    pedido(3, 30, '44444444-4', 7, 3, 'Completado'),
    pedido(4, 12, '22222222-2', 5, 1, 'Cancelado'),
    pedido(5, 3, RUN_CLIENTE, 4, 1, 'Pendiente'),
    pedido(6, 1, '44444444-4', 7, 2, 'Pendiente'),
  ],
  conversaciones: [{
    id: '5_44444444-4', idPublicacion: 5, compradorRun: '44444444-4',
    mensajes: [{ de: '44444444-4', texto: 'Hola, ¿la cama sirve para un perro grande?', fecha: haceDias(1) }],
  }],
  cotizaciones: [],
}));

// La API no guarda la fecha de registro: esta curva solo existe en el modo de ejemplo.
export const CRECIMIENTO_EJEMPLO = [120, 210, 290, 420, 530, 700, 860, 1000];
