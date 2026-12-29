import { useState } from 'react';
import { View } from 'react-native';
import { formatearRun, runValido } from '../../utiles';
import Aviso from '../atoms/Aviso';
import AppButton from '../atoms/Button';
import Campo from '../atoms/Campo';

// onSubmit(run, contrasena) debe rechazar con un Error si el inicio de sesión falla.
export default function LoginForm({ onSubmit }) {
  const [run, setRun] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const ingresar = async () => {
    if (enviando) return;
    if (!runValido(run)) return setError('Ingresa un RUN válido.');
    if (!contrasena) return setError('Ingresa tu contraseña.');
    setError('');
    setEnviando(true);
    try {
      await onSubmit(run, contrasena);
    } catch (e) {
      setError(e.message);
      setEnviando(false);
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <Campo
        etiqueta="RUN" placeholder="11111111-1" value={run}
        onChangeText={t => { setRun(formatearRun(t)); setError(''); }}
        autoCapitalize="characters" autoCorrect={false} autoComplete="username"
      />
      <Campo
        etiqueta="Contraseña" placeholder="Introduce tu contraseña" secreto value={contrasena}
        onChangeText={t => { setContrasena(t); setError(''); }}
        autoCapitalize="none" autoComplete="current-password" onSubmitEditing={ingresar}
      />
      <Aviso texto={error} />
      <AppButton label="Ingresar" onPress={ingresar} loading={enviando} style={{ alignSelf: 'center', minWidth: 160 }} />
    </View>
  );
}
