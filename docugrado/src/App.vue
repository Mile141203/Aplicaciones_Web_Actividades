<script setup>
// =====================================================================
//  App.vue: componente principal.
//  Decide qué pantalla mostrar según el rol del usuario que inició sesión.
// =====================================================================
import { ref, computed, onMounted } from 'vue'
import { sesion, buscarUsuario, nombreCompleto, restaurarDatos, NOMBRE_ROL } from './utils/datos.js'
import LoginRegister from './components/LoginRegister.vue'
import CoordinadorView from './components/CoordinadorView.vue'
import EstudianteView from './components/EstudianteView.vue'
import TutorView from './components/TutorView.vue'
import TribunalView from './components/TribunalView.vue'

// Usuario que inició sesión (se busca por su correo guardado en "sesion")
const usuario = computed(() => buscarUsuario(sesion.correo))

// ---------- Consumo de datos con fetch() ----------
// Los criterios de evaluación del tribunal se leen del archivo public/criterios.json
const criterios = ref(null)

// Se usan solo si el archivo no se pudo cargar (por ejemplo, sin servidor)
const CRITERIOS_RESPALDO = {
  checklist: [
    { id: 'antiplagio', texto: 'Certificado Antiplagio' },
    { id: 'vinculacion', texto: 'Horas de Vinculación / Prácticas' },
    { id: 'formato', texto: 'Formato Institucional' }
  ],
  notas: {
    minima: 1,
    maxima: 10,
    criterios: [
      { id: 'dominio', etiqueta: 'Dominio y Redacción' },
      { id: 'metodologia', etiqueta: 'Metodología' },
      { id: 'resultados', etiqueta: 'Resultados / Prototipo' },
      { id: 'sustentacion', etiqueta: 'Sustentación' }
    ]
  }
}

onMounted(async () => {
  try {
    // BASE_URL hace que la ruta funcione igual en Vercel, Netlify y GitHub Pages
    const respuesta = await fetch(import.meta.env.BASE_URL + 'criterios.json')
    if (!respuesta.ok) throw new Error('No se pudo leer criterios.json')
    const texto = await respuesta.text()
    criterios.value = JSON.parse(texto) // de texto JSON a objeto
  } catch (error) {
    criterios.value = CRITERIOS_RESPALDO
  }
})

function salir() {
  sesion.correo = ''
}

function restaurar() {
  if (confirm('Se borrarán todos los datos y volverán los datos de prueba. ¿Continuar?')) {
    restaurarDatos()
  }
}
</script>

<template>
  <header class="encabezado">
    <h1>SISTEMA DE REGISTRO Y CONTROL DE TITULACIÓN</h1>
    <div v-if="usuario" class="zona-usuario">
      <span>{{ nombreCompleto(usuario) }} ({{ NOMBRE_ROL[usuario.rol] }})</span>
      <button class="boton boton-chico" @click="salir">Salir</button>
    </div>
    <span v-else>Invitado</span>
  </header>

  <main class="contenido">
    <!-- v-if / v-else-if: solo se muestra UNA pantalla, según el rol -->
    <LoginRegister v-if="!usuario" />
    <CoordinadorView v-else-if="usuario.rol === 'coordinador'" :usuario="usuario" />
    <EstudianteView v-else-if="usuario.rol === 'estudiante'" :key="usuario.correo" :usuario="usuario" />
    <TutorView v-else-if="usuario.rol === 'tutor'" :key="usuario.correo" :usuario="usuario" />
    <TribunalView v-else-if="usuario.rol === 'tribunal'" :key="usuario.correo" :usuario="usuario" :criterios="criterios" />
  </main>

  <footer class="pie">
    <span>DocuGrado &copy; Sistema de Titulación</span>
    <button class="enlace-discreto" @click="restaurar">Restaurar datos de prueba</button>
  </footer>
</template>
