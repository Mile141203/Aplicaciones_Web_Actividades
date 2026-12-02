<script setup>
// =====================================================================
//  TribunalView.vue: Tribunal Evaluador.
//  El tribunal SOLO califica: no asigna tutores (eso lo hace Coordinación).
//  Solo aparecen los proyectos con estado "Tutoría Culminada".
//  La rúbrica (checklist + 4 criterios) viene de public/criterios.json.
//  El promedio se calcula en tiempo real con computed() y Math.
// =====================================================================
import { ref, reactive, computed } from 'vue'
import { datos, nombreDe, registrarBitacora, guardarEnNube, abrirPdf } from '../utils/datos.js'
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
    fecha: new Date().toISOString(),
    firmadoPor: props.usuario.correo
  }
  e.estado = `Avalado - ${promedio.value.toFixed(1)}/10`

  registrarBitacora(props.usuario, `Firmó el aval de ${nombreDe(e.estudiante)} con nota ${promedio.value.toFixed(1)}/10.`)
  await guardarEnNube()
  mostrar('ok', `Aval firmado para ${nombreDe(e.estudiante)} con nota ${promedio.value.toFixed(1)}/10.`)

  // Se limpia el formulario y se pasa al siguiente proyecto de la lista
  marcados.value = []
  comentario.value = ''
  Object.keys(notas).forEach((clave) => delete notas[clave])
  seleccionado.value = listos.value.length ? listos.value[0].estudiante : ''
}
</script>

<template>
  <div class="tarjeta">
    <h2>Aval Final y Calificación</h2>
    <p class="subtitulo">Solo aparecen los proyectos con "Tutoría Culminada".</p>

    <p v-if="mensaje.texto" class="alerta" :class="mensaje.tipo === 'error' ? 'alerta-error' : 'alerta-ok'">
      {{ mensaje.texto }}
    </p>

    <p v-if="!criterios" class="alerta alerta-info">Cargando rúbrica de evaluación...</p>

    <p v-else-if="listos.length === 0" class="alerta alerta-info">
      Aún no hay proyectos con tutoría culminada listos para avalar.
    </p>

    <div v-else>
      <div class="campo" style="max-width: 450px">
        <label>Estudiante a avalar:</label>
        <select v-model="seleccionado">
          <option v-for="e in listos" :key="e.estudiante" :value="e.estudiante">
            {{ nombreDe(e.estudiante) }} - {{ e.tema }}
          </option>
        </select>
      </div>

      <p>
        <strong>Tutor:</strong> {{ nombreDe(exp.tutor) }} &nbsp;|&nbsp;
        <strong>Archivo:</strong>
        <button
          v-if="exp.archivo && exp.archivoData"
          type="button"
          class="enlace"
          @click="abrirPdf(exp.archivoData, exp.archivo)"
        >
          {{ exp.archivo }} (Ver / Descargar PDF)
        </button>
        <span v-else-if="exp.archivo">{{ exp.archivo }}</span>
        <span v-else class="gris">Ninguno</span>
      </p>

      <div class="cuadricula">
        <!-- Requisitos normativos (salen de criterios.json) -->
        <div class="caja">
          <h3 style="margin-top: 0">Requisitos normativos</h3>
          <label v-for="c in criterios.checklist" :key="c.id" class="casilla">
            <input v-model="marcados" type="checkbox" :value="c.id" /> {{ c.texto }}
          </label>
        </div>

        <!-- Criterios de calificación (salen de criterios.json) -->
        <div class="caja">
          <h3 style="margin-top: 0">Criterios de calificación</h3>
          <div v-for="c in criterios.notas.criterios" :key="c.id" class="campo">
            <label>{{ c.etiqueta }} ({{ criterios.notas.minima }}-{{ criterios.notas.maxima }}):</label>
            <input
              v-model.number="notas[c.id]"
              type="number"
              step="0.1"
              :min="criterios.notas.minima"
              :max="criterios.notas.maxima"
            />
          </div>
          <p style="text-align: right">
            <strong>Promedio general:</strong> {{ promedio === null ? '--' : promedio.toFixed(1) }}/10
          </p>
        </div>
      </div>

      <div class="campo">
        <label>Observaciones / Comentario final del Tribunal (para el estudiante):</label>
        <textarea v-model="comentario" placeholder="Obligatorio. Escribe la retroalimentación final (mínimo 10 letras)."></textarea>
      </div>

      <button type="button" class="boton" @click="firmarAval">Firmar y Emitir Aval</button>
    </div>

    <h3>Proyectos avalados</h3>
    <p v-if="avalados.length === 0" class="gris">Todavía no hay proyectos avalados.</p>
    <table v-else class="tabla">
      <thead>
        <tr>
          <th>Estudiante</th>
          <th>Tema</th>
          <th>Tutor</th>
          <th>Estado</th>
          <th>Acta</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="e in avalados" :key="e.estudiante">
          <td>{{ nombreDe(e.estudiante) }}</td>
          <td>{{ e.tema }}</td>
          <td>{{ nombreDe(e.tutor) }}</td>
          <td class="estado">{{ e.estado }}</td>
          <td>
            <button type="button" class="boton boton-chico" @click="actaDe = actaDe === e.estudiante ? '' : e.estudiante">
              {{ actaDe === e.estudiante ? 'Ocultar' : 'Ver acta' }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <ActaAval v-if="expActa" :exp="expActa" />
  </div>
</template>