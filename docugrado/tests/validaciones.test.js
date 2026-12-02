// Pruebas unitarias de las validaciones (RegExp).
// Cada prueba tiene la forma: "dado este dato, espero este resultado".
// '' (texto vacío) significa "dato válido"; cualquier otro texto es un mensaje de error.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  validarNombres,
  validarCelular,
  validarCorreo,
  validarClave,
  validarArchivo,
  validarTexto,
  validarObservacion,
  validarComentario,
  validarNota
} from '../src/utils/validaciones.js'

test('nombres: acepta letras, tildes y espacios', () => {
  assert.equal(validarNombres('Ana María'), '')
  assert.equal(validarNombres('Fabián Zambrano'), '')
})

test('nombres: rechaza números, símbolos, muy cortos y muy largos', () => {
  assert.notEqual(validarNombres('Ana123'), '')
  assert.notEqual(validarNombres('Al'), '')
  assert.notEqual(validarNombres('A'.repeat(31)), '')
})

test('celular: 10 dígitos que empiezan con 09', () => {
  assert.equal(validarCelular('0987654321'), '')
  assert.notEqual(validarCelular('0887654321'), '') // no empieza con 09
  assert.notEqual(validarCelular('098765432'), '') // 9 dígitos
  assert.notEqual(validarCelular('09876543ab'), '') // letras
})

test('correo: solo institucional @uleam.edu.ec', () => {
  assert.equal(validarCorreo('milena@uleam.edu.ec'), '')
  assert.notEqual(validarCorreo('milena@gmail.com'), '')
  assert.notEqual(validarCorreo('milena@uleam.edu.ec.com'), '')
  assert.notEqual(validarCorreo('@uleam.edu.ec'), '')
})

test('clave: mínimo 3 caracteres', () => {
  assert.equal(validarClave('123'), '')
  assert.notEqual(validarClave('12'), '')
})

test('archivo: debe terminar en .pdf (mayúsculas o minúsculas)', () => {
  assert.equal(validarArchivo('tesis.pdf'), '')
  assert.equal(validarArchivo('TESIS.PDF'), '')
  assert.notEqual(validarArchivo('tesis.docx'), '')
  assert.notEqual(validarArchivo(''), '')
})

test('tema/objetivo: largo mínimo, máximo y caracteres permitidos', () => {
  assert.equal(validarTexto('Sistema de titulación web', 'El tema', 150), '')
  assert.notEqual(validarTexto('Corto', 'El tema', 150), '') // menos de 10 alfanuméricos
  assert.notEqual(validarTexto('Tema con símbolos <script>', 'El tema', 150), '')
  assert.notEqual(validarTexto('a'.repeat(151), 'El tema', 150), '') // pasa el máximo
})

test('observación y comentario: mínimo de letras', () => {
  assert.equal(validarObservacion('Corrige el marco teórico'), '')
  assert.notEqual(validarObservacion('ok'), '')
  assert.equal(validarComentario('Excelente trabajo y sustentación'), '')
  assert.notEqual(validarComentario('bien'), '')
})

test('nota: número entre 1 y 10', () => {
  assert.equal(validarNota(9.5, 'Dominio'), '')
  assert.equal(validarNota(1, 'Dominio'), '')
  assert.equal(validarNota(10, 'Dominio'), '')
  assert.notEqual(validarNota(0, 'Dominio'), '')
  assert.notEqual(validarNota(11, 'Dominio'), '')
  assert.notEqual(validarNota('', 'Dominio'), '') // campo vacío
  assert.notEqual(validarNota(NaN, 'Dominio'), '')
})
