
import { solicitudLocal } from './datosLocales';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import Login from './Login';
import Registro from './Registro';
import Principal from './Principal';
import Perfil from './Perfil';
import Carrito from './Carrito';
import MisCompras from './MisCompras';
import DetalleProducto from './DetalleProducto';
import RegistroEmpresa from './RegistroEmpresa';
import MiEmpresa from './MiEmpresa';
import Servicios from './Servicios';
import {
  normalizarNombreEmpresa,
  normalizarRut,
  rutValido,
  perteneceAEmpresa
} from './EmpresaUtils';
import PublicarItem from './PublicarItem';
import MisVentas from './MisVentas';
import Chat from './Chat';
import Cotizacion from './Cotizacion';
import ComprobantePago from './ComprobantePago';
import AdminPanel from './AdminPanel';
import GestionComercial from './GestionComercial';
import BarraSuperior from './BarraSuperior';
import './ListaDeseos.css';

const LISTA_PREDETERMINADA = {
  id: 'favoritos', nombre: 'Mis favoritos', predeterminada: true, productos: []
};

export default function App() {
  const [vistaActual, setVistaActual] = useState('login');
  const [historialVistas, setHistorialVistas] = useState([]);
  const [categoriaDesdeMenu, setCategoriaDesdeMenu] = useState(null);
  const [reinicioPrincipal, setReinicioPrincipal] = useState(0);
  const [filtroPrincipalActivo, setFiltroPrincipalActivo] = useState(false);
  const contadorCategorias = useRef(0);
  const [seccionAdmin, setSeccionAdmin] = useState('resumen');
  // PRUEBA TEMPORAL: conexión con la Raspberry Pi
  

  const abrirCategoria = (tipo, id, nombre) => {
    contadorCategorias.current += 1;
    setCategoriaDesdeMenu({
      tipo, id, nombre, token: contadorCategorias.current
    });
    setFiltroPrincipalActivo(true);
    if (vistaActual !== 'principal') {
      setHistorialVistas(actual => [...actual, vistaActual].slice(-30));
    }
    setVistaActual('principal');
  };

  const volverAlInicioPrincipal = () => {
    setCategoriaDesdeMenu(null);
    setFiltroPrincipalActivo(false);
    setReinicioPrincipal(actual => actual + 1);
  };

  const navegar = (vista) => {
    let destino = vista === 'vender' ? 'publicar-producto' : vista;

    if (
      ['publicar-producto', 'publicar-servicio', 'mis-ventas', 'mi-empresa'].includes(destino)
      && !empresaActiva
    ) {
      destino = 'registro-empresa';
    }

    if (destino === 'registro-empresa' && empresaActiva) {
      destino = 'mi-empresa';
    }

    if (
      destino === 'admin-panel' &&
      !(
        usuarioActivo?.tipoPerfil?.includes('Administrador') &&
        usuarioActivo?.estadoAdmin === 'Aprobado'
      )
    ) {
      destino = 'principal';
    }

    if (destino === 'principal') {
      volverAlInicioPrincipal();
    }

    if (destino === 'admin-panel' && vistaActual !== 'admin-panel') {
      setSeccionAdmin('resumen');
    }

    if (destino === vistaActual) return;

    setHistorialVistas(actual => [...actual, vistaActual].slice(-30));
    setVistaActual(destino);
  };

  const volver = () => {
    if (vistaActual === 'principal' && filtroPrincipalActivo) {
      volverAlInicioPrincipal();
      return;
    }

    if (vistaActual === 'principal') {
      cerrarSesion();
      return;
    }

    if (vistaActual === 'admin-panel' && seccionAdmin !== 'resumen') {
      setSeccionAdmin('resumen');
      return;
    }

    if (!historialVistas.length) {
      if (vistaActual !== 'principal') {
        volverAlInicioPrincipal();
        setVistaActual('principal');
      }
      return;
    }

    const anterior = historialVistas[historialVistas.length - 1];

    setHistorialVistas(actual => actual.slice(0, -1));

    if (anterior === 'principal') volverAlInicioPrincipal();
    if (anterior === 'admin-panel') setSeccionAdmin('resumen');

    setVistaActual(anterior === 'login' ? 'principal' : anterior);
  };

  const cerrarSesion = () => {
    if (!window.confirm('¿quieres cerrar sesión?')) return;

    solicitudLocal('/logout', {
      method: 'POST',
    }).catch(() => {});

    setUsuarioActivo(null);
    setTokenJwt(null);
    setCarrito([]);
    setProductoSeleccionado(null);
    setHistorialVistas([]);
    setCategoriaDesdeMenu(null);
    setFiltroPrincipalActivo(false);
    setMostrarRegistro(false);
    setVistaActual('login');
  };

  const [mostrarRegistro, setMostrarRegistro] = useState(false);
  const [usuarioActivo, setUsuarioActivo] = useState(null);
  const [tokenJwt, setTokenJwt] = useState(null);

  const [empresasRegistradas, setEmpresasRegistradas] = useState([]);

  const empresaActiva = useMemo(
    () => empresasRegistradas.find(empresa =>
      usuarioActivo?.run &&
      normalizarRut(empresa.propietarioRun) === normalizarRut(usuarioActivo.run)
    ) || null,
    [empresasRegistradas, usuarioActivo]
  );


  // Consultar las empresas del usuario autenticado en PostgreSQL.
  useEffect(() => {
    if (!usuarioActivo?.run || !tokenJwt) {
      setEmpresasRegistradas([]);
      return;
    }
    let cancelado = false;
    fetch(`${import.meta.env.VITE_API_URL}/empresas`, {
      headers: { Authorization: `Bearer ${tokenJwt}` }
    })
      .then(async respuesta => {
        const datos = await respuesta.json();
        if (!respuesta.ok || !datos.success) {
          throw new Error(datos.message || 'No se pudieron cargar las empresas.');
        }
        return datos.data || [];
      })
      .then(empresas => {
        if (!cancelado) setEmpresasRegistradas(empresas);
      })
      .catch(error => {
        if (!cancelado) {
          console.error('Error al cargar empresas desde PostgreSQL:', error);
          setEmpresasRegistradas([]);
        }
      });
    return () => { cancelado = true; };
  }, [usuarioActivo?.run, tokenJwt]);

  // Para las funciones de edición locales que aún no están implementadas en la API.
  const solicitarEmpresa = async (metodo, ruta, datos) => {
    throw new Error('La edición de empresas aún no está conectada a PostgreSQL.');
  };

  const crearEmpresa = async datos => {
    if (!usuarioActivo?.run || !tokenJwt) {
      return { ok: false, error: 'Vuelve a iniciar sesión antes de registrar la empresa.' };
    }

    try {
      const entrada = {
        rut: datos.runEmpresa,
        nombre: datos.nombreEmpresa,
        correo: datos.correo,
        giro: datos.giro,
        web: datos.paginaWeb || null,
        calle: datos.calle,
        numero: Number(datos.numeroCasa),
        codigoPostal: Number(datos.codigoPostal),
        // SOLO PARA PRUEBAS: la base contiene únicamente la comuna ficticia 9001.
        comunaId: 9001
      };
      const respuesta = await fetch(`${import.meta.env.VITE_API_URL}/empresas`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenJwt}`
        },
        body: JSON.stringify(entrada)
      });
      const resultado = await respuesta.json();
      if (!respuesta.ok || !resultado.success) {
        throw new Error(resultado.message || resultado.errors?.join(', ') || 'No se pudo registrar la empresa.');
      }

      // Consultar el registro real para que el panel y Publicar tengan el RUT correcto.
      const consulta = await fetch(`${import.meta.env.VITE_API_URL}/empresas/mia`, {
        headers: { Authorization: `Bearer ${tokenJwt}` }
      });
      const empresas = await consulta.json();
      if (!consulta.ok || !empresas.success) {
        throw new Error('Empresa guardada, pero no se pudo cargar el panel. Vuelve a iniciar sesión.');
      }
      setEmpresasRegistradas(empresas.data || []);

      const agregarRol = usuario => ({
        ...usuario,
        tipoPerfil: [...new Set([...(usuario.tipoPerfil || []), 'Emprendedor'])]
      });
      setUsuarioActivo(actual => actual ? agregarRol(actual) : actual);
      setUsuariosRegistrados(actual => actual.map(u =>
        normalizarRut(u.run) === normalizarRut(usuarioActivo.run) ? agregarRol(u) : u
      ));
      setHistorialVistas(actual => [...actual, vistaActual].slice(-30));
      setVistaActual('mi-empresa');
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || 'No se pudo registrar la empresa.' };
    }
  };

  const actualizarEmpresa = async cambios => {
    if (!empresaActiva) {
      return {
        ok: false,
        error: 'no tienes una empresa activa.'
      };
    }

    try {
      const empresa = await solicitarEmpresa(
        'PATCH',
        '/empresas/mia',
        cambios
      );

      setEmpresasRegistradas([empresa]);

      const nombre = empresa.nombreEmpresa;

      setPublicaciones(actual =>
        actual.map(item =>
          perteneceAEmpresa(item, empresaActiva)
            ? {
                ...item,
                empresaNombre: nombre,
                vendedor: nombre
              }
            : item
        )
      );

      setCarrito(actual =>
        actual.map(item =>
          perteneceAEmpresa(item, empresaActiva)
            ? {
                ...item,
                empresaNombre: nombre,
                vendedor: nombre
              }
            : item
        )
      );

      setListasDeseos(actual =>
        actual.map(lista => ({
          ...lista,
          productos: lista.productos.map(item =>
            perteneceAEmpresa(item, empresaActiva)
              ? {
                  ...item,
                  empresaNombre: nombre,
                  vendedor: nombre
                }
              : item
          )
        }))
      );

      return { ok: true };

    } catch (error) {
      return {
        ok: false,
        error: error.message
      };
    }
  };

  const [carrito, setCarrito] = useState([]);
  const [historialCompras, setHistorialCompras] = useState([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [compraReciente, setCompraReciente] = useState(null);
  const [prodsCotizacion, setProdsCotizacion] = useState([]);

  const [publicaciones, setPublicaciones] = useState([]);
  const [historialVentas, setHistorialVentas] = useState([]);
  console.log('Empresa activa:', empresaActiva);
  console.log('Publicaciones:', publicaciones);
  console.log('Empresas registradas:', empresasRegistradas);

  const apiNegocio = useCallback(async (ruta, metodo = 'GET', contenido) => {
    if (metodo !== 'GET') console.log('[Operación comercial] Enviando solicitud', metodo);
    const respuesta = await solicitudLocal(ruta, {
      method: metodo,
      ...(contenido === undefined ? {} : { body: contenido })
    });
    const datos = await respuesta.json();
    if (!respuesta.ok) throw new Error(datos.error || 'Error del navegador.');
    return datos;
  }, []);

  const cargarPublicaciones = useCallback(async () => {
    try {
      const respuesta = await fetch(
        `${import.meta.env.VITE_API_URL}/publicaciones`
      );

      if (!respuesta.ok) {
        throw new Error('No se pudieron obtener las publicaciones');
      }

      const resultado = await respuesta.json();

      setPublicaciones(
        resultado.data.map(item => ({
          ...item,
          precioStr: '$' + Number(item.precioNum).toLocaleString('es-CL'),
          activa: true
        }))
      );
    } catch (error) {
      console.error('Error al cargar publicaciones:', error);
    }
  }, []);
  useEffect(() => {
    cargarPublicaciones().catch(
      error => console.error('publicaciones:', error)
    );
  }, []);

  useEffect(() => {
    if (!usuarioActivo?.id) {
      setHistorialCompras([]);
      setHistorialVentas([]);
      return;
    }

    let cancelado = false;

    Promise.all([
      apiNegocio('/pedidos/mios'),
      apiNegocio('/pedidos/ventas')
    ]).then(([compras, ventas]) => {
      if (!cancelado) {
        setHistorialCompras(compras.pedidos);
        setHistorialVentas(ventas.pedidos);
      }
    }).catch(
      error => console.error('historial:', error)
    );

    return () => {
      cancelado = true;
    };
  }, [usuarioActivo?.id]);

  // Favoritos y listas pertenecen a la cuenta y se guardan en este navegador.
  const [listasDeseos, guardarListasEstado] = useState([LISTA_PREDETERMINADA]);
  const listasRef = useRef([LISTA_PREDETERMINADA]);
  const colaListas = useRef(Promise.resolve());
  const versionListas = useRef(0);
  const [productoParaListas, setProductoParaListas] = useState(null);
  const [listasMarcadas, setListasMarcadas] = useState([]);

  const cargarListas = useCallback(async () => {
    const r = await apiNegocio('/listas');
    listasRef.current = r.listas;
    guardarListasEstado(r.listas);
    return r.listas;
  }, [apiNegocio]);

  useEffect(() => {
    if (!usuarioActivo?.id) {
      listasRef.current = [LISTA_PREDETERMINADA];
      guardarListasEstado([LISTA_PREDETERMINADA]);
      return;
    }
    cargarListas().catch(e => console.error('Listas:', e.message));
  }, [usuarioActivo?.id, cargarListas]);

  const setListasDeseos = (cambio) => {
    const siguientes = typeof cambio === 'function' ? cambio(listasRef.current) : cambio;
    listasRef.current = siguientes;
    guardarListasEstado(siguientes);
    const version = ++versionListas.current;
    colaListas.current = colaListas.current.catch(() => {}).then(async () => {
      const r = await apiNegocio('/listas', 'PUT', { listas: listasRef.current });
      if (version === versionListas.current) {
        listasRef.current = r.listas;
        guardarListasEstado(r.listas);
      }
    }).catch(async error => {
      console.error('Error al guardar listas:', error);
      alert('No se pudieron guardar las listas: ' + error.message);
      try { await cargarListas(); } catch { /* Mantener error visible */ }
    });
  };

  const deseos = useMemo(() => {
    const unicos = new Map();

    listasDeseos.forEach(lista => {
      (lista.productos || []).forEach(producto => {
        if (producto?.id != null) {
          unicos.set(String(producto.id), producto);
        }
      });
    });

    return [...unicos.values()];
  }, [listasDeseos]);

  const setDeseos = (actualizacion) => {
    setListasDeseos(actual => {
      const favoritos = actual.find(
        lista => String(lista.id) === 'favoritos'
      );

      const anteriores = favoritos?.productos || [];

      const nuevos = typeof actualizacion === 'function'
        ? actualizacion(anteriores)
        : actualizacion;

      return actual.map(lista =>
        String(lista.id) === 'favoritos'
          ? {
              ...lista,
              productos: Array.isArray(nuevos)
                ? nuevos
                : anteriores
            }
          : lista
      );
    });
  };

  const abrirSelectorListas = (producto) => {
    if (!producto) return;

    setProductoParaListas(producto);

    setListasMarcadas(
      listasDeseos
        .filter(lista => lista.productos.some(
          p => String(p.id) === String(producto.id)
        ))
        .map(lista => String(lista.id))
    );
  };

  const guardarEnListas = () => {
    if (!productoParaListas) return;

    const producto = productoParaListas;

    setListasDeseos(actual => actual.map(lista => {
      const resto = lista.productos.filter(
        p => String(p.id) !== String(producto.id)
      );

      return {
        ...lista,
        productos: listasMarcadas.includes(String(lista.id))
          ? [...resto, producto]
          : resto
      };
    }));

    setProductoParaListas(null);
    setListasMarcadas([]);
  };

  const [usuariosRegistrados, setUsuariosRegistrados] = useState([]);

  useEffect(() => {
    setUsuarioActivo(actual => {
      if (!actual) return null;

      const actualizado = usuariosRegistrados.find(
        usuario =>
          normalizarRut(usuario.run) === normalizarRut(actual.run)
      );

      return actualizado || null;
    });
  }, [usuariosRegistrados]);

  const actualizarUsuario = (actualizado) => {
    setUsuarioActivo(actualizado);

    setUsuariosRegistrados(actual => actual.map(usuario =>
      usuario.run === actualizado.run
        ? actualizado
        : usuario
    ));
  };

  const eliminarCuenta = () => {
    if (!usuarioActivo) return;

    const idEmpresa = empresaActiva?.id;

    if (idEmpresa) {
      setPublicaciones(actual => actual.filter(
        p => String(p.empresaId) !== String(idEmpresa)
      ));

      setEmpresasRegistradas(actual => actual.filter(
        e => String(e.id) !== String(idEmpresa)
      ));
    }

    setUsuariosRegistrados(actual => actual.filter(
      usuario => usuario.run !== usuarioActivo.run
    ));

    setUsuarioActivo(null);
    setVistaActual('login');
  };

  const [chats, setChats] = useState([]);
  const [chatActivo, setChatActivo] = useState(null);
  const [adminUsuarios, setAdminUsuarios] = useState([]);
  const [adminEmpresas, setAdminEmpresas] = useState([]);
  const [adminPublicaciones, setAdminPublicaciones] = useState([]);

  const cargarChats = useCallback(async () => {
    const r = await apiNegocio('/chats');
    setChats(r.chats);
    return r.chats;
  }, [apiNegocio]);



  const apiAdmin = async (ruta, metodo = 'GET', datos) => {
    const respuesta = await fetch(
      `${import.meta.env.VITE_API_URL}${ruta}`,
      {
        method: metodo,
        headers: {
          Authorization: `Bearer ${tokenJwt}`,
          ...(datos !== undefined
            ? { 'Content-Type': 'application/json' }
            : {})
        },
        ...(datos !== undefined
          ? { body: JSON.stringify(datos) }
          : {})
      }
    );

    const resultado = await respuesta.json();

    if (!respuesta.ok || !resultado.success) {
      throw new Error(
        resultado.message || 'No se pudo realizar la operación.'
      );
    }

    return resultado.data;
  };

  const cargarAdmin = useCallback(async () => {
    const respuesta = await fetch(
      `${import.meta.env.VITE_API_URL}/admin/resumen`,
      {
        headers: {
          Authorization: `Bearer ${tokenJwt}`
        }
      }
    );

    const resultado = await respuesta.json();

    if (!respuesta.ok || !resultado.success) {
      throw new Error(
        resultado.message || 'No se pudo cargar el panel.'
      );
    }

    const datos = resultado.data;

    setAdminUsuarios(datos.usuarios ?? []);
    setAdminEmpresas(datos.empresas ?? []);
    setAdminPublicaciones(datos.publicaciones ?? []);

    return datos;
  }, [tokenJwt]);


  useEffect(() => {
    if (!usuarioActivo?.id) {
      setChats([]); setChatActivo(null);
      return;
    }
    cargarChats().catch(e => console.error('Chats:', e.message));
  }, [usuarioActivo?.id, cargarChats]);

  useEffect(() => {
    const refrescar = () => {
      cargarPublicaciones().catch(() => {});
      if (usuarioActivo?.id) {
        cargarChats().catch(() => {});
        cargarListas().catch(() => {});
        if (vistaActual === 'admin-panel') cargarAdmin().catch(() => {});
      }
    };
    window.addEventListener('focus', refrescar);
    return () => window.removeEventListener('focus', refrescar);
  }, [usuarioActivo?.id, vistaActual, cargarPublicaciones, cargarChats, cargarListas, cargarAdmin]);

  const handleAbrirChat = async nuevoChat => {
    if (!usuarioActivo) return alert('Inicia sesión para escribir al vendedor.');
    try {
      const r = await apiNegocio('/chats', 'POST', { publicacionId: nuevoChat.publicacionId });
      const actualizados = await cargarChats();
      setChatActivo(actualizados.find(c => String(c.id) === String(r.id)) || { id: r.id });
      navegar('chat');
    } catch (e) { alert(e.message); }
  };

  const abrirDetalleProducto = (producto) => {
    setProductoSeleccionado(producto);
    navegar('detalle-producto');
  };

  // Publicaciones reales: React -> API JWT -> PostgreSQL.
  const agregarPublicacion = async item => {
    try {
      if (!tokenJwt) throw new Error('Vuelve a iniciar sesión antes de publicar.');
      if (!empresaActiva) throw new Error('Necesitas una empresa asociada a tu cuenta.');

      // Las categorías del prototipo son más específicas que las cinco
      // categorías generales que existen actualmente en PostgreSQL.
      const seccion = String(item.seccion || '').toLowerCase();
      const categoria = String(item.categoria || '').toLowerCase();
      let categoriaId = 1; // Tecnología
      if (item.tipo === 'Servicio') categoriaId = 5;
      else if (/vestuario|calzado|ropa|accesorios/.test(seccion)) categoriaId = 2;
      else if (/hogar|muebles|jardineria|decoracion/.test(seccion)) categoriaId = 3;
      else if (/deportes/.test(seccion)) categoriaId = 4;
      else if (/tecnologia|celulares|televisores|computacion/.test(seccion)) categoriaId = 1;
      else throw new Error('Esta sección aún no está asociada a una categoría de PostgreSQL.');

      // El RUT usado en la demo local debe existir también en PostgreSQL y
      // estar asociado al RUN que figura en el token.
      const rutEmpresa = empresaActiva.runEmpresa || empresaActiva.rutEmpresa || empresaActiva.rut;
      if (!rutEmpresa) throw new Error('La empresa no tiene un RUT reconocido por el backend.');

      const esServicio = item.tipo === 'Servicio';
      const entrada = {
        rutEmpresa,
        titulo: item.titulo,
        descripcion: item.descripcion,
        precio: Number(item.precioNum),
        tipo: item.tipo,
        categoriaId,
        ...(esServicio
          ? { duracion: null, edadMinima: item.restriccionEdad === 'mayores de 18' ? 18 : 0 }
          : { stock: Number(item.stock), peso: null })
      };

      const respuesta = await fetch(`${import.meta.env.VITE_API_URL}/publicaciones`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenJwt}`
        },
        body: JSON.stringify(entrada)
      });
      const datos = await respuesta.json();
      if (!respuesta.ok || !datos.success) {
        throw new Error(datos.message || datos.errors?.join(', ') || 'No se pudo publicar.');
      }

      // Consultamos de nuevo para obtener el ID y datos reales de la base.
      await cargarPublicaciones();
      return { ok: true };
    } catch (error) {
      console.error('Error de publicación:', error);
      return { ok: false, error: error.message || 'No se pudo publicar.' };
    }
  };

  const guardarPublicacion = async (id, cambios) => {
    try {
      const respuesta = await fetch(
        `${import.meta.env.VITE_API_URL}/publicaciones/${id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenJwt}`
          },
          body: JSON.stringify(cambios)
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(datos.message || 'No se pudo editar.');
      }

      // Volver a consultar PostgreSQL
      await cargarPublicaciones();

      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };



  const eliminarPublicacion = async (id) => {
    try {
      const respuesta = await fetch(
        `${import.meta.env.VITE_API_URL}/publicaciones/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${tokenJwt}`
          }
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(datos.message || 'No se pudo eliminar la publicación.');
      }

      // Actualizar el catálogo y Mis publicaciones.
      await cargarPublicaciones();

      return { ok: true };
    } catch (error) {
      console.error('Error al eliminar publicación:', error);

      return {
        ok: false,
        error: error.message
      };
    }
  };


  return (
    <div className="cv-app">
      {vistaActual !== 'login' && (
        <BarraSuperior
          vistaActual={vistaActual}
          onNavigate={navegar}
          onVolver={volver}
          onCerrarSesion={cerrarSesion}
          onVerDetalle={abrirDetalleProducto}
          onSeleccionarCategoria={abrirCategoria}
          publicaciones={publicaciones}
          carrito={carrito}
          deseos={deseos}
          usuarioActivo={usuarioActivo}
          empresaActiva={empresaActiva}
          usuarios={usuariosRegistrados}
        />
      )}

      <div className="cv-pantalla">
        {vistaActual === 'login' && (
          <Login
            onOpenRegistro={() => setMostrarRegistro(true)}
            
            onLoginSuccess={(usuario, token) => {
              setTokenJwt(token);

              setUsuariosRegistrados(actual => [
                ...actual.filter(
                  u => normalizarRut(u.run) !== normalizarRut(usuario.run)
                ),
                usuario
              ]);

              setUsuarioActivo(usuario);
              setHistorialVistas([]);
              setSeccionAdmin('resumen');

              setVistaActual(
                usuario.tipoPerfil?.includes('Administrador') &&
                usuario.estadoAdmin === 'Aprobado'
                  ? 'admin-panel'
                  : 'principal'
              );
            }}

          />
        )}

        {(vistaActual === 'principal' || vistaActual === 'deseos') && (
          <Principal
            onNavigate={navegar}
            carrito={carrito}
            setCarrito={setCarrito}
            deseos={deseos}
            setDeseos={setDeseos}
            listasDeseos={listasDeseos}
            setListasDeseos={setListasDeseos}
            modoDeseos={vistaActual === 'deseos'}
            onElegirListas={abrirSelectorListas}
            onVerDetalle={abrirDetalleProducto}
            empresaActiva={empresaActiva}
            usuarioActivo={usuarioActivo}
            usuarios={usuariosRegistrados}
            publicaciones={publicaciones}
            categoriaDesdeMenu={categoriaDesdeMenu}
            reinicioPrincipal={reinicioPrincipal}
            onEstadoFiltro={setFiltroPrincipalActivo}
            onLimpiarCategoria={() => setCategoriaDesdeMenu(null)}
          />
        )}

        {vistaActual === 'servicios' && (
          <Servicios
            publicaciones={publicaciones}
            onVerDetalle={abrirDetalleProducto}
          />
        )}

        {vistaActual === 'detalle-producto' && (
          <DetalleProducto
            producto={productoSeleccionado}
            onNavigate={navegar}
            carrito={carrito}
            setCarrito={setCarrito}
            deseos={deseos}
            setDeseos={setDeseos}
            onElegirListas={abrirSelectorListas}
            historialCompras={historialCompras}
            onAbrirChat={handleAbrirChat}
          />
        )}

        {vistaActual === 'carrito' && (
          <Carrito
            onNavigate={navegar}
            carrito={carrito}
            setCarrito={setCarrito}
            publicaciones={publicaciones}
            deseos={deseos}
            usuarioActivo={usuarioActivo}
            empresaActiva={empresaActiva}
            onVerDetalle={abrirDetalleProducto}
            onAbrirChat={handleAbrirChat}
            onCompraExitosa={async compra => {
              try {
                const resultado = await apiNegocio(
                  '/pedidos',
                  'POST',
                  {
                    productos: compra.productos.map(p => ({
                      id: p.id,
                      cantidad: p.cantidad || 1
                    })),
                    region: compra.region
                  }
                );

                const guardada = {
                  ...compra,
                  ...resultado,
                  id: resultado.pedidoId,
                  ubicacionDespacho: resultado.region,
                  medioPago: 'Simulado',
                  exito: true,
                  numeroSeguimiento: 'PED-' + resultado.pedidoId,
                  fecha: new Date(
                    resultado.fecha
                  ).toLocaleString('es-CL')
                };

                setHistorialCompras(actual => [
                  guardada,
                  ...actual
                ]);

                setCompraReciente(guardada);

                cargarPublicaciones().catch(
                  error => console.error(
                    'recargar catálogo:',
                    error
                  )
                );

                return true;

              } catch (error) {
                alert(error.message);
                return false;
              }
            }}


              onIrCotizacion={productos => {
              setProdsCotizacion(productos);
              navegar('cotizacion');
            }}
          />
        )}

        {vistaActual === 'perfil' && (
          <Perfil
            onNavigate={navegar}
            usuarioActivo={usuarioActivo}
            tokenJwt={tokenJwt}
            onActualizarUsuario={actualizarUsuario}
            onEliminarCuenta={eliminarCuenta}
          />
        )}

        {vistaActual === 'mis-compras' && (
          <MisCompras
            onNavigate={navegar}
            historial={historialCompras}
          />
        )}

        {vistaActual === 'comprobante-pago' && (
          <ComprobantePago
            onNavigate={navegar}
            datosUltimaCompra={compraReciente}
          />
        )}

        {vistaActual === 'cotizacion' && (
          <Cotizacion
            onNavigate={navegar}
            productosCotizar={prodsCotizacion}
            onSolicitar={async productos => {
              try {
                const resultado = await apiNegocio(
                  '/cotizaciones',
                  'POST',
                  {
                    productos: productos.map(p => ({
                      id: p.id,
                      cantidad: p.cantidad || 1
                    }))
                  }
                );

                return {
                  ok: true,
                  id: resultado.cotizacionId
                };

              } catch (error) {
                return {
                  ok: false,
                  error: error.message
                };
              }
            }}
          />
        )}

        {vistaActual === 'chat' && (
          <Chat onNavigate={navegar} chats={chats} chatActivoInicial={chatActivo}
            onCargarChats={cargarChats} onChatApi={apiNegocio} />
        )}

        {vistaActual === 'gestion-ventas' && (
          <GestionComercial onNavigate={navegar} api={apiNegocio} vendedor />
        )}
        {vistaActual === 'gestion-compras' && (
          <GestionComercial onNavigate={navegar} api={apiNegocio} />
        )}

        {vistaActual === 'registro-empresa' && (
          <RegistroEmpresa
            onNavigate={navegar}
            usuarioActivo={usuarioActivo}
            empresasRegistradas={empresasRegistradas}
            onEmpresaCreada={crearEmpresa}
          />
        )}

        {vistaActual === 'mi-empresa' && (
          <MiEmpresa
            empresaActiva={empresaActiva}
            publicaciones={publicaciones}
            historialCompras={historialVentas}
            onNavigate={navegar}
            empresasRegistradas={empresasRegistradas}
            onActualizarEmpresa={actualizarEmpresa}
          />
        )}

        {vistaActual === 'publicar-producto' && (
          <PublicarItem
            key="publicar-producto"
            tipoPublicacion="Producto"
            onNavigate={navegar}
            onAgregarPublicacion={agregarPublicacion}
            empresaActiva={empresaActiva}
          />
        )}

        {vistaActual === 'publicar-servicio' && (
          <PublicarItem
            key="publicar-servicio"
            tipoPublicacion="Servicio"
            onNavigate={navegar}
            onAgregarPublicacion={agregarPublicacion}
            empresaActiva={empresaActiva}
          />
        )}

        {vistaActual === 'mis-ventas' && (
          <MisVentas
            onNavigate={navegar}
            publicaciones={publicaciones}
            empresaActiva={empresaActiva}
            onGuardarPublicacion={guardarPublicacion}
            onEliminarPublicacion={eliminarPublicacion}
            historialCompras={historialVentas}
          />
        )}

        {vistaActual === 'admin-panel' && (
          <AdminPanel
            onNavigate={navegar}
            usuarios={adminUsuarios}
            publicaciones={adminPublicaciones}
            empresasRegistradas={adminEmpresas}
            usuarioActivo={usuarioActivo}
            seccion={seccionAdmin}
            onCambiarSeccion={setSeccionAdmin}
            onAdminCargar={cargarAdmin}
            onAdminAccion={apiAdmin}
          />
        )}

        {mostrarRegistro && vistaActual === 'login' && (
            <Registro
              onClose={() => setMostrarRegistro(false)}
              
              onRegistroExitoso={async nuevoUsuario => {
                try {
                  const respuesta = await fetch(
                    `${import.meta.env.VITE_API_URL}/usuarios`,
                    {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json'
                      },
                      body: JSON.stringify({
                        run: nuevoUsuario.run,
                        nombreCompleto: nuevoUsuario.nombreCompleto,
                        correo: nuevoUsuario.correo,
                        fechaNacimiento: nuevoUsuario.fechaNacimiento,
                        clave: nuevoUsuario.contrasena
                      })
                    }
                  );

                  const datos = await respuesta.json();

                  if (!respuesta.ok || !datos.success) {
                    return {
                      ok: false,
                      error: datos.message || 'No se pudo crear la cuenta.'
                    };
                  }

                  console.log('Usuario registrado en PostgreSQL');

                  setMostrarRegistro(false);

                  return { ok: true };

                } catch (error) {
                  console.error('Error al registrar usuario:', error);

                  return {
                    ok: false,
                    error: 'No se pudo conectar con la Raspberry Pi.'
                  };
                }
              }}

            />
        )}

        {productoParaListas && (
          <div
            className="listas-modal-fondo"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              background: 'rgba(0,0,0,.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16
            }}
            onMouseDown={() => setProductoParaListas(null)}
          >
            <section
              className="listas-modal selector-listas-modal"
              role="dialog"
              aria-modal="true"
              aria-label="Elegir listas de deseos"
              onMouseDown={evento => evento.stopPropagation()}
              style={{
                background: 'white',
                borderRadius: 18,
                padding: 24,
                width: 'min(100%, 460px)',
                maxHeight: '85vh',
                overflowY: 'auto',
                color: '#222',
                position: 'relative'
              }}
            >
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setProductoParaListas(null)}
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 16,
                  border: 0,
                  background: 'transparent',
                  fontSize: 28,
                  cursor: 'pointer'
                }}
              >
                ×
              </button>

              <h2 style={{ margin: '0 35px 12px 0' }}>
                ♡+ Agregar a mis listas
              </h2>

              <p>
                Selecciona las listas para{' '}
                <strong>{productoParaListas.titulo}</strong>:
              </p>

              <div style={{
                display: 'grid',
                gap: 12,
                margin: '18px 0'
              }}>
                {listasDeseos.map(lista => (
                  <label
                    key={lista.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 12,
                      border: '1px solid #ddd',
                      borderRadius: 10,
                      cursor: 'pointer'
                    }}
                  >
                    <span>{lista.nombre}</span>

                    <input
                      type="checkbox"
                      checked={listasMarcadas.includes(String(lista.id))}
                      onChange={e =>
                        setListasMarcadas(actual =>
                          e.target.checked
                            ? [...new Set([
                                ...actual,
                                String(lista.id)
                              ])]
                            : actual.filter(
                                id => id !== String(lista.id)
                              )
                        )
                      }
                    />
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={guardarEnListas}
                style={{
                  background: '#ff6600',
                  border: 0,
                  color: '#fff',
                  padding: '12px 20px',
                  borderRadius: 10,
                  fontWeight: 700,
                  width: '100%',
                  cursor: 'pointer'
                }}
              >
                Guardar cambios
              </button>

              <p style={{ fontSize: 12, color: '#666' }}>
                Puedes elegir varias listas. Si desmarcas todas,
                se quitará de favoritos.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
