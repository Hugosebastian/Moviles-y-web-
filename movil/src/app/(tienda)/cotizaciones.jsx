// Pantalla /cotizaciones: cotizaciones que solicitó la persona.
import { Text } from 'react-native-paper';
import Marco from '../../components/templates/Marco';
import Titulo from '../../components/atoms/Titulo';
import Espera from '../../components/molecules/Espera';
import ResumenCotizacion from '../../components/molecules/ResumenCotizacion';
import { api } from '../../datos/api';
import { useConsulta } from '../../useConsulta';

export default function Cotizaciones() {
  const { datos, error, recargar } = useConsulta(api.cotizaciones);
  return (
    <Marco>
      <Titulo>Mis cotizaciones</Titulo>
      {(!datos || error) && <Espera error={error} onReintentar={recargar} />}
      {datos?.length === 0 && <Text style={{ textAlign: 'center' }}>Todavía no pides cotizaciones.</Text>}
      {datos?.map(c => <ResumenCotizacion key={c.id} cotizacion={c} />)}
    </Marco>
  );
}
