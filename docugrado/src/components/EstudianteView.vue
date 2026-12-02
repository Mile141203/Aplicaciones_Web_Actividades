<script setup>
// =====================================================================
//  EstudianteView.vue: envío del proyecto y historial de versiones.
//  Cada vez que el estudiante envía, se guarda una versión nueva
//  (v1.0, v2.0, ...) con la fecha y hora exacta (objeto Date).
// =====================================================================
import { ref, reactive, computed } from 'vue'
import { expedienteDe, nombreDe, nombreCompleto, formatearFecha, registrarBitacora, guardarEnNube } from '../utils/datos.js'
import ActaAval from './ActaAval.vue'
import BuscadorReferencias from './BuscadorReferencias.vue'
import { validarTexto, validarArchivo } from '../utils/validaciones.js'

// "usuario" llega desde App.vue (es el estudiante que inició sesión)
const props = defineProps({ usuario: { type: Object, required: true } })

// Expediente (carpeta) de este estudiante
const exp = expedienteDe(props.usuario.correo)

// Campos del formulario (empiezan con lo último que se guardó)
const tema = ref(exp.tema)
const objetivo = ref(exp.objetivo)
const inputArchivo = ref(null) // referencia al <input type="file">
const mensaje = reactive({ tipo: '', texto: '' })
const verActa = ref(false) // muestra u oculta el acta de aval

// Estados en los que el estudiante puede enviar o corregir su proyecto
const ESTADOS_EDITABLES = ['Sin entrega', 'Rechazado', 'Tema Aprobado']

const puedeEnviar = computed(() => !!exp.tutor && ESTADOS_EDITABLES.includes(exp.estado))

// Historial con la versión más reciente arriba ([...lista] copia el arreglo para no alterarlo)
const historial = computed(() => [...exp.versiones].reverse())


function mostrar(tipo, texto) {
  mensaje.tipo = tipo
  mensaje.texto = texto
}

async function enviar() {
  if (!exp.tutor) {
    return mostrar('error', 'Aún no tienes un tutor asignado. Coordinación debe asignarte uno antes de enviar.')
  }
  if (!ESTADOS_EDITABLES.includes(exp.estado)) {
    return mostrar('error', `Tu proyecto está en estado "${exp.estado}" y no se puede modificar ahora.`)
  }

  const temaLimpio = tema.value.trim()
  const objetivoLimpio = objetivo.value.trim()

  // Si no eligió un archivo nuevo, se conserva el nombre del archivo anterior
  const archivoNuevo = inputArchivo.value.files[0]
  const nombreArchivo = archivoNuevo ? archivoNuevo.name : exp.archivo

  // Validaciones (cada una devuelve '' si está bien o un mensaje de error)
  const error =
    validarTexto(temaLimpio, 'El tema', 150) ||
    validarTexto(objetivoLimpio, 'El objetivo general', 500) ||
    validarArchivo(nombreArchivo)
  if (error) return mostrar('error', error)

  // Se actualiza el expediente
  exp.tema = temaLimpio
  exp.objetivo = objetivoLimpio
  exp.archivo = nombreArchivo
  exp.estado = 'Pendiente'
  exp.observacion = ''

  // Se agrega una versión nueva al historial (.push)
  const numeroVersion = `v${exp.versiones.length + 1}.0`
  exp.versiones.push({
    numero: numeroVersion,
    fecha: new Date().toISOString(), // fecha y hora exacta del envío
    tema: temaLimpio,
    archivo: nombreArchivo,
    estado: 'Pendiente',
    observacion: ''
  })
  
  registrarBitacora(props.usuario, `Envió la ${numeroVersion} de su proyecto: "${temaLimpio}".`)

  inputArchivo.value.value = '' // limpia el campo de archivo
  await guardarEnNube()
  mostrar('ok', 'Proyecto enviado a tu tutor.')
}
</script>

<template>
  <div class="tarjeta">
    <h2>Envío de Propuesta - {{ nombreCompleto(usuario) }}</h2>
    <p class="subtitulo">Completa los datos de tu proyecto y envíalo para revisión.</p>

    <p v-if="!exp.tutor" class="alerta alerta-info">
      Aún no tienes un tutor asignado. Coordinación debe asignarte uno antes de que puedas enviar tu propuesta.
    </p>
    <p v-if="mensaje.texto" class="alerta" :class="mensaje.tipo === 'error' ? 'alerta-error' : 'alerta-ok'">
      {{ mensaje.texto }}
    </p>

    <div class="cuadricula">
      <div class="caja">
        <div class="campo">
          <label>Tema:</label>
          <input v-model="tema" :disabled="!puedeEnviar" maxlength="150" placeholder="Entre 10 y 150 caracteres" />
        </div>
        <div class="campo">
          <label>Objetivo general:</label>
          <textarea v-model="objetivo" :disabled="!puedeEnviar" maxlength="500" placeholder="Entre 10 y 500 caracteres"></textarea>
        </div>
      </div>

      <div class="caja">
        <div class="campo">
          <label>Archivo (PDF obligatorio):</label>
          <input ref="inputArchivo" type="file" accept=".pdf" :disabled="!puedeEnviar" />
        </div>
        <p class="gris">{{ exp.archivo ? 'Archivo actual: ' + exp.archivo : 'Ningún archivo subido.' }}</p>
        <hr style="margin: 16px 0" />
        <p><strong>Estado:</strong> <span class="estado" style="color: blue">{{ exp.estado }}</span></p>
        <p><strong>Tutor asignado:</strong> {{ nombreDe(exp.tutor) }}</p>
        <p v-if="exp.observacion" style="color: #a00"><strong>Observación del tutor:</strong> {{ exp.observacion }}</p>
      </div>
    </div>

    <button class="boton" :disabled="!puedeEnviar" @click="enviar">
      {{ exp.estado === 'Rechazado' ? 'Reenviar al Tutor' : 'Enviar al Tutor' }}
    </button>

    <!-- Resultado del Tribunal: solo aparece cuando el proyecto ya fue avalado -->
    <div v-if="exp.tribunal" class="caja resultado">
      <h3 style="margin-top: 0">Calificación definitiva del Tribunal</h3>
      <p class="nota-final">{{ exp.estado }}</p>
      <table class="tabla">
        <thead>
          <tr>
            <th>Criterio</th>
            <th>Nota</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="n in exp.tribunal.notas" :key="n.criterio">
            <td>{{ n.criterio }}</td>
            <td class="estado">{{ n.nota }}</td>
          </tr>
        </tbody>
      </table>
      <p style="margin-top: 14px"><strong>Comentario final del Tribunal:</strong> {{ exp.tribunal.comentario }}</p>
      <button class="boton" @click="verActa = !verActa">{{ verActa ? 'Ocultar acta de aval' : 'Ver acta de aval' }}</button>
    </div>

    <!-- Acta de aval: se puede imprimir / guardar como PDF o descargar en JSON -->
    <ActaAval v-if="exp.tribunal && verActa" :exp="exp" />

    <!-- Servicio web (API Crossref): buscar y guardar referencias -->
    <BuscadorReferencias :exp="exp" />

    <h3>Historial de versiones</h3>
    <p v-if="historial.length === 0" class="gris">Aún no hay versiones enviadas.</p>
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
          <td>{{ v.archivo }}</td>
          <td class="estado">{{ v.estado }}</td>
          <td>{{ v.observacion || '--' }}</td>
        </tr>
      </tbody>
    </table>

  </div>
</template>
