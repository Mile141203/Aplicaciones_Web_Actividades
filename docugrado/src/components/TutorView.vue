<script setup>
// =====================================================================
//  TutorView.vue: docente tutor.
//  Solo ve a los estudiantes que Coordinación le asignó.
//  Puede dictaminar 3 estados: "Tema Aprobado", "Rechazado" y "Tutoría Culminada".
//  "Tutoría Culminada" es el único estado que pasa el expediente al Tribunal.
// =====================================================================
import { ref, reactive, computed } from 'vue'
import { datos, nombreDe, nombreCompleto, formatearFecha, registrarBitacora, abrirPdf } from '../utils/datos.js'
import { validarObservacion } from '../utils/validaciones.js'

const props = defineProps({ usuario: { type: Object, required: true } })

// Estudiantes asignados a este tutor (.filter por el correo del tutor)
const misEstudiantes = computed(() => datos.expedientes.filter((e) => e.tutor === props.usuario.correo))

// Estudiante elegido en el <select> (por defecto, el primero)
const seleccionado = ref(misEstudiantes.value.length ? misEstudiantes.value[0].estudiante : '')

// Expediente del estudiante elegido (.find)
const exp = computed(
  () => misEstudiantes.value.find((e) => e.estudiante === seleccionado.value) || misEstudiantes.value[0]
)

const historial = computed(() => (exp.value ? [...exp.value.versiones].reverse() : []))

const decision = ref('')
const observacion = ref('')
const mensaje = reactive({ tipo: '', texto: '' })

// Estados en los que el tutor puede dictaminar
const ESTADOS_REVISABLES = ['Pendiente', 'Tema Aprobado']

function mostrar(tipo, texto) {
  mensaje.tipo = tipo
  mensaje.texto = texto
}

function guardarDecision() {
  const e = exp.value
  if (e.estado === 'Sin entrega') return mostrar('error', 'El estudiante no ha enviado nada aún.')
  if (!ESTADOS_REVISABLES.includes(e.estado)) {
    return mostrar('error', `Este proyecto está en estado "${e.estado}" y no se puede dictaminar ahora.`)
  }
  if (!decision.value) return mostrar('error', 'Selecciona una resolución.')
  if (decision.value === e.estado) return mostrar('error', `El proyecto ya está en estado "${e.estado}".`)

  const obs = observacion.value.trim()

  // Si rechaza, la observación es obligatoria (mínimo 5 letras)
  if (decision.value === 'Rechazado') {
    const error = validarObservacion(obs)
    if (error) return mostrar('error', error)
  }

  e.estado = decision.value
  e.observacion = obs

  // La decisión también se anota en la última versión (la que se revisó)
  const ultima = e.versiones[e.versiones.length - 1]
  if (ultima) {
    ultima.estado = decision.value
    ultima.observacion = obs
  }

  registrarBitacora(
    props.usuario,
    `Dictaminó "${decision.value}" en la ${ultima ? ultima.numero : 'versión'} de ${nombreDe(e.estudiante)}.`
  )
  mostrar('ok', `Decisión guardada para ${nombreDe(e.estudiante)}: ${decision.value}.`)
  decision.value = ''
  observacion.value = ''
}
</script>

<template>
  <div class="tarjeta">
    <h2>Revisión de Proyectos - {{ nombreCompleto(usuario) }}</h2>
    <p class="subtitulo">Estudiantes que Coordinación te ha asignado.</p>

    <p v-if="misEstudiantes.length === 0" class="alerta alerta-info">Aún no tienes estudiantes asignados.</p>

    <div v-else>
      <p v-if="mensaje.texto" class="alerta" :class="mensaje.tipo === 'error' ? 'alerta-error' : 'alerta-ok'">
        {{ mensaje.texto }}
      </p>

      <div class="campo" style="max-width: 450px">
        <label>Estudiante:</label>
        <select v-model="seleccionado">
          <option v-for="e in misEstudiantes" :key="e.estudiante" :value="e.estudiante">
            {{ nombreDe(e.estudiante) }} - {{ e.estado }}
          </option>
        </select>
      </div>

      <div class="cuadricula">
        <div class="caja">
          <p><strong>Tema:</strong> {{ exp.tema || '--' }}</p>
          <p><strong>Objetivo general:</strong> {{ exp.objetivo || '--' }}</p>
<p>
            <strong>Archivo:</strong>
            <button
              v-if="exp.archivo && exp.archivoData"
              type="button"
              class="enlace"
              @click="abrirPdf(exp.archivoData, exp.archivo)"
            >
              {{ exp.archivo }} (Ver / Descargar PDF)
            </button>
            <span v-else-if="exp.archivo">{{ exp.archivo }} (el archivo aún no se sincroniza)</span>
            <span v-else class="gris">Ninguno</span>
          </p>
          <p><strong>Estado:</strong> <span class="estado">{{ exp.estado }}</span></p>
        </div>
        <div class="caja">
          <div class="campo">
            <label>Resolución:</label>
            <select v-model="decision">
              <option value="">-- Decisión --</option>
              <option value="Tema Aprobado">Tema Aprobado</option>
              <option value="Rechazado">Rechazado</option>
              <option value="Tutoría Culminada">Tutoría Culminada</option>
            </select>
          </div>
          <div class="campo">
            <label>Observaciones:</label>
            <textarea v-model="observacion" placeholder="Obligatorio si se rechaza (mínimo 5 letras)"></textarea>
          </div>
        </div>
      </div>

      <button class="boton" @click="guardarDecision">Guardar Decisión</button>

      <h3>Referencias guardadas por el estudiante ({{ exp.referencias.length }})</h3>
      <p v-if="exp.referencias.length === 0" class="gris">El estudiante aún no ha guardado referencias.</p>
      <ul v-else style="margin-left: 22px">
        <li v-for="r in exp.referencias" :key="r.doi" style="margin-bottom: 8px">
          {{ r.autores }} ({{ r.anio }}). {{ r.titulo }}.
          <a :href="r.url" target="_blank" rel="noopener noreferrer">{{ r.doi }}</a>
        </li>
      </ul>

      <h3>Historial de versiones del estudiante</h3>
      <p v-if="historial.length === 0" class="gris">El estudiante aún no ha enviado versiones.</p>
      <table v-else class="tabla">
        <thead>
          <tr>
            <th>Versión</th>
            <th>Fecha y hora</th>
            <th>Tema</th>
            <th>Archivo</th>
            <th>Estado</th>
            <th>Observación</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="v in historial" :key="v.numero">
            <td class="estado">{{ v.numero }}</td>
            <td>{{ formatearFecha(v.fecha) }}</td>
            <td>{{ v.tema }}</td>
            <td>
              <button v-if="v.archivoData" type="button" class="enlace" @click="abrirPdf(v.archivoData, v.archivo)">{{ v.archivo }}</button>
              <span v-else>{{ v.archivo }}</span>
            </td>
            <td class="estado">{{ v.estado }}</td>
            <td>{{ v.observacion || '--' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>