// Encabezado naranja del diseño: accesos, buscador y menú de categorías.
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MODO_EJEMPLO } from '../../datos/api';
import { useSesion } from '../../datos/sesion';
import { useTienda } from '../../datos/tienda';
import { COLORES, FUENTES } from '../../tema';
import BotonIcono from '../atoms/BotonIcono';

function Enlace({ texto, onPress }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button">
      <Text style={estilos.enlace}>{texto}</Text>
    </Pressable>
  );
}

export default function Encabezado() {
  const margen = useSafeAreaInsets();
  const { esAdmin } = useSesion();
  const ruta = usePathname();
  const { carrito, busqueda, setBusqueda, categorias, categoria, setCategoria } = useTienda();
  const [menu, setMenu] = useState(false);
  const unidades = carrito.reduce((s, x) => s + x.cantidad, 0);

  const irInicio = () => { if (ruta !== '/inicio') router.navigate('/inicio'); };
  const elegir = nombre => { setCategoria(nombre); setMenu(false); irInicio(); };

  return (
    <View style={[estilos.barra, { paddingTop: margen.top + 8 }]}>
      <View style={estilos.superior}>
        <Pressable
          onPress={() => { setBusqueda(''); setCategoria(null); irInicio(); }}
          accessibilityRole="button" accessibilityLabel="Ir al inicio"
        >
          <Image source={require('../../../assets/logo.png')} style={estilos.logo} />
        </Pressable>
        <View style={{ flex: 1, gap: 10 }}>
          <View style={estilos.acciones}>
            <Enlace texto="MIS COMPRAS" onPress={() => router.navigate('/compras')} />
            <View>
              <BotonIcono nombre="carrito" etiqueta={`Carrito, ${unidades} productos`} onPress={() => router.navigate('/carrito')} />
              {unidades > 0 && <View pointerEvents="none" style={estilos.contador}><Text style={estilos.contadorTexto}>{unidades}</Text></View>}
            </View>
            <Enlace texto="Mis ventas" onPress={() => router.navigate('/ventas')} />
            <BotonIcono nombre="corazon" etiqueta="Favoritos" onPress={() => router.navigate('/favoritos')} />
            <BotonIcono nombre="cuenta" tamano={30} etiqueta="Mi perfil" onPress={() => router.navigate('/perfil')} />
          </View>
          <TextInput
            value={busqueda} onChangeText={setBusqueda} onSubmitEditing={irInicio}
            placeholder="Buscar productos, marcas y más..." placeholderTextColor="#555"
            accessibilityLabel="Buscar productos" returnKeyType="search" style={estilos.buscador}
          />
        </View>
      </View>
      <View style={estilos.menu}>
        <Enlace texto={categoria ? categoria.toUpperCase() : 'CATEGORÍAS'} onPress={() => setMenu(true)} />
        <Enlace texto="OFERTAS" onPress={() => router.navigate('/ofertas')} />
        <Enlace texto="VENDER" onPress={() => router.navigate('/vender')} />
        <Enlace texto="AYUDA" onPress={() => router.navigate('/ayuda')} />
        {esAdmin && <Enlace texto="ADMIN" onPress={() => router.navigate('/admin')} />}
      </View>
      {MODO_EJEMPLO && <Text style={estilos.ejemplo}>Modo de ejemplo: los datos no son reales</Text>}

      <Modal visible={menu} transparent animationType="fade" onRequestClose={() => setMenu(false)}>
        <Pressable style={estilos.velo} onPress={() => setMenu(false)} accessibilityLabel="Cerrar categorías">
          <View style={[estilos.lista, { marginTop: margen.top + 130 }]}>
            <ScrollView>
              {[{ id: 0, nombre: null }, ...categorias].map(c => (
                <Pressable key={c.id} onPress={() => elegir(c.nombre)} style={estilos.opcion} accessibilityRole="button">
                  <Text style={[estilos.opcionTexto, c.nombre === categoria && { fontFamily: FUENTES.negra }]}>
                    {c.nombre ?? 'Todas'}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: { backgroundColor: COLORES.naranja, paddingHorizontal: 10, borderBottomWidth: 1 },
  superior: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  logo: { width: 72, height: 72 },
  acciones: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  enlace: { fontFamily: FUENTES.normal, fontSize: 12, color: COLORES.negro },
  buscador: {
    height: 40, borderRadius: 20, backgroundColor: COLORES.blanco, paddingHorizontal: 16,
    paddingVertical: 0, fontFamily: FUENTES.normal, fontSize: 14, color: COLORES.negro,
  },
  menu: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 14 },
  contador: {
    position: 'absolute', top: -6, right: -8, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 3,
    backgroundColor: COLORES.negro, alignItems: 'center', justifyContent: 'center',
  },
  contadorTexto: { color: COLORES.blanco, fontSize: 10, fontFamily: FUENTES.seminegrita },
  ejemplo: { textAlign: 'center', fontFamily: FUENTES.media, fontSize: 12, paddingBottom: 8 },
  velo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  lista: { marginLeft: 16, width: 220, maxHeight: 360, backgroundColor: COLORES.blanco, borderWidth: 2, borderRadius: 10 },
  opcion: { minHeight: 46, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  opcionTexto: { fontFamily: FUENTES.normal, fontSize: 15 },
});
