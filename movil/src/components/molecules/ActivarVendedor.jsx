import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { FUENTES } from '../../tema';
import Aviso from '../atoms/Aviso';
import AppButton from '../atoms/Button';
import Campo from '../atoms/Campo';

// La API asigna el rol Emprendedor al crear la empresa, pero el token anterior no lo
// incluye. Se pide la contraseña una vez para obtener un token nuevo con ese rol.
export default function ActivarVendedor({ onSubmit }) {
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const activar = async () => {
    if (enviando) return;
    if (!contrasena) return setError('Ingresa tu contraseña.');
    setError('');
    setEnviando(true);
    try {
      await onSubmit(contrasena);
    } catch (e) {
      setError(e.message);
      setEnviando(false);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <Text style={estilos.titulo} accessibilityRole="header">Tu empresa está registrada</Text>
      <Text style={estilos.texto}>Confirma tu contraseña para activar tu perfil de vendedor.</Text>
      <Campo
        etiqueta="Contraseña" placeholder="Introduce tu contraseña" secreto value={contrasena}
        onChangeText={t => { setContrasena(t); setError(''); }}
        autoCapitalize="none" autoComplete="current-password" onSubmitEditing={activar}
      />
      <Aviso texto={error} />
      <AppButton label="Activar" onPress={activar} loading={enviando} style={{ alignSelf: 'center', minWidth: 160 }} />
    </View>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: FUENTES.media, fontSize: 18 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
});
