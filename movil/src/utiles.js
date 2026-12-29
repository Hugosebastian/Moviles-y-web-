// Mismas reglas que frontend/src/EmpresaUtils.js y frontend/src/validaciones.js.
// Pesos chilenos: 109990 pasa a $109.990.
export const formatoCLP = valor =>
  '$' + Math.round(Number(valor) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Quita tildes y mayúsculas para comparar textos.
export const normalizar = texto => String(texto ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Escribe el RUN como 12345678-9 mientras la persona teclea.
export function formatearRun(texto) {
  const limpio = texto.toUpperCase().replace(/[^0-9K]/g, '');
  const cuerpo = limpio.slice(0, -1).replace(/K/g, '').slice(0, 8);
  const digito = limpio.slice(-1);
  if (!cuerpo) return digito === 'K' ? '' : digito;
  return `${cuerpo}-${digito}`;
}

// Comprueba el dígito verificador del RUN (módulo 11).
export function runValido(run) {
  const partes = String(run).match(/^(\d{1,8})-([0-9K])$/);
  if (!partes) return false;
  let suma = 0;
  let multiplicador = 2;
  for (const cifra of [...partes[1]].reverse()) {
    suma += Number(cifra) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }
  const resto = 11 - (suma % 11);
  const esperado = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
  return partes[2] === esperado;
}

// Deja solo números, hasta el máximo de cifras indicado.
export const soloDigitos = (texto, max) => texto.replace(/\D/g, '').slice(0, max);

export const correoValido = valor => /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(valor);

// Agrega las barras de DD/MM/AAAA mientras la persona teclea.
export function formatearFecha(texto) {
  const n = texto.replace(/\D/g, '').slice(0, 8);
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/');
}

// Convierte DD/MM/AAAA a AAAA-MM-DD, o devuelve null si la fecha no existe.
export function fechaISO(texto) {
  const partes = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!partes) return null;
  const [, dia, mes, anio] = partes;
  const fecha = new Date(Date.UTC(Number(anio), Number(mes) - 1, Number(dia)));
  if (fecha.getUTCMonth() !== Number(mes) - 1 || fecha.getUTCDate() !== Number(dia)) return null;
  return `${anio}-${mes}-${dia}`;
}

// Edad cumplida a partir de AAAA-MM-DD.
export function edad(iso, hoy = new Date()) {
  const [anio, mes, dia] = iso.split('-').map(Number);
  const cumplio = hoy.getMonth() + 1 > mes || (hoy.getMonth() + 1 === mes && hoy.getDate() >= dia);
  return hoy.getFullYear() - anio - (cumplio ? 0 : 1);
}

// Convierte AAAA-MM-DD a DD/MM/AAAA.
export function fechaVisible(iso) {
  const partes = String(iso ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : '';
}

const dos = n => String(n).padStart(2, '0');

// Fecha y hora con el reloj del teléfono, a partir de una fecha ISO completa.
export function fechaLocal(iso) {
  const f = new Date(iso);
  return `${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()}`;
}
export function horaLocal(iso) {
  const f = new Date(iso);
  return `${dos(f.getHours())}:${dos(f.getMinutes())}`;
}
