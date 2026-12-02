// =====================================================================
//  DATOS DEL SISTEMA + NUBE (Firebase Realtime Database) + localStorage
// =====================================================================
import { reactive, watch } from 'vue'
import { hashClave } from './seguridad.js'
import { estadoBase as estadoBaseDe } from './calculos.js'

export { hashClave }

const URL_NUBE = 'https://docugrado-default-rtdb.firebaseio.com'

const CLAVE_DATOS = 'docugrado_datos_v2'
const CLAVE_SESION = 'docugrado_sesion_v2'

export const MAX_ESTUDIANTES_POR_TUTOR = 5
const MAX_BITACORA = 300

export const NOMBRE_ROL = {
  estudiante: 'Estudiante',
  coordinador: 'Coordinador',
  tutor: 'Docente Tutor',
  tribunal: 'Tribunal Evaluador'
}

export const ESTADOS = ['Sin entrega', 'Pendiente', 'Tema Aprobado', 'Rechazado', 'Tutoría Culminada', 'Avalado']

export function nuevoExpediente(correoEstudiante) {
  return {
    estudiante: correoEstudiante,
    tutor: '',
    estado: 'Sin entrega',
    tema: '',
    objetivo: '',
    archivo: '',
    archivoData: '',
    observacion: '',
    versiones: [],
    referencias: [],
    tribunal: null
  }
}

export function crearDatosPrueba() {
  return {
    usuarios: [
      { correo: 'coord@uleam.edu.ec', clave: '123', nombres: 'Coordinación', apellidos: 'de Carrera', celular: '0991234567', rol: 'coordinador' },
      { correo: 'milena@uleam.edu.ec', clave: '123', nombres: 'Milena', apellidos: 'Loor', celular: '0987654321', rol: 'estudiante' },
      { correo: 'fabian@uleam.edu.ec', clave: '123', nombres: 'Fabián', apellidos: 'Zambrano', celular: '0981112233', rol: 'tutor' },
      { correo: 'tribunal@uleam.edu.ec', clave: '123', nombres: 'Roberto', apellidos: 'Cedeño', celular: '0984445566', rol: 'tribunal' }
    ],
    expedientes: [nuevoExpediente('milena@uleam.edu.ec')],
    bitacora: []
  }
}

function normalizarDatos(obj) {
  if (!Array.isArray(obj.usuarios)) obj.usuarios = []
  if (!Array.isArray(obj.expedientes)) obj.expedientes = []
  if (!Array.isArray(obj.bitacora)) obj.bitacora = []
  obj.expedientes.forEach((e) => {
    if (!Array.isArray(e.versiones)) e.versiones = []
    if (!Array.isArray(e.referencias)) e.referencias = []
    if (typeof e.archivoData !== 'string') e.archivoData = ''
  })
  return obj
}

function guardarEnLocalStorageSeguro() {
  try {
    // En localStorage guardamos sin el Base64 gigante para no saturar los 5 MB del navegador
    const copiaLigera = {
      usuarios: datos.usuarios,
      bitacora: datos.bitacora,
      expedientes: datos.expedientes.map((e) => ({
        ...e,
        archivoData: '',
        versiones: (e.versiones || []).map((v) => ({ ...v, archivoData: '' }))
      }))
    }
    localStorage.setItem(CLAVE_DATOS, JSON.stringify(copiaLigera))
  } catch (error) {
    // Si localStorage está lleno, no detiene la app
  }
}

function cargarDatosLocales() {
  try {
    const texto = localStorage.getItem(CLAVE_DATOS)
    if (texto) {
      const guardado = JSON.parse(texto)
      if (Array.isArray(guardado.usuarios) && Array.isArray(guardado.expedientes)) {
        return normalizarDatos(guardado)
      }
    }
  } catch (error) {
    // se ignora
  }
  return crearDatosPrueba()
}

function cargarSesion() {
  try {
    return localStorage.getItem(CLAVE_SESION) || ''
  } catch (error) {
    return ''
  }
}

export const datos = reactive(cargarDatosLocales())
export const sesion = reactive({ correo: cargarSesion() })

let ignorarGuardado = false
let guardandoAhora = false
let ultimoCambioLocal = 0
let temporizadorNube = null

export async function guardarEnNube() {
  if (!URL_NUBE || URL_NUBE.includes('TU-PROYECTO')) return
  if (temporizadorNube) {
    clearTimeout(temporizadorNube)
    temporizadorNube = null
  }
  guardandoAhora = true
  ultimoCambioLocal = Date.now()
  try {
    const jsonLimpio = JSON.stringify(datos, (_, valor) => (valor === undefined ? null : valor))
    await fetch(`${URL_NUBE}/docugrado.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: jsonLimpio
    })
    ultimoCambioLocal = Date.now()
  } catch (error) {
    // se ignora si no hay red
  } finally {
    guardandoAhora = false
  }
}

export async function sincronizarDesdeNube() {
  if (!URL_NUBE || URL_NUBE.includes('TU-PROYECTO')) return
  if (guardandoAhora || Date.now() - ultimoCambioLocal < 8000) return

  try {
    const respuesta = await fetch(`${URL_NUBE}/docugrado.json`)
    if (!respuesta.ok) return
    const remoto = await respuesta.json()
    if (guardandoAhora || Date.now() - ultimoCambioLocal < 8000) return

    if (remoto && Array.isArray(remoto.usuarios)) {
      normalizarDatos(remoto)
      ignorarGuardado = true
      datos.usuarios = remoto.usuarios
      datos.expedientes = remoto.expedientes
      datos.bitacora = remoto.bitacora
      guardarEnLocalStorageSeguro()
      setTimeout(() => { ignorarGuardado = false }, 150)
    } else {
      await guardarEnNube()
    }
  } catch (error) {
    // se ignora
  }
}

watch(
  datos,
  () => {
    guardarEnLocalStorageSeguro()
    if (!ignorarGuardado) {
      ultimoCambioLocal = Date.now()
      if (temporizadorNube) clearTimeout(temporizadorNube)
      temporizadorNube = setTimeout(() => {
        guardarEnNube()
      }, 600)
    }
  },
  { deep: true }
)

watch(
  () => sesion.correo,
  (correo) => {
    try {
      localStorage.setItem(CLAVE_SESION, correo)
    } catch (error) {
      // se ignora
    }
  }
)

export async function restaurarDatos() {
  const nuevos = crearDatosPrueba()
  datos.usuarios = nuevos.usuarios
  datos.expedientes = nuevos.expedientes
  datos.bitacora = nuevos.bitacora
  sesion.correo = ''
  await protegerClaves()
  await guardarEnNube()
}

export async function protegerClaves() {
  try {
    let cambio = false
    for (const usuario of datos.usuarios) {
      if (usuario.clave !== undefined) {
        usuario.claveHash = await hashClave(usuario.correo, usuario.clave)
        delete usuario.clave
        cambio = true
      }
    }
    if (cambio) await guardarEnNube()
  } catch (error) {
    // se ignora
  }
}

protegerClaves().then(() => {
  sincronizarDesdeNube()
  setInterval(sincronizarDesdeNube, 6000)
})

export function registrarBitacora(usuario, accion) {
  datos.bitacora.unshift({
    fecha: new Date().toISOString(),
    quien: `${nombreCompleto(usuario)} (${NOMBRE_ROL[usuario.rol]})`,
    accion
  })
  if (datos.bitacora.length > MAX_BITACORA) datos.bitacora.pop()
}

export function buscarUsuario(correo) {
  return datos.usuarios.find((u) => u.correo === correo)
}

export function nombreCompleto(usuario) {
  return usuario ? `${usuario.nombres} ${usuario.apellidos}` : ''
}

export function nombreDe(correo) {
  const usuario = buscarUsuario(correo)
  return usuario ? nombreCompleto(usuario) : 'Sin asignar'
}

export function expedienteDe(correoEstudiante) {
  let exp = datos.expedientes.find((e) => e.estudiante === correoEstudiante)
  if (!exp) {
    datos.expedientes.push(nuevoExpediente(correoEstudiante))
    exp = datos.expedientes.find((e) => e.estudiante === correoEstudiante)
  }
  return exp
}

export function estadoBase(exp) {
  return estadoBaseDe(exp.estado)
}

export function cargaDe(correoTutor) {
  return datos.expedientes.filter((e) => e.tutor === correoTutor && estadoBase(e) !== 'Avalado').length
}

export function formatearFecha(iso) {
  return new Date(iso).toLocaleString('es-EC')
}

export function abrirPdf(dataUrl, nombreArchivo = 'documento.pdf') {
  if (!dataUrl) return
  try {
    const partes = dataUrl.split(',')
    const mime = partes[0].match(/:(.*?);/)[1]
    const binario = atob(partes[1])
    const bytes = new Uint8Array(binario.length)
    for (let i = 0; i < binario.length; i++) {
      bytes[i] = binario.charCodeAt(i)
    }
    const blob = new Blob([bytes], { type: mime })
    const urlBlob = URL.createObjectURL(blob)
    window.open(urlBlob, '_blank', 'noopener,noreferrer')
  } catch (e) {
    const enlace = document.createElement('a')
    enlace.href = dataUrl
    enlace.download = nombreArchivo
    enlace.click()
  }
}