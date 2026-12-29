// Pantalla /vender: pide registrar la empresa la primera vez y luego muestra el formulario
// para publicar con POST /api/publicaciones.
import { useEffect } from 'react';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Marco from '../../components/templates/Marco';
import ActivarVendedor from '../../components/molecules/ActivarVendedor';
import FormularioEmpresa from '../../components/molecules/FormularioEmpresa';
import FormularioPublicacion from '../../components/molecules/FormularioPublicacion';
import Aviso from '../../components/atoms/Aviso';
import AppButton from '../../components/atoms/Button';
import { api, COMUNA_PRUEBA, MODO_EJEMPLO } from '../../datos/api';
import { useSesion } from '../../datos/sesion';
import { useTienda } from '../../datos/tienda';
import { COLORES } from '../../tema';

export default function Vender() {
  const { sesion, entrar, conToken, esVendedor } = useSesion();
  const { empresas, errorEmpresas, cargarEmpresas, categorias, cargando, recargar } = useTienda();

  useEffect(() => { cargarEmpresas(); }, [cargarEmpresas]);

  const crearEmpresa = async datos => {
    await conToken(t => api.crearEmpresa(t, { ...datos, comunaId: COMUNA_PRUEBA }));
    await cargarEmpresas();
  };

  const activar = async contrasena => {
    if (!await entrar(sesion.usuario.run, contrasena)) {
      throw new Error('Tu cuenta todavía no tiene el perfil Emprendedor. Pide al administrador que lo asigne.');
    }
  };

  const publicar = async datos => {
    if (MODO_EJEMPLO) throw new Error('Conecta la app a la API para publicar.');
    await conToken(t => api.crearPublicacion(t, datos));
    await recargar();
  };

  let contenido;
  if (!empresas) {
    contenido = errorEmpresas ? (
      <>
        <Aviso texto={errorEmpresas} />
        <AppButton label="Reintentar" onPress={cargarEmpresas} style={{ alignSelf: 'center' }} />
      </>
    ) : <Text>Cargando...</Text>;
  } else if (!empresas.length) {
    contenido = <FormularioEmpresa usuario={sesion.usuario} onSubmit={crearEmpresa} />;
  } else if (!esVendedor) {
    contenido = <ActivarVendedor onSubmit={activar} />;
  } else if (!categorias.length) {
    contenido = cargando ? <Text>Cargando...</Text> : (
      <>
        <Aviso texto="No se pudieron cargar las categorías." />
        <AppButton label="Reintentar" onPress={recargar} style={{ alignSelf: 'center' }} />
      </>
    );
  } else {
    contenido = (
      <>
        <FormularioPublicacion empresas={empresas} categorias={categorias} onSubmit={publicar} />
        <AppButton
          label="Ver mis publicaciones" color={COLORES.blanco} style={{ borderWidth: 2, borderRadius: 10 }}
          onPress={() => router.navigate('/publicaciones')}
        />
      </>
    );
  }
  return <Marco>{contenido}</Marco>;
}
