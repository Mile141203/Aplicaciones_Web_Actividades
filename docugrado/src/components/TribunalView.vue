<script setup>
// =====================================================================
//  TribunalView.vue: Tribunal Evaluador.
//  El tribunal SOLO califica: no asigna tutores (eso lo hace Coordinación).
//  Solo aparecen los proyectos con estado "Tutoría Culminada".
//  La rúbrica (checklist + 4 criterios) viene de public/criterios.json.
//  El promedio se calcula en tiempo real con computed() y Math.
// =====================================================================
import { ref, reactive, computed } from 'vue'
import { datos, nombreDe, registrarBitacora, guardarEnNube } from '../utils/datos.js'
import ActaAval from './ActaAval.vue'
import { calcularPromedio } from '../utils/calculos.js'
import { validarNota, validarComentario } from '../utils/validaciones.js'

const props = defineProps({
  usuario: { type: Object, required: true },
  criterios: { type: Object, default: null } // viene de public/criterios.json (lo carga App.vue con fetch)
})

// Proyectos listos para calificar (.filter) y proyectos ya avalados
const listos = computed(() => datos.expedientes.filter((e) => e.estado === 'Tutoría Culminada'))
const avalados = computed(() => datos.expedientes.filter((e) => e.estado.startsWith('Avalado')))

// Estudiante elegido en el <select> (por defecto, el primero de la lista)
const seleccionado = ref(listos.value.length ? listos.value[0].estudiante : '')
const exp = computed(() => listos.value.find((e) => e.estudiante === seleccionado.value) || listos.value[0])

// Acta de aval que se está viendo (correo del estudiante; '' = ninguna)
const actaDe = ref('')
const expActa = computed(() => avalados.value.find((e) => e.estudiante === actaDe.value))

// Casillas marcadas del checklist: guarda los "id" de las marcadas
const marcados = ref([])

// Notas de los criterios. Ejemplo: notas.dominio = 9, notas.metodologia = 8.5
// (v-model.number convierte lo escrito en número; si el campo está vacío queda '')
const notas = reactive({})

// Comentario final del tribunal para el estudiante
const comentario = ref('')

// Promedio en tiempo real: computed se recalcula solo cuando cambian las notas.
// La cuenta (con Math) está en utils/calculos.js para poder probarla con pruebas unitarias.
const promedio = computed(() => {
  if (!props.criterios) return null
  const valores = props.criterios.notas.criterios.map((c) => notas[c.id]) // .map: las 4 notas
  return calcularPromedio(valores)
})

const mensaje = reactive({ tipo: '', texto: '' })

function mostrar(tipo, texto) {
  mensaje.tipo = tipo
  mensaje.texto = texto
}

async function firmarAval() {
  const e = exp.value
  const reglas = props.criterios

  if (!e) return mostrar('error', 'No hay proyectos con tutoría culminada para calificar.')
  if (e.estado !== 'Tutoría Culminada') {
    return mostrar('error', 'No puedes calificar: el tutor debe culminar la tutoría primero.')
  }
  if (marcados.value.length !== reglas.checklist.length) {
    return mostrar('error', 'Debes marcar los 3 requisitos normativos (antiplagio, vinculación y formato).')
  }

  // Se valida cada nota (.map) y se toma el primer error (.find)
  const errorNota = reglas.notas.criterios
    .map((c) => validarNota(notas[c.id], c.etiqueta, reglas.notas.minima, reglas.notas.maxima))
    .find((mensajeError) => mensajeError !== '')
  if (errorNota) return mostrar('error', errorNota)

  const errorComentario = validarComentario(comentario.value)
  if (errorComentario) return mostrar('error', errorComentario)

  // Se guarda la calificación completa dentro del expediente
  e.tribunal = {
    // .filter deja los requisitos marcados y .map se queda solo con su texto
    checklist: reglas.checklist.filter((c) => marcados.value.includes(c.id)).map((c) => c.texto),
    notas: reglas.notas.criterios.map((c) => ({ criterio: c.etiqueta, nota: notas[c.id] })),
    promedio: promedio.value,
    comentario: comentario.value.trim(),