import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { FUENTES } from '../../tema';
import { useFormulario } from '../../useFormulario';
import { soloDigitos } from '../../utiles';
import Aviso from '../atoms/Aviso';
import AppButton from '../atoms/Button';
import Campo from '../atoms/Campo';
import Opciones from '../atoms/Opciones';

const TIPOS = [{ valor: 'Producto', texto: 'Producto' }, { valor: 'Servicio', texto: 'Servicio' }];
const EDADES = [{ valor: '0', texto: 'Apto todas las edades' }, { valor: '18', texto: 'Mayores de 18' }];

function validar(d) {
  const e = {};
  const titulo = d.titulo.trim().length;
  if (titulo < 3 || titulo > 150) e.titulo = 'Usa entre 3 y 150 caracteres.';
  if (!(Number(d.precio) > 0)) e.precio = 'Escribe el precio en pesos.';
  if (!d.categoria) e.categoria = 'Elige una categoría.';
  if (d.tipo === 'Producto' && !d.stock) e.stock = 'Escribe cuántas unidades tienes.';
  return e;
}

// onSubmit(publicacion) debe rechazar con un Error si no se pudo publicar.
export default function FormularioPublicacion({ empresas, categorias, onSubmit }) {
  const { datos, errores, cambiar, campo, revisar, limpiar } = useFormulario({
    tipo: 'Producto', empresa: empresas[0].rut, titulo: '', descripcion: '', precio: '', categoria: '',
    stock: '', peso: '', duracion: '', edad: '0',
  });
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const esProducto = datos.tipo === 'Producto';
  const opcional = texto => (texto ? Number(texto) : null);

  const publicar = async () => {
    if (enviando) return;
    if (!revisar(validar(datos))) return setAviso({ texto: 'Revisa los campos marcados.' });
    setAviso(null);
    setEnviando(true);
    try {
      await onSubmit({
        rutEmpresa: datos.empresa,
        titulo: datos.titulo.trim(),
        descripcion: datos.descripcion.trim() || null,
        precio: Number(datos.precio),
        tipo: datos.tipo,
        categoriaId: Number(datos.categoria),
        ...(esProducto
          ? { stock: Number(datos.stock), peso: opcional(datos.peso) }
          : { duracion: opcional(datos.duracion), edadMinima: Number(datos.edad) }),
      });
      setAviso({ tipo: 'exito', texto: `"${datos.titulo.trim()}" ya está publicado.` });
      limpiar();
    } catch (e) {
      setAviso({ texto: e.message });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <Text style={estilos.titulo} accessibilityRole="header">Vender</Text>
      <Opciones etiqueta="¿Qué quieres publicar?" opciones={TIPOS} valor={datos.tipo} onCambio={v => cambiar('tipo', v)} />
      {empresas.length > 1 && (
        <Opciones
          etiqueta="Empresa" valor={datos.empresa} onCambio={v => cambiar('empresa', v)}
          opciones={empresas.map(e => ({ valor: e.rut, texto: e.nombre }))}
        />
      )}
      <Campo etiqueta={esProducto ? 'Nombre producto' : 'Nombre servicio'} {...campo('titulo')} />
      <Campo etiqueta="Descripción" multiline {...campo('descripcion')} />
      <Campo etiqueta="Precio" placeholder="Ej: 19990" keyboardType="number-pad" {...campo('precio', t => soloDigitos(t, 9))} />
      <Opciones
        etiqueta="Categoría" valor={datos.categoria} onCambio={v => cambiar('categoria', v)} error={errores.categoria}
        opciones={categorias.map(c => ({ valor: String(c.id), texto: c.nombre }))}
      />
      {esProducto ? (
        <>
          <Campo etiqueta="Stock disponible" placeholder="Ej: 100 unidades" keyboardType="number-pad" {...campo('stock', t => soloDigitos(t, 6))} />
          <Campo etiqueta="Peso en kg (opcional)" placeholder="Ej: 2" keyboardType="number-pad" {...campo('peso', t => soloDigitos(t, 6))} />
        </>
      ) : (
        <>
          <Campo etiqueta="Tiempo en minutos (opcional)" placeholder="Ej: 100" keyboardType="number-pad" {...campo('duracion', t => soloDigitos(t, 6))} />
          <Opciones etiqueta="Restricción de edad" opciones={EDADES} valor={datos.edad} onCambio={v => cambiar('edad', v)} />
        </>
      )}
      <Aviso {...aviso} />
      <AppButton label="Publicar" onPress={publicar} loading={enviando} style={{ borderRadius: 10 }} />
    </View>
  );
}

const estilos = StyleSheet.create({ titulo: { fontFamily: FUENTES.negra, fontSize: 18 } });
