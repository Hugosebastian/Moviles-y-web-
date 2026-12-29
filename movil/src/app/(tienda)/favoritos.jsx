// Pantalla /favoritos: productos marcados con el corazón.
import Catalogo from '../../components/templates/Catalogo';
import { useTienda } from '../../datos/tienda';

export default function Favoritos() {
  const { publicaciones, favoritos } = useTienda();
  return (
    <Catalogo
      titulo="Mis favoritos" items={publicaciones.filter(p => favoritos.includes(p.id))}
      vacio="Toca el corazón de un producto para guardarlo aquí."
    />
  );
}
