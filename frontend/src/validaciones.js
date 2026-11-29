export const categoriaValida = valor =>
  typeof valor === 'string' && /^\p{L}[\p{L}\p{M}]*(?:[ /&'’–-]+\p{L}[\p{L}\p{M}]*)*$/u.test(valor.trim());

export const nombrePersonalValido = valor =>
  typeof valor === 'string' && /^\p{L}[\p{L}\p{M}]*(?:[ '’-]+\p{L}[\p{L}\p{M}]*)*$/u.test(valor.trim());

export const correoValido = valor =>
  typeof valor === 'string' && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(valor);

export const enteroValido = (valor, minimo) =>
  /^\d+$/.test(String(valor)) && Number.isSafeInteger(Number(valor)) && Number(valor) >= minimo;
