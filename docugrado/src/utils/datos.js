// =====================================================================
//  DATOS DEL SISTEMA + localStorage
//  - "datos" es un objeto JSON con dos listas: usuarios y expedientes.
//  - Se guarda en localStorage con JSON.stringify() y se lee con JSON.parse().
//  - Todos los componentes importan este mismo objeto, así comparten los datos.
// =====================================================================
import { reactive, watch } from 'vue'
import { hashClave } from './seguridad.js'
import { estadoBase as estadoBaseDe } from './calculos.js'

// Se vuelve a exportar para que los componentes sigan importándola desde aquí
export { hashClave }

const CLAVE_DATOS = 'docugrado_datos_v2' // nombre con el que se guardan los datos
const CLAVE_SESION = 'docugrado_sesion_v2' // nombre con el que se guarda quién inició sesión

// Máximo de estudiantes EN CURSO (no avalados) que puede tener un tutor a la vez.
export const MAX_ESTUDIANTES_POR_TUTOR = 5

// La bitácora guarda como máximo estas entradas (así no llena el localStorage).
const MAX_BITACORA = 300

// Nombre bonito de cada rol (lo usan App.vue y CoordinadorView.vue)
export const NOMBRE_ROL = {
  estudiante: 'Estudiante',
  coordinador: 'Coordinador',
  tutor: 'Docente Tutor',
  tribunal: 'Tribunal Evaluador'
}

// Estados posibles de un expediente ("Avalado" agrupa a todos los "Avalado - 9.1/10")
export const ESTADOS = ['Sin entrega', 'Pendiente', 'Tema Aprobado', 'Rechazado', 'Tutoría Culminada', 'Avalado']

// Un expediente es la "carpeta" de un estudiante: su proyecto, su tutor y sus versiones.
export function nuevoExpediente(correoEstudiante) {
  return {
    estudiante: correoEstudiante,
    tutor: '', // correo del tutor (lo asigna Coordinación)
    estado: 'Sin entrega',
    tema: '',
    objetivo: '',
    archivo: '',
    observacion: '', // última observación del tutor
    versiones: [], // historial: v1.0, v2.0, ...
    referencias: [], // artículos guardados desde la API de Crossref
    tribunal: null // aquí se guarda la calificación y el comentario del tribunal
  }
}

// Datos de prueba: 1 coordinación (cuenta raíz), 1 estudiante, 1 tutor y 1 tribunal.
// También los usa el botón "Restaurar datos de prueba".
// OJO: aquí la clave se escribe como texto ('123') solo para que sea fácil de leer;
// protegerClaves() la convierte enseguida en un hash y borra el texto original.
export function crearDatosPrueba() {
  return {
    usuarios: [
      { correo: 'coord@uleam.edu.ec', clave: '123', nombres: 'Coordinación', apellidos: 'de Carrera', celular: '0991234567', rol: 'coordinador' },
      { correo: 'milena@uleam.edu.ec', clave: '123', nombres: 'Milena', apellidos: 'Loor', celular: '0987654321', rol: 'estudiante' },
      { correo: 'fabian@uleam.edu.ec', clave: '123', nombres: 'Fabián', apellidos: 'Zambrano', celular: '0981112233', rol: 'tutor' },
      { correo: 'tribunal@uleam.edu.ec', clave: '123', nombres: 'Roberto', apellidos: 'Cedeño', celular: '0984445566', rol: 'tribunal' }
    ],
    expedientes: [nuevoExpediente('milena@uleam.edu.ec')],
    bitacora: [] // historial de actividad (lo más reciente primero)
  }
}

// Lee los datos guardados. Si no hay nada (o están dañados) usa los de prueba.
function cargarDatos() {
  try {
    const texto = localStorage.getItem(CLAVE_DATOS)
    if (texto) {
      const guardado = JSON.parse(texto) // de texto JSON a objeto
      if (Array.isArray(guardado.usuarios) && Array.isArray(guardado.expedientes)) {
        // Los datos guardados con versiones anteriores no tenían bitácora
        if (!Array.isArray(guardado.bitacora)) guardado.bitacora = []
        // Los expedientes antiguos no tenían "referencias"
        guardado.expedientes.forEach((e) => {
          if (!Array.isArray(e.referencias)) e.referencias = []
        })
        return guardado
      }
    }
  } catch (error) {
    // Si localStorage falla o el JSON está dañado, se ignora y se usan los datos de prueba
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

// reactive() hace que Vue redibuje la pantalla cuando estos datos cambian.
export const datos = reactive(cargarDatos())
export const sesion = reactive({ correo: cargarSesion() })

// Cada vez que "datos" cambia (aunque sea un cambio profundo), se guarda en localStorage.
watch(
  datos,
  () => {
    try {
      localStorage.setItem(CLAVE_DATOS, JSON.stringify(datos)) // de objeto a texto JSON
    } catch (error) {
      // Si no se puede guardar, la app sigue funcionando (solo no persistirá)
    }
  },
  { deep: true, immediate: true }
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

// Vuelve a los datos de prueba y cierra la sesión.
export function restaurarDatos() {
  const nuevos = crearDatosPrueba()
  datos.usuarios = nuevos.usuarios
  datos.expedientes = nuevos.expedientes
  datos.bitacora = nuevos.bitacora
  sesion.correo = ''
  protegerClaves()
}

// ---------- Contraseñas cifradas (el hash está en seguridad.js) ----------
// Convierte cualquier "clave" en texto plano (datos de prueba o datos de versiones
// anteriores) en "claveHash" y borra el texto original. Si ya está todo cifrado, no hace nada.
export async function protegerClaves() {
  try {
    for (const usuario of datos.usuarios) {
      if (usuario.clave !== undefined) {
        usuario.claveHash = await hashClave(usuario.correo, usuario.clave)
        delete usuario.clave
      }
    }
  } catch (error) {
    // Si el navegador no soporta crypto.subtle, el login mostrará un aviso claro
  }
}

protegerClaves() // al abrir la app

// ---------- Bitácora de actividad ----------
// Cada acción importante queda anotada: fecha y hora, quién la hizo y qué hizo.
// Se guarda el nombre como texto para que el registro se entienda aunque la cuenta se elimine.
export function registrarBitacora(usuario, accion) {
  datos.bitacora.unshift({
    fecha: new Date().toISOString(),
    quien: `${nombreCompleto(usuario)} (${NOMBRE_ROL[usuario.rol]})`,
    accion
  })
  if (datos.bitacora.length > MAX_BITACORA) datos.bitacora.pop() // descarta la más antigua
}

// ---------- Funciones de ayuda (usan .find() y .filter()) ----------

export function buscarUsuario(correo) {
  return datos.usuarios.find((u) => u.correo === correo)
}

// Nombre completo: "Milena Loor"
export function nombreCompleto(usuario) {
  return usuario ? `${usuario.nombres} ${usuario.apellidos}` : ''
}

// Nombre completo a partir del correo ("Sin asignar" si no hay nadie)
export function nombreDe(correo) {
  const usuario = buscarUsuario(correo)
  return usuario ? nombreCompleto(usuario) : 'Sin asignar'
}

// Devuelve el expediente del estudiante; si no existe, lo crea.
export function expedienteDe(correoEstudiante) {
  let exp = datos.expedientes.find((e) => e.estudiante === correoEstudiante)
  if (!exp) {
    datos.expedientes.push(nuevoExpediente(correoEstudiante))
    exp = datos.expedientes.find((e) => e.estudiante === correoEstudiante)
  }
  return exp
}

// Estado "base" de un expediente: "Avalado - 9.1/10" cuenta simplemente como "Avalado".
export function estadoBase(exp) {
  return estadoBaseDe(exp.estado)
}

// Cuántos estudiantes EN CURSO tiene un tutor (los avalados ya terminaron y no cuentan).
export function cargaDe(correoTutor) {
  return datos.expedientes.filter((e) => e.tutor === correoTutor && estadoBase(e) !== 'Avalado').length
}

// Convierte la fecha guardada (texto ISO) en una fecha legible: 20/10/2026, 8:53:33 p. m.
export function formatearFecha(iso) {
  return new Date(iso).toLocaleString('es-EC')
}
