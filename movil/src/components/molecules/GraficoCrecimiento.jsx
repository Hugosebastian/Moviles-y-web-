// Línea con los usuarios registrados por mes. "Ver detalle" muestra los mismos datos en una tabla.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import Svg, { Circle, Line, Path, Text as TextoSvg } from 'react-native-svg';
import { COLORES, FUENTES } from '../../tema';
import AppButton from '../atoms/Button';
import Fila from '../atoms/Fila';

const ANCHO = 340;
const ALTO = 170;
const IZQ = 38;
const ABAJO = 24;
const ARRIBA = 18;

// valores: total de usuarios al final de cada mes, del más antiguo al más reciente.
export default function GraficoCrecimiento({ valores }) {
  const [detalle, setDetalle] = useState(false);
  const hoy = new Date();
  const meses = valores.map((_, i) => {
    const mes = new Date(hoy.getFullYear(), hoy.getMonth() - (valores.length - 1 - i), 1).getMonth();
    return ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][mes];
  });
  const tope = Math.ceil(Math.max(...valores, 1) / 500) * 500;
  const x = i => IZQ + 8 + (i * (ANCHO - IZQ - 28)) / Math.max(1, valores.length - 1);
  const y = v => ALTO - ABAJO - (v / tope) * (ALTO - ABAJO - ARRIBA);
  const linea = valores.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(' ');
  const ultimo = valores.length - 1;

  return (
    <View style={{ gap: 8 }}>
      <Text style={estilos.titulo}>Crecimiento de usuarios</Text>
      <Text style={estilos.texto}>Datos simulados: total de usuarios por mes</Text>
      <View accessible accessibilityLabel={`Usuarios por mes: de ${valores[0]} en ${meses[0]} a ${valores[ultimo]} en ${meses[ultimo]}`}>
        <Svg width="100%" height={ALTO} viewBox={`0 0 ${ANCHO} ${ALTO}`}>
          {[0, tope / 2, tope].map(v => <Line key={v} x1={IZQ} x2={ANCHO - 12} y1={y(v)} y2={y(v)} stroke="#e4e4e7" strokeWidth={1} />)}
          {[0, tope / 2, tope].map(v => <TextoSvg key={v} x={IZQ - 6} y={y(v) + 4} fontFamily={FUENTES.normal} fontSize={11} fill={COLORES.textoSuave} textAnchor="end">{v}</TextoSvg>)}
          <Path d={linea} stroke={COLORES.naranja} strokeWidth={2} fill="none" strokeLinejoin="round" />
          {valores.map((v, i) => <Circle key={meses[i]} cx={x(i)} cy={y(v)} r={4} fill={COLORES.naranja} stroke={COLORES.blanco} strokeWidth={2} />)}
          {meses.map((m, i) => <TextoSvg key={m} x={x(i)} y={ALTO - 6} fontFamily={FUENTES.normal} fontSize={11} fill={COLORES.textoSuave} textAnchor="middle">{m}</TextoSvg>)}
        </Svg>
      </View>
      <AppButton
        label={detalle ? 'Ocultar detalle' : 'Ver detalle'} color={COLORES.tarjeta}
        style={{ alignSelf: 'flex-start' }} onPress={() => setDetalle(!detalle)}
      />
      {detalle && valores.map((v, i) => <Fila key={meses[i]} nombre={meses[i]} valor={String(v)} />)}
    </View>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: FUENTES.seminegrita, fontSize: 14 },
  texto: { fontFamily: FUENTES.normal, fontSize: 13, color: COLORES.textoSuave },
});
