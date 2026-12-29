// Pantalla /chats: conversaciones como comprador y como vendedor.
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Marco from '../../components/templates/Marco';
import ImagenProducto from '../../components/atoms/ImagenProducto';
import Titulo from '../../components/atoms/Titulo';
import Espera from '../../components/molecules/Espera';
import { api } from '../../datos/api';
import { COLORES, FUENTES } from '../../tema';
import { useConsulta } from '../../useConsulta';

export default function Chats() {
  const { datos: chats, error, recargar } = useConsulta(api.conversaciones);
  return (
    <Marco>
      <Titulo>Chats</Titulo>
      {(!chats || error) && <Espera error={error} onReintentar={recargar} />}
      {chats?.length === 0 && (
        <Text style={{ textAlign: 'center' }}>Todavía no tienes mensajes. Abre una publicación y toca Preguntar.</Text>
      )}
      {chats?.map(c => (
        <Pressable
          key={c.id} style={estilos.chat} accessibilityRole="button"
          onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.id } })}
        >
          <ImagenProducto item={c.publicacion} tamano={54} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[estilos.texto, { fontFamily: FUENTES.seminegrita }]}>{c.otro}</Text>
            <Text style={estilos.texto}>{c.publicacion.titulo}</Text>
            <Text style={[estilos.texto, { color: COLORES.textoSuave }]} numberOfLines={1}>{c.mensajes.at(-1).texto}</Text>
          </View>
        </Pressable>
      ))}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  chat: { flexDirection: 'row', gap: 10, borderWidth: 1, borderColor: COLORES.azul, padding: 10 },
  texto: { fontFamily: FUENTES.normal, fontSize: 13 },
});
