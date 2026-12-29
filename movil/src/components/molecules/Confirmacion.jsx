// Pregunta antes de una acción que no se puede deshacer.
import { Dialog, Portal, Text } from 'react-native-paper';
import { COLORES, FUENTES } from '../../tema';
import AppButton from '../atoms/Button';

export default function Confirmacion({ visible, titulo, texto, accion, onConfirmar, onCerrar }) {
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCerrar} style={{ backgroundColor: COLORES.blanco }}>
        <Dialog.Title>{titulo}</Dialog.Title>
        <Dialog.Content><Text style={{ fontFamily: FUENTES.normal, fontSize: 14 }}>{texto}</Text></Dialog.Content>
        <Dialog.Actions>
          <AppButton label="Volver" color={COLORES.blanco} onPress={onCerrar} />
          <AppButton label={accion} color="#ff383c" onPress={() => { onCerrar(); onConfirmar(); }} />
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
