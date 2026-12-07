// 1. ENDPOINT DE LA API (coordenadas de Manta)
const URL_API = 'https://api.open-meteo.com/v1/forecast?latitude=-0.9677&longitude=-80.7089&current=temperature_2m,wind_speed_10m&timezone=auto';

// 2. ELEMENTOS DEL DOM
const botonConsultar = document.getElementById('boton-consultar');
const mensaje = document.getElementById('mensaje');
const resultado = document.getElementById('resultado');
const temperatura = document.getElementById('temperatura');
const viento = document.getElementById('viento');
const hora = document.getElementById('hora');

// 3. FUNCIÓN QUE CONSUME LA API
async function consultarClima() {
  mensaje.className = '';
  mensaje.textContent = 'Cargando...';
  resultado.classList.add('oculto');

  try {
    // REQUEST: enviamos la petición (método GET por defecto)
    const respuesta = await fetch(URL_API);
    if (!respuesta.ok) {
      throw new Error('Código de estado: ' + respuesta.status);
    }

    // RESPONSE: convertimos la respuesta a JSON
    const datos = await respuesta.json();
    console.log(datos);

    // Mostramos los datos en la pantalla
    temperatura.textContent = datos.current.temperature_2m + ' ' + datos.current_units.temperature_2m;
    viento.textContent = datos.current.wind_speed_10m + ' ' + datos.current_units.wind_speed_10m;
    hora.textContent = datos.current.time.replace('T', ' ');

    mensaje.textContent = '';
    resultado.classList.remove('oculto');
  } catch (error) {
    mensaje.className = 'error';
    mensaje.textContent = 'No se pudo obtener el clima. ' + error.message;
  }
}

// 4. EVENTO DEL BOTÓN
botonConsultar.addEventListener('click', consultarClima);