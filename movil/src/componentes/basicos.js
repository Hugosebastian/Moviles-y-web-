import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { ICONOS } from '../graficos/iconos';
import { ILUSTRACIONES } from '../graficos/ilustraciones';
import { COLORES, FUENTES } from '../tema';
import { normalizar } from '../utiles';

export function Icono({ nombre, tamano = 24, color = COLORES.negro }) {
  return <SvgXml xml={ICONOS[nombre]} width={tamano} height={tamano} color={color} />;
}

export function BotonIcono({ nombre, etiqueta, onPress, tamano, color, disabled, style }) {
  return (
    <Pressable
      onPress={onPress} disabled={disabled} hitSlop={10}
      accessibilityRole="button" accessibilityLabel={etiqueta}
      style={({ pressed }) => [{ opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }, style]}
    >
      <Icono nombre={nombre} tamano={tamano} color={color} />
    </Pressable>
  );
}

export function Boton({ titulo, onPress, cargando, disabled, color = COLORES.naranja, style }) {
  const inactivo = disabled || cargando;
  return (
    <Pressable
      onPress={onPress} disabled={inactivo} accessibilityRole="button"
      style={({ pressed }) => [
        estilos.boton, { backgroundColor: color, opacity: inactivo ? 0.5 : pressed ? 0.75 : 1 }, style,
      ]}
    >
      {cargando
        ? <ActivityIndicator color={COLORES.negro} />
        : <Text style={estilos.botonTexto}>{titulo}</Text>}
    </Pressable>
  );
}

export function Campo({ etiqueta, error, secreto, derecha, editable = true, style, ...props }) {
  const [oculto, setOculto] = useState(true);
  return (
    <View style={[{ gap: 4 }, style]}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={estilos.filaCampo}>
        <View style={[estilos.campo, error && { borderColor: COLORES.rojo }]}>
          <TextInput
            accessibilityLabel={etiqueta} placeholderTextColor="#757575"
            editable={editable} secureTextEntry={secreto && oculto}
            style={[estilos.entrada, !editable && { color: COLORES.textoSuave }]}
            {...props}
          />
          {secreto && (
            <BotonIcono
              nombre={oculto ? 'ojoCerrado' : 'ojo'} tamano={22}
              etiqueta={oculto ? 'Mostrar contraseña' : 'Ocultar contraseña'}
              onPress={() => setOculto(!oculto)}
            />
          )}
        </View>
        {derecha}
      </View>
      {error ? <Text style={estilos.error}>{error}</Text> : null}
    </View>
  );
}

export function Aviso({ texto, tipo = 'error' }) {
  if (!texto) return null;
  const color = tipo === 'error' ? COLORES.rojo : '#1b7f3a';
  return (
    <Text accessibilityRole="alert" style={[estilos.aviso, { color, borderColor: color }]}>{texto}</Text>
  );
}

// La API no entrega fotos: se usa una ilustración según la categoría.
export function ImagenProducto({ item, tamano }) {
  const c = normalizar(item.categoria);
  const clave = /tecno|celu|comput|tele/.test(c) ? 'tecnologia'
    : /vest|ropa|calz|moda/.test(c) ? 'vestuario'
      : /hogar|mueb|deco/.test(c) ? 'hogar'
        : /deport/.test(c) ? 'deportes' : 'otros';
  return (
    <View style={[estilos.imagen, { width: tamano, height: tamano }]}>
      <SvgXml xml={ILUSTRACIONES[clave]} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
    </View>
  );
}

const estilos = StyleSheet.create({
  boton: { minHeight: 48, borderRadius: 20, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  botonTexto: { fontFamily: FUENTES.seminegrita, fontSize: 16, color: COLORES.negro },
  etiqueta: { fontFamily: FUENTES.seminegrita, fontSize: 15 },
  filaCampo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  campo: {
    flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORES.campo,
    borderWidth: 3, borderColor: COLORES.naranja, borderRadius: 10, paddingRight: 10,
  },
  entrada: { flex: 1, minWidth: 0, minHeight: 42, paddingHorizontal: 10, fontFamily: FUENTES.normal, fontSize: 16, color: COLORES.negro },
  error: { fontFamily: FUENTES.normal, fontSize: 13, color: COLORES.rojo },
  aviso: { fontFamily: FUENTES.media, fontSize: 14, borderWidth: 1, borderRadius: 10, padding: 10 },
  imagen: { borderWidth: 1, borderColor: COLORES.negro, borderRadius: 10, overflow: 'hidden' },
});
