// Pantalla /ayuda: preguntas frecuentes. Al tocar una pregunta se abre su respuesta.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import Marco from '../../components/templates/Marco';
import Titulo from '../../components/atoms/Titulo';
import { COLORES, FUENTES } from '../../tema';

const PREGUNTAS = [
  ['¿Cómo comprar?', 'Busca una publicación, abre su detalle y agrégala al carrito. En el carrito elige la región de despacho y el medio de pago. Las compras son de prueba: no se cobra dinero.'],
  ['¿Cómo publicar?', 'Toca VENDER. La primera vez debes registrar tu empresa. Después elige producto o servicio y completa los campos.'],
  ['¿Cómo revisar mis ventas?', 'Toca Mis ventas para ver quién te compró y cambiar el estado de cada venta. Para editar precio o stock, abre tu perfil y toca Mis publicaciones.'],
  ['¿Cómo hablo con el vendedor?', 'Abre la publicación y toca Preguntar. Tus conversaciones quedan en Mi perfil, en Mensajes.'],
  ['¿Qué hago si tengo un problema?', 'Escribe al vendedor desde la publicación. La app todavía no tiene un equipo de soporte.'],
];

export default function Ayuda() {
  const [abierta, setAbierta] = useState(null);
  return (
    <Marco>
      <Titulo>Centro de ayuda</Titulo>
      {PREGUNTAS.map(([pregunta, respuesta], i) => (
        <View key={pregunta} style={estilos.caja}>
          <Pressable
            style={estilos.pregunta} accessibilityRole="button" accessibilityState={{ expanded: abierta === i }}
            onPress={() => setAbierta(abierta === i ? null : i)}
          >
            <Text style={estilos.titulo}>{pregunta}</Text>
            <Text style={estilos.titulo}>{abierta === i ? '−' : '+'}</Text>
          </Pressable>
          {abierta === i && <Text style={estilos.respuesta}>{respuesta}</Text>}
        </View>
      ))}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  caja: { borderWidth: 2, borderColor: COLORES.naranja, borderRadius: 10, paddingHorizontal: 12 },
  pregunta: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titulo: { fontFamily: FUENTES.seminegrita, fontSize: 14 },
  respuesta: { fontFamily: FUENTES.normal, fontSize: 14, lineHeight: 20, paddingBottom: 12 },
});
