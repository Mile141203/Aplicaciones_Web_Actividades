<script setup>
// =====================================================================
//  ActaAval.vue: acta de aval de un proyecto ya calificado por el tribunal.
//  La usan EstudianteView (el estudiante ve la suya) y TribunalView.
//  Se puede:
//   - IMPRIMIR / guardar como PDF con window.print() (el CSS de impresión
//     en style.css oculta todo menos el acta).
//   - DESCARGAR en formato JSON (Blob + enlace temporal).
// =====================================================================
import { computed } from 'vue'
import { nombreDe, formatearFecha } from '../utils/datos.js'

// "exp" es el expediente avalado (siempre tiene exp.tribunal)
const props = defineProps({ exp: { type: Object, required: true } })

const t = computed(() => props.exp.tribunal)

// El acta como objeto: se usa para el JSON descargable
const acta = computed(() => ({
  estudiante: nombreDe(props.exp.estudiante),
  correo: props.exp.estudiante,
  tema: props.exp.tema,
  objetivo: props.exp.objetivo,
  tutor: nombreDe(props.exp.tutor),
  archivo: props.exp.archivo,
  requisitosVerificados: t.value.checklist,
  notas: t.value.notas,
  promedio: t.value.promedio,
  resultado: props.exp.estado,
  comentarioTribunal: t.value.comentario,
  fechaAval: t.value.fecha,
  firmadoPor: nombreDe(t.value.firmadoPor)
}))

function imprimir() {
  window.print() // abre el cuadro de impresión; ahí se puede elegir "Guardar como PDF"
}

function descargarJson() {
  // Blob = "archivo en memoria". Se crea un enlace temporal, se hace clic y se descarta.
  const texto = JSON.stringify(acta.value, null, 2) // objeto -> texto JSON con sangría
  const blob = new Blob([texto], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `acta-aval-${props.exp.estudiante.split('@')[0]}.json`
  enlace.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="acta">
    <h2 style="text-align: center">ACTA DE AVAL DE TITULACIÓN</h2>
    <p style="text-align: center" class="gris">Sistema de Registro y Control de Titulación - DocuGrado</p>

    <p><strong>Estudiante:</strong> {{ acta.estudiante }} ({{ acta.correo }})</p>
    <p><strong>Tema:</strong> {{ acta.tema }}</p>
    <p><strong>Objetivo general:</strong> {{ acta.objetivo }}</p>
    <p><strong>Docente tutor:</strong> {{ acta.tutor }}</p>
    <p><strong>Archivo:</strong> {{ acta.archivo }}</p>

    <h3>Requisitos normativos verificados</h3>
    <ul>
      <li v-for="r in acta.requisitosVerificados" :key="r">{{ r }}</li>
    </ul>

    <h3>Calificación</h3>
    <table class="tabla">
      <thead>
        <tr>
          <th>Criterio</th>
          <th>Nota</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="n in acta.notas" :key="n.criterio">
          <td>{{ n.criterio }}</td>
          <td class="estado">{{ n.nota }}</td>
        </tr>
      </tbody>
    </table>
    <p class="nota-final" style="margin-top: 14px">{{ acta.resultado }}</p>

    <p><strong>Comentario final del Tribunal:</strong> {{ acta.comentarioTribunal }}</p>
    <p style="margin-top: 24px">
      <strong>Firmado por:</strong> {{ acta.firmadoPor }} (Tribunal Evaluador)<br />
      <strong>Fecha de emisión:</strong> {{ formatearFecha(acta.fechaAval) }}
    </p>

    <!-- Estos botones no salen en la impresión (clase no-imprimir) -->
    <div class="acciones no-imprimir" style="margin-top: 20px">
      <button class="boton" @click="imprimir">Imprimir / Guardar PDF</button>
      <button class="boton" @click="descargarJson">Descargar JSON</button>
    </div>
  </div>
</template>
