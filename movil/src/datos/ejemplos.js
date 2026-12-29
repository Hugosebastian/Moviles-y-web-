// Datos del diseño de Figma para ver la app sin conexión a la API.
const p = (id, titulo, precioNum, categoria, empresaNombre, tipo = 'producto', stock = 10) => ({
  id, titulo, precioNum, categoria, empresaNombre, tipo,
  stock: tipo === 'producto' ? stock : null,
  vendedorRun: empresaNombre === 'Digitel' ? '11111111-1' : '22222222-2',
  descripcion: 'Publicación de ejemplo tomada del diseño.',
});

export const PUBLICACIONES_EJEMPLO = [
  p(1, 'Lenovo Pad 11', 109990, 'Tecnología', 'Digitel'),
  p(2, 'Suscripción Prime Video', 10990, 'Servicios', 'Digitel', 'servicio'),
  p(3, 'PC Gamer completo 16 GB de RAM', 970990, 'Tecnología', 'Digitel', 'producto', 2),
  p(4, 'Consola PlayStation 5', 700000, 'Tecnología', 'Digitel'),
  p(5, 'Cama mascota L', 19990, 'Hogar', 'Casa Patitas'),
  p(6, 'Pack sobres álbum mundial', 55500, 'Deportes', 'Panini'),
  p(7, 'Snack mascota', 2990, 'Hogar', 'Casa Patitas'),
  p(8, 'Secador de pelo', 19900, 'Hogar', 'Digitel', 'producto', 0),
  p(9, 'Suscripción Disney Plus', 15990, 'Servicios', 'Digitel', 'servicio'),
];

export const CATEGORIAS_EJEMPLO = ['Tecnología', 'Vestuario', 'Hogar', 'Deportes', 'Servicios']
  .map((nombre, i) => ({ id: i + 1, nombre }));

export const EMPRESA_EJEMPLO = { rut: '76123456-0', nombre: 'Digitel' };

export const USUARIO_EJEMPLO = {
  run: '11111111-1',
  nombreCompleto: 'Juan Ignacio Pérez Gonzáles',
  correo: 'juanperez@correo.com',
  fechaNacimiento: '1995-05-20',
};
