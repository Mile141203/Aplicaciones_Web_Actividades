// Pruebas unitarias del servicio web (API Crossref).
// NO usan internet: se reemplaza fetch por una versión "falsa" que devuelve datos de ejemplo.
// Así las pruebas son rápidas y siempre dan el mismo resultado.
import test from 'node:test'
import assert from 'node:assert/strict'
import { simplificarReferencia, buscarReferencias } from '../src/utils/api.js'

// Un resultado de ejemplo con la misma forma que devuelve Crossref
const ejemplo = {
  title: ['Un <i>sistema</i> de titulación web'],
  author: [
    { given: 'Ana', family: 'Vera' },
    { given: 'Luis', family: 'Mero' },
    { given: 'Eva', family: 'Cano' },
    { given: 'Raúl', family: 'Pin' }
  ],
  issued: { 'date-parts': [[2021, 5, 3]] },
  'container-title': ['Revista de Software'],
  DOI: '10.1234/abc'
}

test('simplificarReferencia: toma título, año, revista y DOI', () => {
  const r = simplificarReferencia(ejemplo)
  assert.equal(r.anio, 2021)
  assert.equal(r.revista, 'Revista de Software')
  assert.equal(r.doi, '10.1234/abc')
})

test('simplificarReferencia: quita las etiquetas HTML del título', () => {
  assert.equal(simplificarReferencia(ejemplo).titulo, 'Un sistema de titulación web')
})

test('simplificarReferencia: muestra 3 autores y "et al." si hay más', () => {
  assert.equal(simplificarReferencia(ejemplo).autores, 'Ana Vera, Luis Mero, Eva Cano et al.')
})

test('simplificarReferencia: el enlace se arma con el DOI (no se confía en URLs externas)', () => {
  const r = simplificarReferencia({ ...ejemplo, URL: 'javascript:alert(1)' })
  assert.equal(r.url, 'https://doi.org/10.1234/abc')
})

test('simplificarReferencia: usa valores por defecto si faltan datos', () => {
  const r = simplificarReferencia({ DOI: '10.1/x' })
  assert.equal(r.titulo, 'Sin título')
  assert.equal(r.autores, 'Autor no disponible')
  assert.equal(r.anio, 's. f.')
  assert.equal(r.revista, '')
})

test('buscarReferencias: arma la URL, llama a fetch y devuelve los resultados simplificados', async () => {
  let urlPedida = ''
  globalThis.fetch = async (url) => {
    urlPedida = url
    return { ok: true, text: async () => JSON.stringify({ message: { items: [ejemplo] } }) }
  }
  const resultados = await buscarReferencias('  gestión académica ')
  assert.ok(urlPedida.startsWith('https://api.crossref.org/works?query='))
  assert.ok(urlPedida.includes('gesti%C3%B3n%20acad%C3%A9mica')) // tildes y espacios codificados
  assert.ok(urlPedida.includes('rows=5'))
  assert.equal(resultados.length, 1)
  assert.equal(resultados[0].doi, '10.1234/abc')
})

test('buscarReferencias: lanza un error si el servicio responde mal', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 500 })
  await assert.rejects(() => buscarReferencias('tema'), /500/)
})
