<script setup>
// =====================================================================
//  BuscadorReferencias.vue: busca artículos científicos con la API de
//  Crossref y deja guardar los que le sirvan al estudiante.
//  Pasos: 1) escribe un tema  2) fetch() a la API  3) se muestran los
//  resultados  4) "Guardar" los agrega a exp.referencias (localStorage).
// =====================================================================
import { ref } from 'vue'
import { buscarReferencias } from '../utils/api.js'

// "exp" es el expediente del estudiante (llega desde EstudianteView)
const props = defineProps({ exp: { type: Object, required: true } })

const texto = ref(props.exp.tema) // por defecto busca con el tema del proyecto
const resultados = ref([])
const cargando = ref(false) // true mientras se espera la respuesta
const error = ref('')
const buscado = ref(false) // para distinguir "no he buscado" de "sin resultados"

async function buscar() {
  error.value = ''
  if (texto.value.trim().length < 3) {
    error.value = 'Escribe al menos 3 letras para buscar.'
    return
  }
  cargando.value = true
  try {
    resultados.value = await buscarReferencias(texto.value) // espera la respuesta de la API
    buscado.value = true
  } catch (e) {
    // Sin internet o servicio caído: la app NO se rompe, solo avisa
    error.value = 'No se pudo consultar el servicio de referencias. Revisa tu conexión e inténtalo de nuevo.'
    resultados.value = []
  } finally {
    cargando.value = false
  }
}

// ¿Ya está guardada? (.some devuelve true si algún elemento cumple)
function estaGuardada(r) {
  return props.exp.referencias.some((g) => g.doi === r.doi)
}

function guardar(r) {
  if (estaGuardada(r)) return
  props.exp.referencias.push({ ...r }) // .push agrega; {...r} copia el objeto
}

function quitar(r) {
  // .filter deja todas menos la que se quiere quitar
  props.exp.referencias = props.exp.referencias.filter((g) => g.doi !== r.doi)
}
</script>

<template>
  <h3>Buscar referencias para mi proyecto</h3>
  <p class="subtitulo">Busca artículos científicos reales (servicio web Crossref) y guarda los que usarás en tu bibliografía.</p>

  <form class="acciones" style="align-items: center" @submit.prevent="buscar">
    <input v-model="texto" style="flex: 1; min-width: 220px" placeholder="Ej: sistemas de gestión académica" />
    <button type="submit" class="boton" :disabled="cargando">{{ cargando ? 'Buscando...' : 'Buscar' }}</button>
  </form>

  <p v-if="error" class="alerta alerta-error">{{ error }}</p>
  <p v-else-if="buscado && resultados.length === 0" class="gris">No se encontraron artículos para ese tema.</p>

  <div v-for="r in resultados" :key="r.doi" class="caja" style="margin-top: 12px">
    <p><strong>{{ r.titulo }}</strong></p>
    <p class="gris">{{ r.autores }} ({{ r.anio }}) <span v-if="r.revista">- {{ r.revista }}</span></p>
    <div class="acciones">
      <a v-if="r.url" :href="r.url" target="_blank" rel="noopener noreferrer">Ver artículo</a>
      <button class="boton boton-chico" :disabled="estaGuardada(r)" @click="guardar(r)">
        {{ estaGuardada(r) ? 'Guardada' : 'Guardar' }}
      </button>
    </div>
  </div>

  <h3>Mis referencias guardadas ({{ exp.referencias.length }})</h3>
  <p v-if="exp.referencias.length === 0" class="gris">Aún no has guardado referencias.</p>
  <ul v-else style="margin-left: 22px">
    <li v-for="g in exp.referencias" :key="g.doi" style="margin-bottom: 8px">
      {{ g.autores }} ({{ g.anio }}). {{ g.titulo }}.
      <a :href="g.url" target="_blank" rel="noopener noreferrer">{{ g.doi }}</a>
      <button class="enlace" style="margin-left: 8px" @click="quitar(g)">Quitar</button>
    </li>
  </ul>
</template>
