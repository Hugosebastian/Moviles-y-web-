// Pantalla /inicio: catálogo filtrado por el buscador y la categoría del encabezado.
import Catalogo from '../../components/templates/Catalogo';
import { useTienda } from '../../datos/tienda';
import { normalizar } from '../../utiles';

export default function Inicio() {
  const { publicaciones, busqueda, categoria } = useTienda();
  const palabras = normalizar(busqueda);
  const visibles = publicaciones.filter(p =>
    (!categoria || normalizar(p.categoria) === normalizar(categoria)) &&
    (!palabras || normalizar(`${p.titulo} ${p.categoria ?? ''} ${p.empresaNombre ?? ''}`).includes(palabras)));
  return (
    <Catalogo
      items={visibles}
      vacio={palabras || categoria ? 'No encontramos publicaciones con ese filtro.' : 'Todavía no hay publicaciones.'}
    />
  );
}
