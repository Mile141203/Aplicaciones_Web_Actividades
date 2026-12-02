<script setup>
// =====================================================================
//  TutorView.vue: revisión de propuestas y seguimiento por el tutor.
// =====================================================================
import { ref, reactive, computed, watch } from 'vue'
import { datos, nombreDe, registrarBitacora, guardarEnNube, abrirPdf } from '../utils/datos.js'
import { validarTexto } from '../utils/validaciones.js'

const props = defineProps({ usuario: { type: Object, required: true } })

// Expedientes asignados a este tutor
const asignados = computed(() =>
  datos.expedientes.filter((e) => e.tutor === props.usuario.correo)
)

const seleccionado = ref(asignados.value.length ? asignados.value[0].estudiante : '')

watch(asignados, (lista) => {
  if (lista.length && !lista.some((e) => e.estudiante === seleccionado.value)) {
    seleccionado.value = lista[0].estudiante
  }
})

const exp = computed(() =>
  asignados.value.find((e) => e.estudiante === seleccionado.value) || asignados.value[0]
)

const decision = ref('')
const observacion = ref('')
const mensaje = reactive({ tipo: '', texto: '' })

function mostrar(tipo, texto) {
  mensaje.tipo = tipo
  mensaje.texto = texto
}

async function guardarRevision() {
  const e = exp.value
  if (!e) return mostrar('error', 'No hay ningún estudiante seleccionado.')
  if (!decision.value) return mostrar('error', 'Selecciona una resolución.')

  const obsLimpia = observacion.value.trim()

  if (decision.value === 'Rechazado') {
    const err = validarTexto(obsLimpia, 'La observación', 300)
    if (err) return mostrar('error', err)
  }

  e.estado = decision.value
  e.observacion = obsLimpia

  if (Array.isArray(e.versiones) && e.versiones.length > 0) {
    const ultima = e.versiones[e.versiones.length - 1]
    ultima.estado = decision.value
    ultima.observacion = obsLimpia
  }

  registrarBitacora(
    props.usuario,
    `Marcó el proyecto de ${nombreDe(e.estudiante)} como "${decision.value}".`
  )
  await guardarEnNube()
  mostrar('ok', `Revisión guardada: ${decision.value}.`)
  decision.value = ''
  observacion.value = ''
}
</script>

<template>
  <div class="tarjeta">
    <h2>Revisión de Proyectos - {{ usuario.nombres }} {{ usuario.apellidos }}</h2>
    <p class="subtitulo">Estudiantes que Coordinación te ha asignado.</p>

    <p v-if="mensaje.texto" class="alerta" :class="mensaje.tipo === 'error' ? 'alerta-error' : 'alerta-ok'">
      {{ mensaje.texto }}
    </p>

    <p v-if="asignados.length === 0" class="alerta alerta-info">
      Aún no tienes estudiantes asignados por Coordinación.
    </p>

    <div v-else-if="exp">
      <div class="campo" style="max-width: 450px">
        <label>Estudiante:</label>
        <select v-model="seleccionado">
          <option v-for="e in asignados" :key="e.estudiante" :value="e.estudiante">
            {{ nombreDe(e.estudiante) }} - {{ e.estado }}
          </option>
        </select>
      </div>

      <div class="caja" style="margin-bottom: 16px">
        <p><strong>Tema:</strong> {{ exp.tema || 'Sin tema enviado' }}</p>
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
          <span v-else-if="exp.archivo">{{ exp.archivo }}</span>
          <span v-else class="gris">Ninguno</span>
        </p>
        <p><strong>Estado:</strong> {{ exp.estado }}</p>
      </div>

      <div class="caja">
        <div class="campo">
          <label>Resolución:</label>
          <select v-model="decision">
            <option value="">-- Decisión --</option>
            <option value="Tema Aprobado">Aprobar Tema</option>
            <option value="Rechazado">Rechazar con Observaciones</option>
            <option value="Tutoría Culminada">Culminar Tutoría (Enviar a Tribunal)</option>
          </select>
        </div>

        <div class="campo">
          <label>Observaciones:</label>
          <textarea
            v-model="observacion"
            placeholder="Obligatorio si se rechaza (mínimo 5 letras)"
          ></textarea>
        </div>

        <button type="button" class="boton" @click="guardarRevision">Guardar Revisión</button>
      </div>
    </div>
  </div>
</template>