// Lo que se muestra mientras llegan los datos de una consulta, o si falla.
import { Text } from 'react-native-paper';
import Aviso from '../atoms/Aviso';
import AppButton from '../atoms/Button';

export default function Espera({ error, onReintentar }) {
  if (!error) return <Text style={{ textAlign: 'center' }}>Cargando...</Text>;
  return (
    <>
      <Aviso texto={error} />
      <AppButton label="Reintentar" onPress={onReintentar} style={{ alignSelf: 'center' }} />
    </>
  );
}
