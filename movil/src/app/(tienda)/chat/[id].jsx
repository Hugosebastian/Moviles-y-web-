// Pantalla /chat/:id: mensajes entre comprador y vendedor sobre una publicación.
import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Aviso from '../../../components/atoms/Aviso';
import BotonIcono from '../../../components/atoms/BotonIcono';
import ImagenProducto from '../../../components/atoms/ImagenProducto';
import Encabezado from '../../../components/molecules/Encabezado';
import Espera from '../../../components/molecules/Espera';
import { api } from '../../../datos/api';
import { useSesion } from '../../../datos/sesion';
import { COLORES, FUENTES } from '../../../tema';
import { useConsulta } from '../../../useConsulta';
import { fechaLocal, horaLocal } from '../../../utiles';

export default function Chat() {
  const { id } = useLocalSearchParams();
  const margen = useSafeAreaInsets();
  const { sesion, conToken } = useSesion();
  const { datos: chat, setDatos, error, recargar } = useConsulta(useCallback(t => api.conversacion(t, id), [id]));
  const [texto, setTexto] = useState('');
  const [fallo, setFallo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const lista = useRef(null);

  const enviar = async () => {
    const mensaje = texto.trim();
    if (!mensaje || enviando) return;
    setFallo('');
    setEnviando(true);
    try {
      setDatos(await conToken(t => api.enviarMensaje(t, id, mensaje)));
      setTexto('');
    } catch (e) {
      setFallo(e.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORES.blanco }}>
      <Encabezado />
      {/* Desde Android 15 la app ocupa toda la pantalla y el teclado no la achica: hay que hacerlo aquí. */}
      <KeyboardAvoidingView behavior="padding" style={[estilos.caja, { marginBottom: margen.bottom + 10 }]}>
        {!chat || error ? <Espera error={error} onReintentar={recargar} /> : (
          <>
            <View style={estilos.cabecera}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontFamily: FUENTES.seminegrita, fontSize: 14 }} accessibilityRole="header">{chat.otro}</Text>
                <Text style={estilos.texto}>{chat.publicacion.titulo}</Text>
              </View>
              <ImagenProducto item={chat.publicacion} tamano={62} />
            </View>
            <ScrollView
              ref={lista} style={{ flex: 1 }} contentContainerStyle={{ gap: 10, padding: 10 }}
              keyboardShouldPersistTaps="handled" onContentSizeChange={() => lista.current?.scrollToEnd({ animated: false })}
            >
              {!chat.mensajes.length && <Text style={[estilos.texto, { textAlign: 'center' }]}>Escribe tu primera pregunta.</Text>}
              {chat.mensajes.map((m, i) => {
                const mio = m.de === sesion.usuario.run;
                return (
                  <View key={i} style={{ alignSelf: mio ? 'flex-end' : 'flex-start', maxWidth: '85%', gap: 2 }}>
                    <Text style={[estilos.mensaje, mio && { backgroundColor: '#ffe0cc' }]}>{m.texto}</Text>
                    <Text style={[estilos.hora, mio && { textAlign: 'right' }]}>{fechaLocal(m.fecha)} {horaLocal(m.fecha)}</Text>
                  </View>
                );
              })}
            </ScrollView>
            <Aviso texto={fallo} />
            <View style={estilos.entrada}>
              <TextInput
                value={texto} onChangeText={setTexto} placeholder="Escribe tu mensaje..." placeholderTextColor="#555"
                accessibilityLabel="Escribe tu mensaje" multiline maxLength={500} style={estilos.campo}
              />
              <BotonIcono nombre="enviar" etiqueta="Enviar mensaje" disabled={!texto.trim() || enviando} onPress={enviar} />
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { flex: 1, margin: 10, borderWidth: 1, borderColor: COLORES.azul, padding: 10, gap: 10 },
  cabecera: { flexDirection: 'row', gap: 10, borderBottomWidth: 1, paddingBottom: 10 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
  mensaje: { fontFamily: FUENTES.normal, fontSize: 14, backgroundColor: '#d9d9d9', padding: 10 },
  hora: { fontFamily: FUENTES.normal, fontSize: 11, color: COLORES.textoSuave },
  entrada: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#d9d9d9', paddingHorizontal: 12 },
  campo: { flex: 1, minHeight: 44, maxHeight: 110, paddingVertical: 10, fontFamily: FUENTES.normal, fontSize: 14, color: COLORES.negro },
});
