<script setup>
// =====================================================================
//  CoordinadorView.vue: Coordinación de Carrera (cuenta raíz).
//  Hace CUATRO cosas:
//   1) Resumen: contadores por estado (usa .filter() y .length).
//   2) Gestión de personal: crea, EDITA y ELIMINA cuentas de tutores y tribunal.
//   3) Asignación de tutores: con buscador, filtro por estado y límite por tutor.
//   4) Bitácora: historial de todo lo que ocurre en el sistema.
// =====================================================================
import { ref, reactive, computed } from 'vue'
import {
  datos,
  nombreDe,
  nombreCompleto,
  formatearFecha,
  hashClave,
  registrarBitacora,
  estadoBase,
  cargaDe,
  NOMBRE_ROL,
  ESTADOS,
  MAX_ESTUDIANTES_POR_TUTOR
} from '../utils/datos.js'
import {
  validarNombres,
  validarCelular,
  validarCorreo,
  validarClave
} from '../utils/validaciones.js'

// "usuario" es la persona de Coordinación que inició sesión (llega desde App.vue)
const props = defineProps({ usuario: { type: Object, required: true } })

// ---------- Mensajes ----------
const mensajePersonal = reactive({ tipo: '', texto: '' })
const mensajeAsignar = reactive({ tipo: '', texto: '' })

function mostrar(alerta, tipo, texto) {
  alerta.tipo = tipo
  alerta.texto = texto
}

// =====================================================
//  1) RESUMEN (contadores)
// =====================================================
// Para cada estado se cuenta cuántos expedientes lo tienen: .filter() deja los que
// coinciden y .length dice cuántos son.
const resumen = computed(() => ({
  total: datos.expedientes.length,
  sinTutor: datos.expedientes.filter((e) => !e.tutor).length,
  porEstado: ESTADOS.map((estado) => ({
    estado,
    cantidad: datos.expedientes.filter((e) => estadoBase(e) === estado).length
  }))
}))

// =====================================================
//  2) GESTIÓN DE PERSONAL (crear / editar / eliminar)
// =====================================================
const nuevo = reactive({ nombres: '', apellidos: '', celular: '', correo: '', clave: '', rol: 'tutor' })

// Correo de la cuenta que se está editando ('' = se está creando una nueva)
const editando = ref('')
const formularioPersonal = ref(null) // referencia al formulario (para llevar la pantalla hasta él)

// Personal ya creado (.filter deja solo tutores y tribunal)
const personal = computed(() => datos.usuarios.filter((u) => u.rol === 'tutor' || u.rol === 'tribunal'))

// Docentes tutores (para el selector de asignación)
const tutores = computed(() => datos.usuarios.filter((u) => u.rol === 'tutor'))

function limpiarFormulario() {
  nuevo.nombres = ''
  nuevo.apellidos = ''
  nuevo.celular = ''
  nuevo.correo = ''
  nuevo.clave = ''
  nuevo.rol = 'tutor'
}

// Valida los datos que se piden tanto al crear como al editar
function validarDatosPersonales(nombres, apellidos, celular) {
  return (
    validarNombres(nombres, 'Los nombres') ||
    validarNombres(apellidos, 'Los apellidos') ||
    validarCelular(celular)
  )
}

async function guardarPersonal() {
  const nombres = nuevo.nombres.trim().replace(/\s+/g, ' ')
  const apellidos = nuevo.apellidos.trim().replace(/\s+/g, ' ')
  const celular = nuevo.celular.trim()
  const correo = nuevo.correo.trim().toLowerCase()

  // ----- EDITAR una cuenta existente -----
  if (editando.value) {
    // En edición la contraseña es opcional: solo se valida y se cambia si se escribió algo
    const error =
      validarDatosPersonales(nombres, apellidos, celular) || (nuevo.clave ? validarClave(nuevo.clave) : '')
    if (error) return mostrar(mensajePersonal, 'error', error)

    const persona = datos.usuarios.find((u) => u.correo === editando.value)
    if (!persona) return cancelarEdicion()

    persona.nombres = nombres
    persona.apellidos = apellidos
    persona.celular = celular
    if (nuevo.clave) {
      try {
        persona.claveHash = await hashClave(persona.correo, nuevo.clave)
      } catch (error) {
        return mostrar(mensajePersonal, 'error', 'Tu navegador no permite cifrar contraseñas. Usa https o localhost.')
      }
    }

    registrarBitacora(props.usuario, `Editó la cuenta de ${nombres} ${apellidos} (${NOMBRE_ROL[persona.rol]}).`)
    mostrar(mensajePersonal, 'ok', `Cuenta actualizada: ${nombres} ${apellidos}.`)
    editando.value = ''
    limpiarFormulario()
    return
  }

  // ----- CREAR una cuenta nueva -----
  const error =
    validarDatosPersonales(nombres, apellidos, celular) || validarCorreo(correo) || validarClave(nuevo.clave)
  if (error) return mostrar(mensajePersonal, 'error', error)

  if (datos.usuarios.find((u) => u.correo === correo)) {
    return mostrar(mensajePersonal, 'error', 'Ya existe un usuario con ese correo.')
  }

  // La contraseña se guarda cifrada (hash), nunca en texto plano
  let claveHash
  try {
    claveHash = await hashClave(correo, nuevo.clave)
  } catch (error) {
    return mostrar(mensajePersonal, 'error', 'Tu navegador no permite cifrar contraseñas. Usa https o localhost.')
  }

  datos.usuarios.push({ correo, claveHash, nombres, apellidos, celular, rol: nuevo.rol })

  registrarBitacora(props.usuario, `Creó la cuenta de ${nombres} ${apellidos} (${NOMBRE_ROL[nuevo.rol]}).`)
  mostrar(mensajePersonal, 'ok', `Cuenta creada: ${nombres} ${apellidos} (${NOMBRE_ROL[nuevo.rol]}).`)
  limpiarFormulario()
}

// Carga los datos de la persona en el formulario para modificarlos
function empezarEdicion(persona) {
  editando.value = persona.correo
  nuevo.nombres = persona.nombres
  nuevo.apellidos = persona.apellidos
  nuevo.celular = persona.celular
  nuevo.correo = persona.correo
  nuevo.clave = '' // vacío = no cambiar la contraseña
  nuevo.rol = persona.rol
  mensajePersonal.texto = ''
  formularioPersonal.value.scrollIntoView({ behavior: 'smooth' })
}

function cancelarEdicion() {
  editando.value = ''
  limpiarFormulario()
  mensajePersonal.texto = ''
}

function eliminarPersonal(persona) {
  // Expedientes que tienen a esta persona como tutor (.filter)
  const asignados = datos.expedientes.filter((e) => e.tutor === persona.correo)
  const enCurso = asignados.filter((e) => estadoBase(e) !== 'Avalado')

  if (enCurso.length > 0) {
    return mostrar(
      mensajePersonal,
      'error',
      `${nombreCompleto(persona)} tiene ${enCurso.length} estudiante(s) en curso. Reasígnalos a otro tutor antes de eliminar su cuenta.`
    )
  }
  // Una cuenta que ya aparece en proyectos avalados se conserva como registro histórico
  if (asignados.length > 0) {
    return mostrar(
      mensajePersonal,
      'error',
      `${nombreCompleto(persona)} fue tutor de proyectos ya avalados: su cuenta se conserva como registro histórico.`
    )
  }
  if (datos.expedientes.some((e) => e.tribunal && e.tribunal.firmadoPor === persona.correo)) {
    return mostrar(
      mensajePersonal,
      'error',
      `${nombreCompleto(persona)} firmó avales: su cuenta se conserva como registro histórico.`
    )
  }
  if (!confirm(`¿Eliminar la cuenta de ${nombreCompleto(persona)}? Esta acción no se puede deshacer.`)) return

  // .splice(posición, 1) quita un elemento del arreglo
  datos.usuarios.splice(
    datos.usuarios.findIndex((u) => u.correo === persona.correo),
    1
  )
  if (editando.value === persona.correo) cancelarEdicion()

  registrarBitacora(props.usuario, `Eliminó la cuenta de ${nombreCompleto(persona)} (${NOMBRE_ROL[persona.rol]}).`)
  mostrar(mensajePersonal, 'ok', `Cuenta eliminada: ${nombreCompleto(persona)}.`)
}

// =====================================================
//  3) ASIGNACIÓN DE TUTORES (con buscador y filtro)
// =====================================================

// Tutor elegido en el <select> de cada fila. Empieza con el tutor que ya tenga asignado.
// Ejemplo: elegidos['milena@uleam.edu.ec'] = 'fabian@uleam.edu.ec'
const elegidos = reactive({})
datos.expedientes.forEach((exp) => {
  elegidos[exp.estudiante] = exp.tutor
})

// Buscador (texto) y filtro (estado) de la tabla
const busqueda = ref('')
const filtroEstado = ref('todos') // 'todos', 'sin-tutor' o uno de ESTADOS

// computed: se recalcula solo cuando cambia la búsqueda, el filtro o los datos.
const expedientesFiltrados = computed(() => {
  const texto = busqueda.value.trim().toLowerCase()
  return datos.expedientes.filter((exp) => {
    // ¿el texto aparece en el nombre, el correo o el tema?
    const textoExp = `${nombreDe(exp.estudiante)} ${exp.estudiante} ${exp.tema}`.toLowerCase()
    const coincideTexto = !texto || textoExp.includes(texto)

    let coincideEstado = true
    if (filtroEstado.value === 'sin-tutor') coincideEstado = !exp.tutor
    else if (filtroEstado.value !== 'todos') coincideEstado = estadoBase(exp) === filtroEstado.value

    return coincideTexto && coincideEstado
  })
})

// Al hacer clic en un contador, la tabla se filtra por ese estado
function filtrarPor(valor) {
  filtroEstado.value = valor
}

function limpiarFiltros() {
  busqueda.value = ''
  filtroEstado.value = 'todos'
}

// ¿El proyecto ya está avalado? (entonces no se puede cambiar el tutor)
function estaAvalado(exp) {
  return estadoBase(exp) === 'Avalado'
}

function asignar(exp) {
  const tutor = elegidos[exp.estudiante]

  if (estaAvalado(exp)) {
    return mostrar(mensajeAsignar, 'error', 'El proyecto ya fue avalado: no se puede reasignar el tutor.')
  }
  if (!tutor) return mostrar(mensajeAsignar, 'error', 'Selecciona un docente tutor.')
  if (exp.tutor === tutor) {
    return mostrar(mensajeAsignar, 'error', 'Ese tutor ya está asignado a este estudiante.')
  }
  // Límite de estudiantes en curso por tutor
  if (cargaDe(tutor) >= MAX_ESTUDIANTES_POR_TUTOR) {
    return mostrar(
      mensajeAsignar,
      'error',
      `${nombreDe(tutor)} ya tiene ${MAX_ESTUDIANTES_POR_TUTOR} estudiantes en curso (el máximo permitido).`
    )
  }

  const anterior = exp.tutor
  exp.tutor = tutor

  registrarBitacora(
    props.usuario,
    anterior
      ? `Cambió el tutor de ${nombreDe(exp.estudiante)}: de ${nombreDe(anterior)} a ${nombreDe(tutor)}.`
      : `Asignó a ${nombreDe(tutor)} como tutor de ${nombreDe(exp.estudiante)}.`
  )
  mostrar(mensajeAsignar, 'ok', `${nombreDe(tutor)} fue asignado a ${nombreDe(exp.estudiante)}.`)
}

// =====================================================
//  4) BITÁCORA
// =====================================================
const verTodaBitacora = ref(false)

// Por defecto solo las 10 más recientes (la lista ya está ordenada: lo nuevo primero)
const bitacoraVisible = computed(() => (verTodaBitacora.value ? datos.bitacora : datos.bitacora.slice(0, 10)))
</script>

<template>
  <!-- ============ 1) RESUMEN ============ -->
  <div class="tarjeta">
    <h2>Resumen General</h2>
    <p class="subtitulo">Haz clic en un contador para filtrar la tabla de asignación.</p>

    <div class="resumen">
      <button class="contador" :class="{ 'contador-activo': filtroEstado === 'todos' }" @click="filtrarPor('todos')">
        <strong>{{ resumen.total }}</strong>
        Estudiantes
      </button>
      <button class="contador" :class="{ 'contador-activo': filtroEstado === 'sin-tutor' }" @click="filtrarPor('sin-tutor')">
        <strong>{{ resumen.sinTutor }}</strong>
        Sin tutor asignado
      </button>
      <button
        v-for="e in resumen.porEstado"
        :key="e.estado"
        class="contador"
        :class="{ 'contador-activo': filtroEstado === e.estado }"
        @click="filtrarPor(e.estado)"
      >
        <strong>{{ e.cantidad }}</strong>
        {{ e.estado }}
      </button>
    </div>
  </div>

  <!-- ============ 2) GESTIÓN DE PERSONAL ============ -->
  <div ref="formularioPersonal" class="tarjeta">
    <h2>Coordinación de Carrera - Gestión de Personal</h2>
    <p class="subtitulo">Crea, edita o elimina las cuentas de los Docentes Tutores y del Tribunal Evaluador. Ellos iniciarán sesión con el correo y la contraseña inicial.</p>

    <p v-if="mensajePersonal.texto" class="alerta" :class="mensajePersonal.tipo === 'error' ? 'alerta-error' : 'alerta-ok'">
      {{ mensajePersonal.texto }}
    </p>
    <p v-if="editando" class="alerta alerta-info">
      Editando la cuenta de {{ editando }}. El correo y el rol no se pueden cambiar.
    </p>

    <form @submit.prevent="guardarPersonal">
      <div class="cuadricula">
        <div class="caja">
          <div class="campo">
            <label>Nombres:</label>
            <input v-model="nuevo.nombres" placeholder="Ej: Lucía María" />
          </div>
          <div class="campo">
            <label>Apellidos:</label>
            <input v-model="nuevo.apellidos" placeholder="Ej: Mendoza Cevallos" />
          </div>
          <div class="campo">
            <label>Celular:</label>
            <input v-model="nuevo.celular" placeholder="Ej: 0987654321" maxlength="10" />
          </div>
        </div>
        <div class="caja">
          <div class="campo">
            <label>Correo institucional:</label>
            <input v-model="nuevo.correo" :disabled="!!editando" placeholder="usuario@uleam.edu.ec" />
          </div>
          <div class="campo">
            <label>{{ editando ? 'Nueva contraseña (opcional):' : 'Contraseña inicial:' }}</label>
            <input
              v-model="nuevo.clave"
              type="text"
              :placeholder="editando ? 'Déjala vacía para no cambiarla' : 'Mínimo 3 caracteres'"
            />
          </div>
          <div class="campo">
            <label>Rol:</label>
            <select v-model="nuevo.rol" :disabled="!!editando">
              <option value="tutor">Docente Tutor</option>
              <option value="tribunal">Tribunal Evaluador</option>
            </select>
          </div>
        </div>
      </div>
      <div class="acciones">
        <button type="submit" class="boton">{{ editando ? 'Guardar cambios' : 'Crear cuenta' }}</button>
        <button v-if="editando" type="button" class="boton" @click="cancelarEdicion">Cancelar</button>
      </div>
    </form>

    <h3>Personal registrado</h3>
    <table class="tabla">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Correo</th>
          <th>Celular</th>
          <th>Rol</th>
          <th>Carga</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="personal.length === 0">
          <td colspan="6" class="gris">Aún no hay personal registrado.</td>
        </tr>
        <tr v-for="p in personal" :key="p.correo">
          <td>{{ nombreCompleto(p) }}</td>
          <td>{{ p.correo }}</td>
          <td>{{ p.celular }}</td>
          <td class="estado">{{ NOMBRE_ROL[p.rol] }}</td>
          <td>{{ p.rol === 'tutor' ? cargaDe(p.correo) + '/' + MAX_ESTUDIANTES_POR_TUTOR : '--' }}</td>
          <td>
            <div class="acciones">
              <button class="boton boton-chico" @click="empezarEdicion(p)">Editar</button>
              <button class="boton boton-chico" @click="eliminarPersonal(p)">Eliminar</button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- ============ 3) ASIGNACIÓN DE TUTORES ============ -->
  <div class="tarjeta">
    <h2>Asignación de Tutores</h2>
    <p class="subtitulo">
      Solo Coordinación asigna o cambia el tutor de cada estudiante. Cada tutor puede tener
      máximo {{ MAX_ESTUDIANTES_POR_TUTOR }} estudiantes en curso.
    </p>

    <p v-if="mensajeAsignar.texto" class="alerta" :class="mensajeAsignar.tipo === 'error' ? 'alerta-error' : 'alerta-ok'">
      {{ mensajeAsignar.texto }}
    </p>
    <p v-if="tutores.length === 0" class="alerta alerta-info">
      No hay docentes tutores registrados. Crea uno en el formulario de arriba.
    </p>

    <!-- Buscador y filtro -->
    <div class="filtros">
      <div class="campo">
        <label>Buscar:</label>
        <input v-model="busqueda" placeholder="Nombre, correo o tema del estudiante" />
      </div>
      <div class="campo">
        <label>Filtrar por estado:</label>
        <select v-model="filtroEstado">
          <option value="todos">Todos</option>
          <option value="sin-tutor">Sin tutor asignado</option>
          <option v-for="estado in ESTADOS" :key="estado" :value="estado">{{ estado }}</option>
        </select>
      </div>
    </div>
    <p class="gris">
      Mostrando {{ expedientesFiltrados.length }} de {{ datos.expedientes.length }} estudiantes.
      <button v-if="busqueda || filtroEstado !== 'todos'" class="enlace" @click="limpiarFiltros">Quitar filtros</button>
    </p>

    <table class="tabla">
      <thead>
        <tr>
          <th>Estudiante</th>
          <th>Tema</th>
          <th>Estado</th>
          <th>Tutor</th>
          <th>Acción</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="datos.expedientes.length === 0">
          <td colspan="5" class="gris">Aún no hay estudiantes registrados.</td>
        </tr>
        <tr v-else-if="expedientesFiltrados.length === 0">
          <td colspan="5" class="gris">Ningún estudiante coincide con la búsqueda o el filtro.</td>
        </tr>
        <!-- v-for dibuja una fila por cada expediente que pasó el filtro -->
        <tr v-for="exp in expedientesFiltrados" :key="exp.estudiante">
          <td>{{ nombreDe(exp.estudiante) }}<br /><span class="gris">{{ exp.estudiante }}</span></td>
          <td>{{ exp.tema || '--' }}</td>
          <td class="estado">{{ exp.estado }}</td>
          <td>
            <select v-model="elegidos[exp.estudiante]" :disabled="estaAvalado(exp)">
              <option value="">-- Seleccionar --</option>
              <!-- Un tutor con el cupo lleno aparece deshabilitado (salvo que ya sea el de este estudiante) -->
              <option
                v-for="t in tutores"
                :key="t.correo"
                :value="t.correo"
                :disabled="cargaDe(t.correo) >= MAX_ESTUDIANTES_POR_TUTOR && t.correo !== exp.tutor"
              >
                {{ nombreCompleto(t) }} ({{ cargaDe(t.correo) }}/{{ MAX_ESTUDIANTES_POR_TUTOR }})
              </option>
            </select>
          </td>
          <td>
            <button class="boton boton-chico" :disabled="estaAvalado(exp)" @click="asignar(exp)">Asignar</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- ============ 4) BITÁCORA ============ -->
  <div class="tarjeta">
    <h2>Bitácora de Actividad</h2>
    <p class="subtitulo">Historial de lo que ocurre en el sistema, con lo más reciente arriba.</p>

    <p v-if="datos.bitacora.length === 0" class="gris">Todavía no hay actividad registrada.</p>
    <table v-else class="tabla">
      <thead>
        <tr>
          <th>Fecha y hora</th>
          <th>Quién</th>
          <th>Acción</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(b, i) in bitacoraVisible" :key="b.fecha + i">
          <td>{{ formatearFecha(b.fecha) }}</td>
          <td>{{ b.quien }}</td>
          <td>{{ b.accion }}</td>
        </tr>
      </tbody>
    </table>
    <p v-if="datos.bitacora.length > 10" style="margin-top: 12px">
      <button class="enlace" @click="verTodaBitacora = !verTodaBitacora">
        {{ verTodaBitacora ? 'Ver solo las 10 más recientes' : `Ver todo el historial (${datos.bitacora.length})` }}
      </button>
    </p>
  </div>
</template>
