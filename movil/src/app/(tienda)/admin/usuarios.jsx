// Pantalla /admin/usuarios: busca cuentas y las bloquea o activa con
// PATCH /api/admin/usuarios/:run/estado.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import MarcoAdmin from '../../../components/templates/MarcoAdmin';
import Aviso from '../../../components/atoms/Aviso';
import AppButton from '../../../components/atoms/Button';
import Campo from '../../../components/atoms/Campo';
import Confirmacion from '../../../components/molecules/Confirmacion';
import Espera from '../../../components/molecules/Espera';
import { api } from '../../../datos/api';
import { useSesion } from '../../../datos/sesion';
import { COLORES, FUENTES } from '../../../tema';
import { useConsulta } from '../../../useConsulta';
import { normalizar } from '../../../utiles';

const PAGINA = 20;

export default function AdminUsuarios() {
  const { sesion, conToken } = useSesion();
  const { datos, error, recargar } = useConsulta(api.adminResumen);
  const [filtro, setFiltro] = useState('');
  const [limite, setLimite] = useState(PAGINA);
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [bloquear, setBloquear] = useState(null); // usuario por confirmar

  const cambiar = async (run, estado) => {
    setAviso('');
    setOcupado(true);
    try {
      await conToken(t => api.adminEstadoUsuario(t, run, estado));
      await recargar();
    } catch (e) {
      setAviso(e.message);
    } finally {
      setOcupado(false);
    }
  };

  if (!datos || error) return <MarcoAdmin titulo="Gestionar usuarios"><Espera error={error} onReintentar={recargar} /></MarcoAdmin>;
  const visibles = datos.usuarios.filter(u =>
    normalizar(`${u.nombreCompleto} ${u.run} ${u.correo}`).includes(normalizar(filtro)));

  return (
    <MarcoAdmin titulo="Gestionar usuarios">
      <Campo etiqueta="Buscar usuario" placeholder="Nombre, RUN o correo" value={filtro} onChangeText={setFiltro} autoCorrect={false} />
      <Aviso texto={aviso} />
      {!visibles.length && <Text>No encontramos usuarios.</Text>}
      {visibles.slice(0, limite).map(u => {
        const activa = u.estadoCuenta === 'Activa';
        return (
          <View key={u.run} style={estilos.tarjeta}>
            <Text style={{ fontFamily: FUENTES.seminegrita, fontSize: 14 }}>{u.nombreCompleto}</Text>
            <Text style={estilos.texto}>{u.run} · {u.correo}</Text>
            <Text style={estilos.texto}>Perfil: {u.tipoPerfil.join(', ') || 'sin perfil'}</Text>
            <Text style={[estilos.texto, { color: activa ? '#1b7f3a' : COLORES.rojo }]}>Cuenta {u.estadoCuenta.toLowerCase()}</Text>
            {u.run !== sesion.usuario.run && (
              <AppButton
                label={activa ? 'Bloquear' : 'Activar'} color={activa ? COLORES.blanco : COLORES.verde} disabled={ocupado}
                style={{ borderWidth: 1 }} onPress={() => (activa ? setBloquear(u) : cambiar(u.run, 'Activa'))}
              />
            )}
          </View>
        );
      })}
      {visibles.length > limite && <AppButton label="Ver más" onPress={() => setLimite(limite + PAGINA)} />}
      <Confirmacion
        visible={Boolean(bloquear)} titulo="¿Bloquear esta cuenta?" accion="Sí, bloquear"
        texto={`${bloquear?.nombreCompleto} no podrá usar CompraVenta hasta que actives su cuenta.`}
        onCerrar={() => setBloquear(null)} onConfirmar={() => cambiar(bloquear.run, 'Bloqueada')}
      />
    </MarcoAdmin>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderColor: COLORES.separador, borderRadius: 16, padding: 14, gap: 6 },
  texto: { fontFamily: FUENTES.normal, fontSize: 13 },
});
