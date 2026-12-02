<script setup>
// =====================================================================
//  LoginRegister.vue: iniciar sesión y registro PÚBLICO de estudiantes.
//  - El registro crea SOLO cuentas de estudiante (no hay selector de rol).
//  - Las cuentas de tutores y tribunal las crea Coordinación.
//  Las contraseñas NO se guardan: solo su hash SHA-256 (ver hashClave en datos.js).
//  Al iniciar sesión se guarda el correo en "sesion" y App.vue
//  muestra automáticamente la pantalla del rol de esa persona.
// =====================================================================
import { ref, reactive } from 'vue'
import {
  datos,
  sesion,
  nuevoExpediente,
  hashClave,
  protegerClaves,
  registrarBitacora
} from '../utils/datos.js'
import {
  validarNombres,
  validarCelular,
  validarCorreo,
  validarClave
} from '../utils/validaciones.js'

const modo = ref('login') // 'login' o 'registro'
const mensaje = reactive({ tipo: '', texto: '' }) // alerta que se muestra arriba del formulario

// v-model conecta cada campo del formulario con esta variable
const formulario = reactive({ nombres: '', apellidos: '', celular: '', correo: '', clave: '' })

function mostrar(tipo, texto) {
  mensaje.tipo = tipo
  mensaje.texto = texto
}

function cambiarModo(nuevoModo) {
  modo.value = nuevoModo
  mensaje.texto = ''
}

// ---------- Iniciar sesión ----------
async function iniciarSesion() {
  const correo = formulario.correo.trim().toLowerCase() // String: trim + toLowerCase

  const error = validarCorreo(correo) || validarClave(formulario.clave)
  if (error) return mostrar('error', error)

  // Se calcula el hash de lo escrito y se compara con el hash guardado (nunca con la clave real)
  let usuario
  try {
    await protegerClaves() // por si quedara alguna clave sin cifrar (datos de versiones anteriores)
    const hash = await hashClave(correo, formulario.clave)
    usuario = datos.usuarios.find((u) => u.correo === correo && u.claveHash === hash) // .find()
  } catch (error) {
    return mostrar('error', 'Tu navegador no permite cifrar contraseñas. Abre la app con https o desde localhost.')
  }
  if (!usuario) return mostrar('error', 'Correo o contraseña incorrectos.')

  formulario.clave = ''
  sesion.correo = usuario.correo // App.vue detecta el cambio y muestra la vista del rol
}

// ---------- Registrar estudiante ----------
async function registrar() {
  const nombres = formulario.nombres.trim().replace(/\s+/g, ' ') // quita espacios repetidos
  const apellidos = formulario.apellidos.trim().replace(/\s+/g, ' ')
  const celular = formulario.celular.trim()
  const correo = formulario.correo.trim().toLowerCase()

  // Cada validación devuelve '' si está bien; || se queda con el primer error
  const error =
    validarNombres(nombres, 'Los nombres') ||
    validarNombres(apellidos, 'Los apellidos') ||
    validarCelular(celular) ||
    validarCorreo(correo) ||
    validarClave(formulario.clave)
  if (error) return mostrar('error', error)

  if (datos.usuarios.find((u) => u.correo === correo)) {
    return mostrar('error', 'Ya existe un usuario con ese correo.')
  }

  // La contraseña se guarda cifrada (hash). El rol SIEMPRE es 'estudiante' en el registro público
  let claveHash
  try {
    claveHash = await hashClave(correo, formulario.clave)
  } catch (error) {
    return mostrar('error', 'Tu navegador no permite cifrar contraseñas. Abre la app con https o desde localhost.')
  }
  const nuevoUsuario = { correo, claveHash, nombres, apellidos, celular, rol: 'estudiante' }
  datos.usuarios.push(nuevoUsuario)
  registrarBitacora(nuevoUsuario, 'Se registró en el sistema.')

  // Se crea su expediente vacío (su carpeta del proyecto)
  datos.expedientes.push(nuevoExpediente(correo))

  formulario.clave = ''
  formulario.nombres = ''
  formulario.apellidos = ''
  formulario.celular = ''
  modo.value = 'login'
  mostrar('ok', 'Registro exitoso. Ya puedes iniciar sesión con tu correo.')
}
</script>

<template>
  <div class="tarjeta tarjeta-login">
    <h2 style="text-align: center">{{ modo === 'login' ? 'Iniciar Sesión' : 'Registro de Estudiante' }}</h2>
    <p class="subtitulo" style="text-align: center">
      {{ modo === 'login' ? 'Ingresa con tu correo institucional' : 'Completa tus datos para crear tu cuenta' }}
    </p>

    <!-- Alerta de error o de éxito -->
    <p v-if="mensaje.texto" class="alerta" :class="mensaje.tipo === 'error' ? 'alerta-error' : 'alerta-ok'">
      {{ mensaje.texto }}
    </p>

    <!-- @submit.prevent evita que la página se recargue y permite usar la tecla Enter -->
    <form @submit.prevent="modo === 'login' ? iniciarSesion() : registrar()">
      <div v-if="modo === 'registro'" class="fila-doble">
        <div class="campo">
          <label>Nombres:</label>
          <input v-model="formulario.nombres" placeholder="Ej: Ana María" />
        </div>
        <div class="campo">
          <label>Apellidos:</label>
          <input v-model="formulario.apellidos" placeholder="Ej: Vera Loor" />
        </div>
      </div>

      <div v-if="modo === 'registro'" class="campo">
        <label>Celular:</label>
        <input v-model="formulario.celular" placeholder="Ej: 0987654321" maxlength="10" />
      </div>

      <div class="campo">
        <label>Correo institucional:</label>
        <input v-model="formulario.correo" placeholder="usuario@uleam.edu.ec" />
      </div>

      <div class="campo">
        <label>Contraseña:</label>
        <input v-model="formulario.clave" type="password" placeholder="••••••••" />
      </div>

      <button type="submit" class="boton boton-ancho">
        {{ modo === 'login' ? 'Ingresar' : 'Registrarme' }}
      </button>
    </form>

    <p style="text-align: center; margin-top: 16px">
      <button v-if="modo === 'login'" class="enlace" @click="cambiarModo('registro')">¿Eres estudiante y no tienes cuenta? Regístrate</button>
      <button v-else class="enlace" @click="cambiarModo('login')">Ya tengo cuenta, iniciar sesión</button>
    </p>
  </div>
</template>
