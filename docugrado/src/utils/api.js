// =====================================================================
//  api.js: consumo de un SERVICIO WEB (API) con fetch().
//  Usamos la API pública de Crossref (api.crossref.org): busca artículos
//  científicos por tema. Es gratis, no pide clave y devuelve JSON.
//  Sirve para que el estudiante encuentre referencias para su proyecto.
// =====================================================================

// Convierte un resultado "crudo" de Crossref en un objeto simple para nuestra pantalla.
export function simplificarReferencia(item) {
  // Los autores vienen como [{ given: 'Ana', family: 'Vera' }, ...]
  const autores = (item.author || [])
    .map((a) => `${a.given || ''} ${a.family || ''}`.trim())
    .filter((nombre) => nombre !== '')

  // La fecha viene como { 'date-parts': [[2021, 5, 3]] } -> nos quedamos con el año
  const partes = item.issued && item.issued['date-parts'] && item.issued['date-parts'][0]

  const titulo = (item.title && item.title[0]) || 'Sin título'

  return {
    // Se quitan etiquetas HTML (<i>, <b>) que a veces traen los títulos
    titulo: titulo.replace(/<[^>]*>/g, ''),
    autores: autores.slice(0, 3).join(', ') + (autores.length > 3 ? ' et al.' : '') || 'Autor no disponible',
    anio: partes && partes[0] ? partes[0] : 's. f.',
    revista: (item['container-title'] && item['container-title'][0]) || '',
    doi: item.DOI || '',
    // El enlace se arma nosotros con el DOI: nunca se confía en una URL que venga de afuera
    url: item.DOI ? `https://doi.org/${item.DOI}` : ''
  }
}

// Busca hasta 5 artículos sobre un tema. Es "async": devuelve una promesa (espera la respuesta).
export async function buscarReferencias(texto) {
  const consulta = encodeURIComponent(texto.trim()) // cuida los espacios y tildes de la URL
  const url = `https://api.crossref.org/works?query=${consulta}&rows=5&select=title,author,issued,DOI,container-title`

  const respuesta = await fetch(url) // pide los datos al servicio web
  if (!respuesta.ok) throw new Error(`El servicio respondió con error ${respuesta.status}`)

  const contenido = JSON.parse(await respuesta.text()) // de texto JSON a objeto
  return contenido.message.items.map(simplificarReferencia) // .map: cada resultado -> versión simple
}
