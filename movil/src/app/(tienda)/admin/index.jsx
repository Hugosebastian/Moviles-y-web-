// Pantalla /admin: totales con GET /api/admin/resumen y accesos a cada gestión.
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import MarcoAdmin from '../../../components/templates/MarcoAdmin';
import Icono from '../../../components/atoms/Icono';
import Espera from '../../../components/molecules/Espera';
import GraficoCrecimiento from '../../../components/molecules/GraficoCrecimiento';
import { api } from '../../../datos/api';
import { esServicio, useTienda } from '../../../datos/tienda';
import { COLORES, FUENTES } from '../../../tema';
import { useConsulta } from '../../../useConsulta';

const GESTIONES = [
  ['usuarios', 'Gestionar usuarios', 'Perfiles, roles y estado de cuenta', { pathname: '/admin/usuarios' }],
  ['caja', 'Gestionar productos', 'Catálogo, precio y stock', { pathname: '/admin/publicaciones', params: { tipo: 'producto' } }],
  ['servicio', 'Gestionar servicios', 'Precio y disponibilidad', { pathname: '/admin/publicaciones', params: { tipo: 'servicio' } }],
];

export default function PanelAdmin() {
  const { categorias } = useTienda();
  const { datos, error, recargar } = useConsulta(api.adminResumen);
  if (!datos || error) return <MarcoAdmin titulo="Panel de administrador"><Espera error={error} onReintentar={recargar} /></MarcoAdmin>;

  const servicios = datos.publicaciones.filter(esServicio).length;
  const totales = [
    ['usuarios', 'Usuarios registrados', datos.usuarios.length],
    ['caja', 'Productos publicados', datos.publicaciones.length - servicios],
    ['servicio', 'Servicios publicados', servicios],
    ['carpeta', 'Categorías disponibles', categorias.length],
  ];

  return (
    <MarcoAdmin titulo="Panel de administrador">
      <View style={estilos.totales}>
        {totales.map(([icono, nombre, total]) => (
          <View key={nombre} style={estilos.total}>
            <View style={estilos.icono}><Icono nombre={icono} color={COLORES.naranja} /></View>
            <Text style={estilos.texto}>{nombre}</Text>
            <Text style={{ fontFamily: FUENTES.seminegrita, fontSize: 18 }}>{total}</Text>
          </View>
        ))}
      </View>
      {/* La API no entrega la fecha de registro: el gráfico solo aparece con datos de ejemplo. */}
      {datos.crecimiento && <GraficoCrecimiento valores={datos.crecimiento} />}
      {GESTIONES.map(([icono, nombre, detalle, destino]) => (
        <Pressable key={nombre} style={estilos.gestion} accessibilityRole="button" onPress={() => router.push(destino)}>
          <Icono nombre={icono} color={COLORES.naranja} tamano={30} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: FUENTES.seminegrita, fontSize: 14 }}>{nombre}</Text>
            <Text style={estilos.texto}>{detalle}</Text>
          </View>
        </Pressable>
      ))}
    </MarcoAdmin>
  );
}

const borde = { borderWidth: 1, borderColor: COLORES.separador, borderRadius: 16 };
const estilos = StyleSheet.create({
  totales: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  total: { ...borde, flexGrow: 1, flexBasis: '45%', padding: 14, gap: 6 },
  icono: { alignSelf: 'flex-start', backgroundColor: '#fff1e6', borderRadius: 8, padding: 8 },
  texto: { fontFamily: FUENTES.normal, fontSize: 13, color: COLORES.textoSuave },
  gestion: { ...borde, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
});
