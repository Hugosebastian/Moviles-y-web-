// Pantalla /ofertas: publicaciones con un precio anterior mayor que el actual.
import Catalogo from '../../components/templates/Catalogo';
import { MODO_EJEMPLO } from '../../datos/api';
import { enOferta, useTienda } from '../../datos/tienda';

export default function Ofertas() {
  const { publicaciones } = useTienda();
  return (
    <Catalogo
      titulo="Ofertas" items={publicaciones.filter(enOferta)}
      vacio={MODO_EJEMPLO ? 'Por ahora no hay ofertas.' : 'La API todavía no entrega ofertas.'}
    />
  );
}
