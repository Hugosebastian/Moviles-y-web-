import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { FUENTES } from '../../tema';
import { useFormulario } from '../../useFormulario';
import { correoValido, formatearRun, runValido, soloDigitos } from '../../utiles';
import Aviso from '../atoms/Aviso';
import AppButton from '../atoms/Button';
import Campo from '../atoms/Campo';

function validar(d) {
  const e = {};
  const largo = (clave, max, mensaje) => {
    const n = d[clave].trim().length;
    if (n < 1 || n > max) e[clave] = mensaje;
  };
  if (d.nombre.trim().length < 3 || d.nombre.trim().length > 80) e.nombre = 'Usa entre 3 y 80 caracteres.';
  if (!runValido(d.rut)) e.rut = 'El RUT no es válido.';
  if (!correoValido(d.correo.trim())) e.correo = 'Escribe un correo válido.';
  largo('giro', 150, 'Escribe a qué se dedica la empresa.');
  largo('calle', 200, 'Escribe la calle.');
  if (!(Number(d.numero) > 0)) e.numero = 'Escribe el número.';
  if (d.codigoPostal.length !== 7) e.codigoPostal = 'Escribe los 7 dígitos.';
  if (d.web.trim() && !/^https?:\/\/\S+\.\S+$/i.test(d.web.trim())) e.web = 'Debe comenzar con https:// o http://';
  return e;
}

// onSubmit(empresa) debe rechazar con un Error si no se pudo registrar.
export default function FormularioEmpresa({ usuario, onSubmit }) {
  const { datos, campo, revisar } = useFormulario({
    nombre: '', rut: '', correo: usuario.correo ?? '', giro: '', web: '', calle: '', numero: '', codigoPostal: '',
  });
  const [fallo, setFallo] = useState('');
  const [enviando, setEnviando] = useState(false);

  const crear = async () => {
    if (enviando) return;
    if (!revisar(validar(datos))) return setFallo('Revisa los campos marcados.');
    setFallo('');
    setEnviando(true);
    try {
      await onSubmit({
        rut: datos.rut,
        nombre: datos.nombre.trim(),
        correo: datos.correo.trim(),
        giro: datos.giro.trim(),
        web: datos.web.trim() || null,
        calle: datos.calle.trim(),
        numero: Number(datos.numero),
        codigoPostal: Number(datos.codigoPostal),
      });
    } catch (e) {
      setFallo(e.message);
      setEnviando(false);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <Text style={estilos.titulo} accessibilityRole="header">Registro de empresas</Text>
      <Text style={estilos.texto}>Para vender necesitas registrar tu empresa.</Text>
      <Campo etiqueta="Nombre de la empresa" placeholder="Ej: Digitel" {...campo('nombre')} />
      <Campo etiqueta="RUT empresa" placeholder="Ej: 76123456-0" autoCapitalize="characters" autoCorrect={false} {...campo('rut', formatearRun)} />
      <Campo etiqueta="Correo" placeholder="Ej: ventas@correo.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} {...campo('correo')} />
      <Campo etiqueta="Giro" placeholder="Ej: Venta de tecnología" {...campo('giro')} />
      <Campo etiqueta="Página web (opcional)" placeholder="https://" keyboardType="url" autoCapitalize="none" autoCorrect={false} {...campo('web')} />
      <Campo etiqueta="Emprendedor responsable" value={usuario.nombreCompleto} editable={false} />
      <Campo etiqueta="Calle" placeholder="Ej: Tomás Roa y Alarcón" {...campo('calle')} />
      <Campo etiqueta="Número" placeholder="Ej: 463" keyboardType="number-pad" {...campo('numero', t => soloDigitos(t, 6))} />
      <Campo etiqueta="Código postal" placeholder="Ej: 5290000" keyboardType="number-pad" {...campo('codigoPostal', t => soloDigitos(t, 7))} />
      <Aviso texto={fallo} />
      <AppButton label="Crear empresa" onPress={crear} loading={enviando} style={{ alignSelf: 'center', minWidth: 190, borderRadius: 50 }} />
    </View>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: FUENTES.media, fontSize: 18 },
  texto: { fontFamily: FUENTES.normal, fontSize: 14 },
});
