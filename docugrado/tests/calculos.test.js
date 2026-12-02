// Pruebas unitarias de los cálculos (promedio y estado).
import test from 'node:test'
import assert from 'node:assert/strict'
import { calcularPromedio, estadoBase } from '../src/utils/calculos.js'

test('promedio de 4 notas', () => {
  assert.equal(calcularPromedio([9, 8, 10, 9]), 9) // 36 / 4
})

test('promedio redondeado a 1 decimal', () => {
  assert.equal(calcularPromedio([9, 8, 9]), 8.7) // 8.666... -> 8.7
  assert.equal(calcularPromedio([10, 10, 9]), 9.7) // 9.666... -> 9.7
})

test('promedio es null si falta una nota o no es número', () => {
  assert.equal(calcularPromedio([9, undefined, 8]), null)
  assert.equal(calcularPromedio([9, '', 8]), null)
  assert.equal(calcularPromedio([9, NaN, 8]), null)
  assert.equal(calcularPromedio([]), null)
})

test('estadoBase agrupa todos los "Avalado - X/10" en "Avalado"', () => {
  assert.equal(estadoBase('Avalado - 9.1/10'), 'Avalado')
  assert.equal(estadoBase('Avalado - 7.0/10'), 'Avalado')
})

test('estadoBase deja igual los demás estados', () => {
  assert.equal(estadoBase('Pendiente'), 'Pendiente')
  assert.equal(estadoBase('Tutoría Culminada'), 'Tutoría Culminada')
})
