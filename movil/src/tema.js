import { configureFonts, MD3LightTheme } from 'react-native-paper';

// Colores y tipografías tomados del diseño de Figma (página "Celulares").
export const COLORES = {
  naranja: '#ff6600',
  verde: '#34c759',
  azul: '#0088ff',
  rojo: '#d92d20',
  negro: '#000000',
  blanco: '#ffffff',
  campo: '#f5f5f5',
  tarjeta: '#f2f2f7',
  separador: '#c6c6c8',
  textoSuave: '#6b6b6b',
};

export const FUENTES = {
  normal: 'Inter_400Regular',
  media: 'Inter_500Medium',
  seminegrita: 'Inter_600SemiBold',
  negra: 'Inter_900Black',
  negraCursiva: 'Inter_900Black_Italic',
};

export const TEMA_PAPER = {
  ...MD3LightTheme,
  fonts: configureFonts({ config: { fontFamily: FUENTES.normal } }),
  colors: {
    ...MD3LightTheme.colors,
    primary: COLORES.naranja,
    onPrimary: COLORES.negro,
    background: COLORES.blanco,
    surface: COLORES.blanco,
    onSurface: COLORES.negro,
    error: COLORES.rojo,
  },
};
