
export const REGEX_NOMBRE = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ ]{3,30}$/

// 10 dígitos y empieza con 09.
export const REGEX_CELULAR = /^09\d{8}$/

// Correo institucional: debe terminar en @uleam.edu.ec
export const REGEX_CORREO = /^[a-zA-Z0-9._%+-]+@uleam\.edu\.ec$/

// Archivo adjunto debe terminar en ".pdf" 
export const REGEX_PDF = /\.pdf$/i

// Tema y objetivo solo letras, números, espacios y signos básicos.
export const REGEX_TEXTO = /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ ,.;:()¿?¡!"\-]+$/

// Para contar caracteres: se quita todo lo que NO sea letra/número (g = en todo el texto)
const REGEX_NO_ALFANUMERICO = /[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ]/g

// Para contar letras: se quita todo lo que NO sea letra
const REGEX_NO_LETRA = /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g

// ---------- Funciones de validación ----------

export function validarNombres(texto, campo = 'El nombre') {
  return REGEX_NOMBRE.test(texto.trim())
    ? ''
    : `${campo} solo puede tener letras y espacios (de 3 a 30 caracteres).`
}

export function validarCelular(celular) {
  return REGEX_CELULAR.test(celular.trim())
    ? ''
    : 'El celular debe tener 10 dígitos y empezar con 09 (ej: 0987654321).'
}

export function validarCorreo(correo) {
  return REGEX_CORREO.test(correo.trim())
    ? ''
    : 'El correo debe ser institucional y terminar exactamente en @uleam.edu.ec.'
}

export function validarClave(clave) {
  return clave.trim().length >= 3 ? '' : 'La contraseña debe tener al menos 3 caracteres.'
}

export function validarArchivo(nombreArchivo) {
  return REGEX_PDF.test(nombreArchivo || '') ? '' : 'Debes adjuntar un archivo con extensión .pdf.'
}

// Sirve para el tema y para el objetivo general.
// "campo" es el nombre que aparece en el mensaje (ej: "El tema"); "maximo" es el largo permitido.
export function validarTexto(texto, campo, maximo = 300) {
  const limpio = texto.trim()
  if (limpio.length > maximo) {
    return `${campo} no puede pasar de ${maximo} caracteres.`
  }
  if (!REGEX_TEXTO.test(limpio)) {
    return `${campo} solo puede tener letras, números, espacios y signos básicos.`
  }
  // Se quitan espacios y signos; lo que queda debe tener mínimo 10 caracteres.
  if (limpio.replace(REGEX_NO_ALFANUMERICO, '').length < 10) {
    return `${campo} debe tener al menos 10 caracteres alfanuméricos.`
  }
  return ''
}

// Observación del tutor al rechazar: mínimo 5 letras.
export function validarObservacion(texto) {
  return texto.trim().replace(REGEX_NO_LETRA, '').length >= 5
    ? ''
    : 'Escribe una observación de al menos 5 letras.'
}

// Comentario final del tribunal: obligatorio, mínimo 10 letras.
export function validarComentario(texto) {
  return texto.trim().replace(REGEX_NO_LETRA, '').length >= 10
    ? ''
    : 'El comentario final del tribunal es obligatorio (mínimo 10 letras).'
}

// Nota entre el mínimo y el máximo (por defecto 1 y 10).
// "etiqueta" es el nombre del criterio para el mensaje.
export function validarNota(valor, etiqueta, minima = 1, maxima = 10) {
  if (typeof valor !== 'number' || isNaN(valor) || valor < minima || valor > maxima) {
    return `"${etiqueta}" debe ser un número entre ${minima} y ${maxima}.`
  }
  return ''
}
//
