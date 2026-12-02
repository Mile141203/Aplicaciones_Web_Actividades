// =====================================================================
//  DATOS DEL SISTEMA + NUBE (Firebase Realtime Database) + localStorage
//  - Sincroniza usuarios, expedientes y bitácora en tiempo real entre
//    distintas computadoras mediante fetch() + JSON.
// =====================================================================
import { reactive, watch } from 'vue'
import { hashClave } from './seguridad.js'
import { estadoBase as estadoBaseDe } from './calculos.js'

export { hashClave }

// URL de la base de datos en tiempo real (Firebase Realtime Database)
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
  })
  return obj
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
let guardadosEnCurso = 0
let guardadoPendiente = false
let ultimoCambioLocal = 0

// "Cambios sin subir": se activa en cada cambio local y SOLO se apaga cuando Firebase
// confirma el guardado (respuesta OK). Se recuerda en localStorage para sobrevivir a recargas.
// Mientras esté activo, la sincronización NO descarga datos de la nube (así no pisa tu envío).
const CLAVE_PENDIENTE = 'docugrado_pendiente_v1'
function leerPendiente() {
  try { return localStorage.getItem(CLAVE_PENDIENTE) === '1' } catch (e) { return false }
}
function marcarPendiente(valor) {
  cambiosSinSubir = valor
  try { localStorage.setItem(CLAVE_PENDIENTE, valor ? '1' : '0') } catch (e) { /* se ignora */ }
  estadoNube.pendiente = valor
}
let cambiosSinSubir = leerPendiente()

// Estado de la conexión con la nube, visible en pantalla (ver EstudianteView)
export const estadoNube = reactive({ pendiente: cambiosSinSubir, error: '' })

// Firma "estable" de los datos: ordena las claves y descarta null/undefined y arreglos vacíos.
// Firebase devuelve las claves en orden alfabético y OMITE arreglos vacíos y null; sin esto,
// local y remoto casi nunca se veían iguales y los datos se reemplazaban cada 5 segundos.
function canonico(valor) {
  if (Array.isArray(valor)) return valor.map(canonico)
  if (valor && typeof valor === 'object') {
    const salida = {}
    Object.keys(valor).sort().forEach((clave) => {
      const v = valor[clave]
      if (v === undefined || v === null) return
      if (Array.isArray(v) && v.length === 0) return
      salida[clave] = canonico(v)
    })
    return salida
  }
  return valor
}

function firmaDatos(obj) {
  return JSON.stringify(canonico({ usuarios: obj.usuarios, expedientes: obj.expedientes, bitacora: obj.bitacora }))
}

// Guarda los datos en Firebase usando fetch() + JSON (PUT).
// - Si ya hay un guardado en curso, se encola uno más (no hay PUT solapados).
// - Se revisa respuesta.ok: antes, un error de Firebase (401, 413, etc.) se ignoraba y
//   luego la sincronización traía la copia vieja ("Sin entrega") y borraba tu envío.
export async function guardarEnNube() {
  if (!URL_NUBE || URL_NUBE.includes('TU-PROYECTO')) return
  ultimoCambioLocal = Date.now()
  marcarPendiente(true)
  if (guardadosEnCurso > 0) {
    guardadoPendiente = true
    return
  }
  guardadosEnCurso++
  try {
    do {
      guardadoPendiente = false
      try {
        // Limpia cualquier propiedad undefined antes de enviar a Firebase
        const jsonLimpio = JSON.stringify(datos, (_, valor) => (valor === undefined ? null : valor))
        const respuesta = await fetch(`${URL_NUBE}/docugrado.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: jsonLimpio
        })
        if (!respuesta.ok) {
          estadoNube.error = `Firebase rechazó el guardado (error ${respuesta.status}). Se reintentará solo.`
        } else {
          estadoNube.error = ''
          if (!guardadoPendiente) marcarPendiente(false) // subido por completo
        }
      } catch (error) {
        estadoNube.error = 'Sin conexión con la nube. Tus cambios están guardados en este equipo y se reintentarán solos.'
      }
    } while (guardadoPendiente)
  } finally {
    guardadosEnCurso--
    ultimoCambioLocal = Date.now()
  }
}

// Lee los datos más recientes desde Firebase (GET)
export async function sincronizarDesdeNube() {
  if (!URL_NUBE || URL_NUBE.includes('TU-PROYECTO')) return
  // No descargar si estamos subiendo datos o si hubo un cambio local hace menos de 5 segundos
  if (guardadosEnCurso > 0 || Date.now() - ultimoCambioLocal < 5000) return

  // Hay cambios locales que Firebase aún no confirmó: reintenta subirlos y NO descargues,
  // porque la copia de la nube es más vieja y borraría lo que acabas de enviar.
  if (cambiosSinSubir) {
    await guardarEnNube()
    return
  }

  try {
    const respuesta = await fetch(`${URL_NUBE}/docugrado.json`)
    if (!respuesta.ok) return
    const remoto = await respuesta.json()
    if (guardadosEnCurso > 0 || cambiosSinSubir || Date.now() - ultimoCambioLocal < 5000) return

    if (remoto && Array.isArray(remoto.usuarios)) {
      normalizarDatos(remoto)
      const actualStr = firmaDatos(datos)
      const remotoStr = firmaDatos(remoto)
      if (actualStr !== remotoStr) {
        ignorarGuardado = true
        datos.usuarios = remoto.usuarios
        datos.expedientes = remoto.expedientes
        datos.bitacora = remoto.bitacora
        localStorage.setItem(CLAVE_DATOS, JSON.stringify(datos))
        setTimeout(() => { ignorarGuardado = false }, 100)
      }
    } else {
      await guardarEnNube()
    }
  } catch (error) {
    // se ignora si está sin conexión
  }
}

// Cada vez que cambia algo en "datos", guarda en localStorage Y en la nube
watch(
  datos,
  () => {
    try {
      localStorage.setItem(CLAVE_DATOS, JSON.stringify(datos))
    } catch (error) {
      // se ignora
    }
    if (!ignorarGuardado) {
      guardarEnNube()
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

// Arranca cifrando claves y sincronizando con la nube cada 5 segundos
protegerClaves().then(() => {
  sincronizarDesdeNube()
  setInterval(sincronizarDesdeNube, 5000)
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

// Abre un PDF guardado como DataURL (Base64) en una pestaña nueva.
// Los navegadores bloquean los enlaces <a href="data:..."> hacia pestañas nuevas,
// por eso se convierte a Blob y se abre con una URL temporal (blob:).
export function abrirPdf(dataUrl, nombreArchivo = 'documento.pdf') {
  if (!dataUrl) return
  try {
    const partes = dataUrl.split(',')
    const encabezado = partes[0] || ''
    const mime = (encabezado.match(/:(.*?)[;,]/) || [])[1] || 'application/pdf'
    const binario = atob(partes.slice(1).join(','))
    const bytes = new Uint8Array(binario.length)
    for (let i = 0; i < binario.length; i++) {
      bytes[i] = binario.charCodeAt(i)
    }
    const urlBlob = URL.createObjectURL(new Blob([bytes], { type: mime }))
    const enlace = document.createElement('a')
    enlace.href = urlBlob
    enlace.target = '_blank'
    enlace.rel = 'noopener'
    document.body.appendChild(enlace)
    enlace.click()
    enlace.remove()
    setTimeout(() => URL.revokeObjectURL(urlBlob), 60000)
  } catch (e) {
    const enlace = document.createElement('a')
    enlace.href = dataUrl
    enlace.download = nombreArchivo
    enlace.click()
  }
}