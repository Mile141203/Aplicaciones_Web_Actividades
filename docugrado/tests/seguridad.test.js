// Pruebas unitarias del cifrado de contraseñas (hash SHA-256).
import test from 'node:test'
import assert from 'node:assert/strict'
import { hashClave } from '../src/utils/seguridad.js'

test('el hash tiene 64 caracteres hexadecimales', async () => {
  const hash = await hashClave('milena@uleam.edu.ec', '123')
  assert.match(hash, /^[0-9a-f]{64}$/)
})

test('la misma clave y correo dan siempre el mismo hash', async () => {
  const a = await hashClave('milena@uleam.edu.ec', '123')
  const b = await hashClave('milena@uleam.edu.ec', '123')
  assert.equal(a, b)
})

test('con la misma clave pero distinto correo, el hash cambia (sal)', async () => {
  const a = await hashClave('milena@uleam.edu.ec', '123')
  const b = await hashClave('fabian@uleam.edu.ec', '123')
  assert.notEqual(a, b)
})

test('una clave distinta da un hash distinto', async () => {
  const a = await hashClave('milena@uleam.edu.ec', '123')
  const b = await hashClave('milena@uleam.edu.ec', '124')
  assert.notEqual(a, b)
})

test('el hash nunca contiene la contraseña original', async () => {
  const hash = await hashClave('milena@uleam.edu.ec', 'secreta')
  assert.ok(!hash.includes('secreta'))
})
