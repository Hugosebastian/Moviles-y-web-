import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { ILUSTRACIONES } from '../../graficos/ilustraciones';
import { COLORES } from '../../tema';
import { normalizar } from '../../utiles';

// La API no entrega fotos: se usa una ilustración según la categoría.
export default function ImagenProducto({ item, tamano }) {
  const c = normalizar(item.categoria);
  const clave = /tecno|celu|comput|tele/.test(c) ? 'tecnologia'
    : /vest|ropa|calz|moda/.test(c) ? 'vestuario'
      : /hogar|mueb|deco/.test(c) ? 'hogar'
        : /deport/.test(c) ? 'deportes' : 'otros';
  return (
    <View style={{ width: tamano, height: tamano, borderWidth: 1, borderColor: COLORES.negro, borderRadius: 10, overflow: 'hidden' }}>
      <SvgXml xml={ILUSTRACIONES[clave]} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
    </View>
  );
}
