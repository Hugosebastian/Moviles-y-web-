// Catálogo, carrito, favoritos y filtros compartidos por las pantallas.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, MODO_EJEMPLO } from './api';
import { CATEGORIAS_EJEMPLO, EMPRESA_EJEMPLO, PUBLICACIONES_EJEMPLO } from './ejemplos';
import { useSesion } from './sesion';

const Contexto = createContext(null);
export const useTienda = () => useContext(Contexto);

export const esServicio = item => item?.tipo === 'servicio';
export const maximo = item => (esServicio(item) ? 1 : Math.max(0, item?.stock ?? 0));

// Se monta solo con la sesión iniciada: al salir, el carrito y los favoritos se borran.
export function ProveedorTienda({ children }) {
  const { conToken } = useSesion();
  const [publicaciones, setPublicaciones] = useState([]);
  const [empresas, setEmpresas] = useState(null); // null: todavía no se consultan
  const [errorEmpresas, setErrorEmpresas] = useState('');
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [favoritos, setFavoritos] = useState([]);
  const [carrito, setCarrito] = useState([]); // [{ id, cantidad }]
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [items, cats] = MODO_EJEMPLO
        ? [PUBLICACIONES_EJEMPLO, CATEGORIAS_EJEMPLO]
        : await Promise.all([api.publicaciones(), api.categorias().catch(() => [])]);
      setPublicaciones(items ?? []);
      setCategorias(cats ?? []);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { recargar(); }, [recargar]);

  const cargarEmpresas = useCallback(async () => {
    setErrorEmpresas('');
    try {
      setEmpresas(MODO_EJEMPLO ? [EMPRESA_EJEMPLO] : await conToken(api.empresas) ?? []);
    } catch (e) {
      setErrorEmpresas(e.message);
    }
  }, [conToken]);

  const alternarFavorito = useCallback(id => setFavoritos(actual =>
    actual.includes(id) ? actual.filter(x => x !== id) : [...actual, id]), []);

  const cambiarCantidad = useCallback((item, cantidad) => setCarrito(actual => {
    const nueva = Math.min(cantidad, maximo(item));
    if (nueva <= 0) return actual.filter(x => x.id !== item.id);
    return actual.some(x => x.id === item.id)
      ? actual.map(x => (x.id === item.id ? { ...x, cantidad: nueva } : x))
      : [...actual, { id: item.id, cantidad: nueva }];
  }), []);

  const valor = useMemo(() => ({
    publicaciones, categorias, cargando, error, recargar,
    empresas, errorEmpresas, cargarEmpresas,
    favoritos, alternarFavorito,
    carrito, cambiarCantidad,
    busqueda, setBusqueda, categoria, setCategoria,
  }), [publicaciones, categorias, cargando, error, recargar, empresas, errorEmpresas,
    cargarEmpresas, favoritos, alternarFavorito, carrito, cambiarCantidad, busqueda, categoria]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
