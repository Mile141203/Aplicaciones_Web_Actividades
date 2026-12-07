
// Promedio de las notas, redondeado a 1 decimal (usa Math).
// Devuelve null si falta alguna nota o si no es un número.
export function calcularPromedio(valores) {
  if (valores.length === 0) return null
  if (valores.some((n) => typeof n !== 'number' || isNaN(n))) return null
  const suma = valores.reduce((total, n) => total + n, 0)
  return Math.round((suma / valores.length) * 10) / 10 
}

// "Avalado - 9.1/10" cuenta simplemente como "Avalado"; los demás estados quedan igual.
export function estadoBase(estado) {
  return estado.startsWith('Avalado') ? 'Avalado' : estado
}
