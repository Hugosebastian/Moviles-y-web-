// Ícono del diseño, por nombre (ver graficos/iconos.js).
import { SvgXml } from 'react-native-svg';
import { ICONOS } from '../../graficos/iconos';
import { COLORES } from '../../tema';

export default function Icono({ nombre, tamano = 24, color = COLORES.negro }) {
  return <SvgXml xml={ICONOS[nombre]} width={tamano} height={tamano} color={color} />;
}
