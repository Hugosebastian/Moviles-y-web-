import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Marco from '../../componentes/Marco';
import { Aviso, Boton, Campo, Icono } from '../../componentes/basicos';
import { api, MODO_EJEMPLO } from '../../datos/api';
import { USUARIO_EJEMPLO } from '../../datos/ejemplos';
import { useSesion } from '../../datos/sesion';
import { COLORES, FUENTES } from '../../tema';
import { correoValido, fechaVisible } from '../../utiles';

export default function Perfil() {
  const { sesion, salir } = useSesion();
  const token = sesion?.token;
  const [perfil, setPerfil] = useState(null);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [aviso, setAviso] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // Con un token vencido (dura 2 horas) se vuelve a pedir el inicio de sesión.
  const fallar = useCallback(e => {
    if (e.estado === 401) salir();
    else setAviso({ tipo: 'error', texto: e.message });
  }, [salir]);

  const cargar = useCallback(async () => {
    setAviso(null);
    try {
      const datos = MODO_EJEMPLO ? USUARIO_EJEMPLO : await api.perfil(token);
      setPerfil(datos);
      setNombre(datos.nombreCompleto);
      setCorreo(datos.correo);
    } catch (e) {
      fallar(e);
    }
  }, [token, fallar]);

  useEffect(() => { cargar(); }, [cargar]);

  const guardar = async () => {
    const cambios = { nombreCompleto: nombre.trim(), correo: correo.trim() };
    if (cambios.nombreCompleto.length < 2 || cambios.nombreCompleto.length > 100) {
      return setAviso({ tipo: 'error', texto: 'Escribe tu nombre completo.' });
    }
    if (!correoValido(cambios.correo)) return setAviso({ tipo: 'error', texto: 'Escribe un correo válido.' });
    if (MODO_EJEMPLO) return setAviso({ tipo: 'error', texto: 'Conecta la app a la API para guardar cambios.' });
    setGuardando(true);
    setAviso(null);
    try {
      const nuevo = await api.actualizarPerfil(token, cambios);
      setPerfil(p => ({ ...p, ...nuevo }));
      setAviso({ tipo: 'exito', texto: 'Cambios guardados.' });
    } catch (e) {
      fallar(e);
    } finally {
      setGuardando(false);
    }
  };

  const lapiz = <Icono nombre="lapiz" />;
  const sinCambios = nombre.trim() === perfil?.nombreCompleto && correo.trim() === perfil?.correo;

  return (
    <Marco>
      {perfil ? (
        <>
          <Text style={estilos.nombre}>{perfil.nombreCompleto}</Text>
          <Text style={estilos.titulo} accessibilityRole="header">DATOS PERSONALES</Text>
          <Campo etiqueta="Nombre completo" value={nombre} onChangeText={setNombre} derecha={lapiz} autoComplete="name" />
          <Campo etiqueta="Correo electrónico" value={correo} onChangeText={setCorreo} derecha={lapiz} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          <Campo etiqueta="RUN" value={perfil.run} editable={false} />
          <Campo etiqueta="Fecha de nacimiento" value={fechaVisible(perfil.fechaNacimiento)} editable={false} />
          <Aviso {...aviso} />
          <Boton titulo="Guardar cambios" onPress={guardar} cargando={guardando} disabled={sinCambios} style={estilos.boton} />
        </>
      ) : aviso ? (
        <>
          <Aviso {...aviso} />
          <Boton titulo="Reintentar" onPress={cargar} style={estilos.boton} />
        </>
      ) : <Text style={estilos.nombre}>Cargando...</Text>}
      <Boton titulo="Cerrar sesión" onPress={salir} color={COLORES.blanco} style={[estilos.boton, { borderWidth: 2 }]} />
    </Marco>
  );
}

const estilos = StyleSheet.create({
  nombre: { fontFamily: FUENTES.normal, fontSize: 15 },
  titulo: { fontFamily: FUENTES.seminegrita, fontSize: 16 },
  boton: { alignSelf: 'center', minWidth: 190, borderRadius: 50 },
});
