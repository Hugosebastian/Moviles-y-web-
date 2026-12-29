// Pantalla /registro: valida los datos y crea la cuenta con POST /api/usuarios.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Acceso from '../components/templates/Acceso';
import Aviso from '../components/atoms/Aviso';
import AppButton from '../components/atoms/Button';
import Campo from '../components/atoms/Campo';
import { api, MODO_EJEMPLO } from '../datos/api';
import { FUENTES } from '../tema';
import { correoValido, edad, fechaISO, formatearFecha, formatearRun, runValido } from '../utiles';

const VACIO = { nombre: '', correo: '', run: '', fecha: '', clave: '', repetir: '' };

function validar(d) {
  const e = {};
  const iso = fechaISO(d.fecha);
  if (d.nombre.trim().length < 2 || d.nombre.trim().length > 100) e.nombre = 'Escribe tu nombre completo.';
  if (!correoValido(d.correo.trim())) e.correo = 'Escribe un correo válido.';
  if (!runValido(d.run)) e.run = 'El RUN no es válido.';
  if (!iso || iso < '1940-01-01') e.fecha = 'Escribe una fecha válida: DD/MM/AAAA.';
  else if (edad(iso) < 14) e.fecha = 'Debes tener al menos 14 años.';
  if (d.clave.length < 8) e.clave = 'Usa al menos 8 caracteres.';
  if (d.repetir !== d.clave) e.repetir = 'Las contraseñas no coinciden.';
  return e;
}

export default function Registro() {
  const [datos, setDatos] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [fallo, setFallo] = useState('');
  const [enviando, setEnviando] = useState(false);

  const campo = (clave, formato = t => t) => ({
    value: datos[clave],
    error: errores[clave],
    onChangeText: t => {
      setDatos(d => ({ ...d, [clave]: formato(t) }));
      setErrores(e => ({ ...e, [clave]: undefined }));
    },
  });

  const registrar = async () => {
    if (enviando) return;
    const encontrados = validar(datos);
    setErrores(encontrados);
    setFallo(Object.keys(encontrados).length ? 'Revisa los campos marcados.' : '');
    if (Object.keys(encontrados).length) return;
    if (MODO_EJEMPLO) return setFallo('Conecta la app a la API para crear cuentas.');
    setEnviando(true);
    try {
      await api.registrar({
        run: datos.run,
        nombreCompleto: datos.nombre.trim(),
        correo: datos.correo.trim(),
        clave: datos.clave,
        fechaNacimiento: fechaISO(datos.fecha),
      });
      router.dismissTo({ pathname: '/', params: { registrado: '1' } });
    } catch (e) {
      setFallo(e.message);
      setEnviando(false);
    }
  };

  return (
    <Acceso>
      <View style={{ gap: 4 }}>
        <Text style={estilos.titulo} accessibilityRole="header">Registro</Text>
        <Text style={estilos.texto}>Rellena con tus datos</Text>
      </View>
      <Campo etiqueta="Nombre completo" placeholder="Ej: Juan Ignacio Pérez" autoComplete="name" {...campo('nombre')} />
      <Campo
        etiqueta="Correo electrónico" placeholder="Ej: juanperez@correo.com" keyboardType="email-address"
        autoCapitalize="none" autoCorrect={false} autoComplete="email" {...campo('correo')}
      />
      <Campo etiqueta="RUN" placeholder="Ej: 11111111-1" autoCapitalize="characters" autoCorrect={false} {...campo('run', formatearRun)} />
      <Campo etiqueta="Fecha de nacimiento" placeholder="DD/MM/AAAA" keyboardType="number-pad" {...campo('fecha', formatearFecha)} />
      <Campo etiqueta="Contraseña" placeholder="Introduce tu contraseña" secreto autoCapitalize="none" autoComplete="new-password" {...campo('clave')} />
      <Campo etiqueta="Confirmar contraseña" placeholder="Repite tu contraseña" secreto autoCapitalize="none" autoComplete="new-password" {...campo('repetir')} />
      <Text style={estilos.texto}>Tu cuenta se crea con perfil de Cliente.</Text>
      <Aviso texto={fallo} />
      <AppButton label="Registrar datos" onPress={registrar} loading={enviando} style={{ alignSelf: 'center', minWidth: 216 }} />
      <Pressable onPress={() => router.dismissTo('/')} accessibilityRole="link" hitSlop={10} style={{ alignSelf: 'center' }}>
        <Text style={estilos.texto}>Ya tengo cuenta</Text>
      </Pressable>
    </Acceso>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: FUENTES.negraCursiva, fontSize: 24 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
});
