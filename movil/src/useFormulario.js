import { useState } from 'react';

// Estado de un formulario. campo('correo') entrega las props que necesita <Campo>.
export function useFormulario(inicial) {
  const [datos, setDatos] = useState(inicial);
  const [errores, setErrores] = useState({});

  const cambiar = (clave, valor) => {
    setDatos(d => ({ ...d, [clave]: valor }));
    setErrores(e => ({ ...e, [clave]: undefined }));
  };
  const campo = (clave, formato = t => t) => ({
    value: datos[clave],
    error: errores[clave],
    onChangeText: t => cambiar(clave, formato(t)),
  });
  // Guarda los errores encontrados y dice si el formulario se puede enviar.
  const revisar = encontrados => {
    setErrores(encontrados);
    return Object.keys(encontrados).length === 0;
  };
  const limpiar = () => { setDatos(inicial); setErrores({}); };

  return { datos, errores, cambiar, campo, revisar, limpiar };
}
