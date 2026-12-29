// Lista de tarjetas en dos columnas. Al deslizar hacia abajo vuelve a consultar la API.
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTienda } from '../../datos/tienda';
import { COLORES, FUENTES } from '../../tema';
import Aviso from '../atoms/Aviso';
import AppButton from '../atoms/Button';
import Encabezado from '../molecules/Encabezado';
import TarjetaProducto from '../molecules/TarjetaProducto';

export default function Catalogo({ titulo, items, vacio }) {
  const margen = useSafeAreaInsets();
  const { cargando, error, recargar } = useTienda();
  return (
    <View style={{ flex: 1, backgroundColor: COLORES.blanco }}>
      <Encabezado />
      <FlatList
        data={items} numColumns={2} keyExtractor={i => String(i.id)}
        renderItem={({ item }) => <TarjetaProducto item={item} />}
        columnWrapperStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 12, gap: 16, paddingBottom: margen.bottom + 16 }}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={recargar} colors={[COLORES.naranja]} />}
        ListHeaderComponent={titulo ? <Text style={estilos.titulo} accessibilityRole="header">{titulo}</Text> : null}
        ListEmptyComponent={cargando ? <Text style={estilos.texto}>Cargando...</Text> : error ? (
          <View style={{ gap: 12, paddingTop: 30 }}>
            <Aviso texto={error} />
            <AppButton label="Reintentar" onPress={recargar} style={{ alignSelf: 'center' }} />
          </View>
        ) : <Text style={estilos.texto}>{vacio}</Text>}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: FUENTES.negra, fontSize: 18 },
  texto: { fontFamily: FUENTES.normal, fontSize: 15, textAlign: 'center', paddingTop: 40 },
});
