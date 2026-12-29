// Pantalla /perfil: consulta y edita los datos con GET y PUT /api/perfil.
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Marco from '../../components/templates/Marco';
import Aviso from '../../components/atoms/Aviso';
import AppButton from '../../components/atoms/Button';
import Campo from '../../components/atoms/Campo';
import Icono from '../../components/atoms/Icono';
import { api, HAY_COMPRAS, MODO_EJEMPLO } from '../../datos/api';
import { useSesion } from '../../datos/sesion';
import { COLORES, FUENTES } from '../../tema';
import { correoValido, fechaVisible } from '../../utiles';

export default function Perfil() {
  const { sesion, salir, esVendedor, esAdmin } = useSesion();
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
      const datos = await api.perfil(token);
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
  const enlaces = [
    esAdmin && ['Panel de administrador', () => router.navigate('/admin')],
    esVendedor && ['Mis publicaciones', () => router.navigate('/publicaciones')],
    HAY_COMPRAS && ['Mensajes', () => router.navigate('/chats')],
    HAY_COMPRAS && ['Mis cotizaciones', () => router.navigate('/cotizaciones')],
    MODO_EJEMPLO && ['Restablecer datos de ejemplo', async () => { await api.restablecer(); salir(); }],
    ['Cerrar sesión', salir],
  ].filter(Boolean);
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
          <AppButton label="Guardar cambios" onPress={guardar} loading={guardando} disabled={sinCambios} style={estilos.boton} />
        </>
      ) : aviso ? (
        <>
          <Aviso {...aviso} />
          <AppButton label="Reintentar" onPress={cargar} style={estilos.boton} />
        </>
      ) : <Text style={estilos.nombre}>Cargando...</Text>}
      {enlaces.map(([texto, accion]) => (
        <AppButton key={texto} label={texto} color={COLORES.blanco} style={[estilos.boton, { borderWidth: 2 }]} onPress={accion} />
      ))}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  nombre: { fontFamily: FUENTES.normal, fontSize: 15 },
  titulo: { fontFamily: FUENTES.seminegrita, fontSize: 16 },
  boton: { alignSelf: 'center', minWidth: 190, borderRadius: 50 },
});
