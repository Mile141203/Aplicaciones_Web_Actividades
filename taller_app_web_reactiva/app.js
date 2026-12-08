// Lista fija de productos disponibles
const CATALOGO = [
  { id: 1, nombre: "Teclado Mecánico", precio: 45 },
  { id: 2, nombre: "Mouse Inalámbrico", precio: 25 },
  { id: 3, nombre: "Base Refrigerante", precio: 30 },
  { id: 4, nombre: "Audífonos USB-C", precio: 35 }
];

const IVA = 0.15;

// ============================================================================
// 1. FUENTE ÚNICA DE VERDAD (Estado de la aplicación)
// Aquí guardamos los datos principales en un solo lugar.
// Así, el encabezado, el carrito y el resumen siempre leen la misma información.
// ============================================================================
const estado = {
  filtro: "",          // Lo que el usuario escribe en el buscador
  carrito: [],         // Productos agregados: { id, nombre, precio, cantidad }
  enviando: false,     // Verdadero mientras se simula el envío del pedido
  mensaje: ""          // Texto de estado para el usuario
};

// ============================================================================
// 2. SUSCRIPCIÓN Y NOTIFICACIÓN (Idea básica de Observer / Pub-Sub)
// Guardamos las funciones que dibujan la pantalla.
// Cada vez que cambiamos el estado, llamamos a `actualizarPantalla()` para
// avisarles que deben refrescar la vista con los nuevos datos.
// ============================================================================
const vistasSuscritas = [];

function suscribirVista(funcionVista) {
  // Agrega la función recibida al arreglo de vistas suscritas.
  // Las funciones agregadas aquí serán ejecutadas por actualizarPantalla().
  vistasSuscritas.push(funcionVista);
}

function actualizarPantalla() {
  // Recorre todas las funciones guardadas en vistasSuscritas.
  for (let i = 0; i < vistasSuscritas.length; i++) {

    // Ejecuta la función correspondiente a la posición actual.
    // Posición 0: mostrarCatalogo()
    // Posición 1: mostrarCarrito()
    // Posición 2: mostrarEstadoEnVivo()
    vistasSuscritas[i]();
  }
}

// ============================================================================
// 3. DATOS DERIVADOS (Valores calculados)
// En lugar de guardar el subtotal, el IVA o el total como variables separadas
// que puedan desactualizarse, los calculamos a partir de `estado.carrito`.
// ============================================================================
function obtenerProductosFiltrados() {
  // Obtiene el texto del buscador, elimina espacios externos
  // y convierte el texto a minúsculas.
  const texto = estado.filtro.trim().toLowerCase();

  // Si el buscador está vacío, devuelve todos los productos del catálogo.
  // return termina la función y devuelve el resultado.
  if (texto === "") {
    return CATALOGO;
  }

  // Arreglo donde se guardarán únicamente los productos coincidentes.
  const filtrados = [];

  // Recorre todos los productos del catálogo.
  for (let i = 0; i < CATALOGO.length; i++) {
    const producto = CATALOGO[i];

    // Comprueba si el nombre del producto contiene el texto buscado.
    // Si coincide, agrega el producto al arreglo filtrados.
    if (producto.nombre.toLowerCase().includes(texto)) {
      filtrados.push(producto);
    }
  }

  // Devuelve el arreglo con los productos encontrados.
  // Este resultado será utilizado por mostrarCatalogo().
  return filtrados;
}

function calcularTotales() {
  // Variables que acumularán los valores calculados.
  let cantidadTotal = 0;
  let subtotal = 0;

  // Recorre todos los productos que están actualmente en el carrito.
  for (let i = 0; i < estado.carrito.length; i++) {
    const item = estado.carrito[i];

    // Suma las unidades de todos los productos del carrito.
    cantidadTotal += item.cantidad;

    // Calcula el importe de cada producto (precio x cantidad)
    // y lo suma al subtotal.
    subtotal += item.precio * item.cantidad;
  }

  // Calcula el IVA utilizando el porcentaje establecido al inicio.
  const impuesto = subtotal * IVA;

  // Suma el subtotal y el impuesto para obtener el total.
  const total = subtotal + impuesto;

  // Devuelve un objeto con todos los valores calculados.
  // Estos valores serán utilizados principalmente por mostrarCarrito()
  // y confirmarPedido().
  return {
    cantidadTotal: cantidadTotal,
    subtotal: subtotal,
    impuesto: impuesto,
    total: total
  };
}

// ============================================================================
// 4. ACCIONES (Evento -> Cambio de estado -> Notificación)
// Estas funciones solo cambian `estado` y llaman a `actualizarPantalla()`.
// ============================================================================
function agregarProducto(producto) {
  // Variable que indica si el producto ya existe en el carrito.
  let encontrado = false;

  // Recorre los productos que ya están en el carrito.
  for (let i = 0; i < estado.carrito.length; i++) {

    // Compara el ID del producto del carrito con el producto recibido.
    if (estado.carrito[i].id === producto.id) {

      // Si ya existe, aumenta su cantidad en una unidad.
      estado.carrito[i].cantidad += 1;

      // Indica que el producto fue encontrado.
      encontrado = true;

      // Termina el bucle porque ya encontró el producto.
      break;
    }
  }

  // Si el producto no estaba en el carrito, lo agrega como un nuevo objeto.
  if (!encontrado) {
    estado.carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      cantidad: 1
    });
  }

  // Limpia el mensaje anterior del usuario.
  estado.mensaje = "";

  // Actualiza la interfaz.
  // Llama a mostrarCatalogo(), mostrarCarrito() y mostrarEstadoEnVivo().
  actualizarPantalla();
}

function cambiarCantidad(idProducto, cambio) {
  // Recorre los productos que están actualmente en el carrito.
  for (let i = 0; i < estado.carrito.length; i++) {

    // Busca el producto cuyo ID coincide con idProducto.
    if (estado.carrito[i].id === idProducto) {

      // Aumenta o disminuye la cantidad según el valor de cambio.
      // cambio = 1: aumenta una unidad.
      // cambio = -1: disminuye una unidad.
      estado.carrito[i].cantidad += cambio;

      // Si la cantidad llega a cero o es negativa,
      // elimina el producto del arreglo carrito.
      if (estado.carrito[i].cantidad <= 0) {
        estado.carrito.splice(i, 1);
      }

      // Termina el bucle después de modificar el producto encontrado.
      break;
    }
  }

  // Actualiza el catálogo, el carrito y el estado mostrado en pantalla.
  actualizarPantalla();
}

function vaciarCarrito() {
  // Reemplaza el arreglo del carrito por uno vacío.
  // Elimina todos los productos que estaban agregados.
  estado.carrito = [];

  // Establece el mensaje que se mostrará al usuario.
  estado.mensaje = "Carrito vacío.";

  // Actualiza la interfaz.
  // Llama a mostrarCatalogo(), mostrarCarrito() y mostrarEstadoEnVivo().
  actualizarPantalla();
}

function confirmarPedido() {
  // Comprueba dos condiciones:
  // 1. Que el carrito no esté vacío.
  // 2. Que no se esté enviando otro pedido.
  //
  // Si alguna condición es verdadera, termina la función con return.
  if (estado.carrito.length === 0 || estado.enviando) {
    return;
  }

  // 1. Cambiamos el estado a "enviando" y actualizamos la pantalla.

  // Indica que el pedido se está enviando.
  estado.enviando = true;

  // Establece el mensaje que verá el usuario.
  estado.mensaje = "Enviando pedido...";

  // Actualiza la interfaz.
  // En mostrarCarrito():
  // - Deshabilita el botón si el pedido se está enviando.
  // - Cambia el texto del botón a "Enviando...".
  // - Muestra el mensaje "Enviando pedido...".
  actualizarPantalla();

  // 2. Simulamos una espera (como si habláramos con un servidor).

  // Llama a calcularTotales() y guarda los resultados.
  // Se utiliza para conservar el total del pedido que se está confirmando.
  const totales = calcularTotales();

  // Ejecuta una función después de 800 milisegundos (0.8 segundos).
  setTimeout(function () {

    // Vacía el carrito después de la espera.
    estado.carrito = [];

    // Indica que el envío terminó.
    estado.enviando = false;

    // Muestra el mensaje de confirmación con el total del pedido.
    // toFixed(2) muestra el total con dos decimales.
    estado.mensaje = "Pedido confirmado ($" + totales.total.toFixed(2) + ").";

    // Actualiza la interfaz.
    // En mostrarCarrito():
    // - El carrito aparecerá vacío.
    // - Los totales volverán a cero.
    // - El botón volverá a estar habilitado.
    // - Se mostrará el mensaje de confirmación.
    actualizarPantalla();

  }, 800);
}

// ============================================================================
// 5. FUNCIONES QUE DIBUJAN LA INTERFAZ (UI = f(estado))
// Leen `estado` y muestran lo que corresponde en pantalla.
// ============================================================================
function mostrarCatalogo() {
  // Busca en el HTML el elemento con ID "catalogo-lista".
  // Aquí se mostrarán los productos disponibles.
  const contenedor = document.getElementById("catalogo-lista");

  // Llama a obtenerProductosFiltrados().
  // Devuelve todos los productos o solamente los que coinciden con el buscador.
  const productos = obtenerProductosFiltrados();

  // Comprueba si el arreglo de productos está vacío.
  if (productos.length === 0) {

    // Muestra un mensaje dentro del contenedor del catálogo.
    contenedor.innerHTML = "<p>No se encontraron productos.</p>";

    // Termina la función porque no hay productos que mostrar.
    return;
  }

  // Variable donde se construirá el HTML de los productos.
  let html = "";

  // Recorre los productos que se obtuvieron del filtro.
  for (let i = 0; i < productos.length; i++) {
    const prod = productos[i];

    // Agrega el HTML de cada producto a la variable html.
    // Muestra el nombre, el precio y un botón "Agregar".
    // data-id guarda el ID del producto en el botón.
    html += `
      <div class="row">
        <span>${prod.nombre} ($${prod.precio.toFixed(2)})</span>
        <button type="button" data-id="${prod.id}">Agregar</button>
      </div>
    `;
  }

  // Inserta el HTML construido dentro del contenedor del catálogo.
  // Aquí los productos pasan a mostrarse visualmente en la página.
  contenedor.innerHTML = html;

  // Busca todos los botones "Agregar" que están dentro del catálogo.
  const botones = contenedor.querySelectorAll("button");

  // Recorre todos los botones encontrados.
  for (let i = 0; i < botones.length; i++) {

    // Asigna un evento click a cada botón.
    // Cuando el usuario haga clic, se ejecutará esta función.
    botones[i].addEventListener("click", function () {

      // Obtiene el ID del producto guardado en el atributo data-id.
      // Number() convierte el ID de texto a número.
      const id = Number(botones[i].getAttribute("data-id"));

      // Busca en CATALOGO el producto cuyo ID coincida con el botón.
      // find() devuelve el objeto del producto encontrado.
      const productoElegido = CATALOGO.find(function (p) {
        return p.id === id;
      });

      // Llama a agregarProducto() y le entrega el producto encontrado.
      // Esta función modifica el carrito y después actualiza la pantalla.
      agregarProducto(productoElegido);
    });
  }
}

function mostrarCarrito() {
  // Busca en el HTML el elemento con ID "carrito-lista".
  // Aquí se mostrarán los productos agregados al carrito.
  const lista = document.getElementById("carrito-lista");

  // Llama a calcularTotales().
  // Devuelve cantidadTotal, subtotal, impuesto y total.
  const totales = calcularTotales();

  // Actualizamos contador superior, etiqueta y montos calculados.

  // Muestra la cantidad total de unidades en el encabezado.
  // HTML: elemento con ID "header-count".
  document.getElementById("header-count").textContent = totales.cantidadTotal;

  // Muestra la cantidad total acompañada de "ítem" o "ítems".
  // HTML: elemento con ID "resumen-badge".
  document.getElementById("resumen-badge").textContent =
    totales.cantidadTotal + (totales.cantidadTotal === 1 ? " ítem" : " ítems");

  // Muestra el subtotal con dos decimales.
  // HTML: elemento con ID "subtotal".
  document.getElementById("subtotal").textContent = totales.subtotal.toFixed(2);

  // Muestra el IVA con dos decimales.
  // HTML: elemento con ID "impuesto".
  document.getElementById("impuesto").textContent = totales.impuesto.toFixed(2);

  // Muestra el total con dos decimales.
  // HTML: elemento con ID "total".
  document.getElementById("total").textContent = totales.total.toFixed(2);

  // Actualizamos botón de confirmar y mensaje de estado.

  // Busca el botón de confirmar pedido en el HTML.
  // HTML: elemento con ID "btn-confirmar".
  const btnConfirmar = document.getElementById("btn-confirmar");

  // Deshabilita el botón si el carrito está vacío
  // o si se está enviando el pedido.
  btnConfirmar.disabled = estado.carrito.length === 0 || estado.enviando;

  // Cambia el texto del botón según el estado del pedido.
  // Si estado.enviando es true: "Enviando..."
  // Si estado.enviando es false: "Confirmar pedido".
  btnConfirmar.textContent = estado.enviando ? "Enviando..." : "Confirmar pedido";

  // Muestra el mensaje actual del estado.
  // HTML: elemento con ID "estado-pedido".
  document.getElementById("estado-pedido").textContent = estado.mensaje;

  // Comprueba si el carrito está vacío.
  if (estado.carrito.length === 0) {

    // Muestra el mensaje "Carrito vacío" dentro de la lista.
    lista.innerHTML = "<p>Carrito vacío.</p>";

    // Termina la función porque no hay productos que dibujar.
    return;
  }

  // Variable donde se construirá el HTML de los productos del carrito.
  let html = "";

  // Recorre todos los productos que están en el carrito.
  for (let i = 0; i < estado.carrito.length; i++) {
    const item = estado.carrito[i];

    // Calcula el importe del producto:
    // precio x cantidad.
    const importeItem = item.precio * item.cantidad;

    // Construye el HTML de cada producto.
    // Muestra nombre, cantidad e importe.
    // También crea los botones "-" y "+".
    // data-op indica la operación.
    // data-id indica el ID del producto.
    html += `
      <div class="row">
        <span>${item.nombre} x${item.cantidad} ($${importeItem.toFixed(2)})</span>
        <span>
          <button type="button" data-op="restar" data-id="${item.id}">-</button>
          <button type="button" data-op="sumar" data-id="${item.id}">+</button>
        </span>
      </div>
    `;
  }

  // Inserta el HTML construido dentro de la lista del carrito.
  lista.innerHTML = html;

  // Conectamos los botones "+" y "-" de cada producto.

  // Busca todos los botones dentro del carrito.
  const botonesCantidad = lista.querySelectorAll("button");

  // Recorre todos los botones encontrados.
  for (let i = 0; i < botonesCantidad.length; i++) {

    // Asigna un evento click a cada botón.
    // Cuando el usuario haga clic, ejecutará esta función.
    botonesCantidad[i].addEventListener("click", function () {

      // Obtiene el ID del producto al que pertenece el botón.
      // Number() convierte el ID de texto a número.
      const id = Number(botonesCantidad[i].getAttribute("data-id"));

      // Obtiene la operación del botón:
      // "sumar" o "restar".
      const operacion = botonesCantidad[i].getAttribute("data-op");

      // Si la operación es "sumar", cambio vale 1.
      // En caso contrario, cambio vale -1.
      const cambio = operacion === "sumar" ? 1 : -1;

      // Llama a cambiarCantidad().
      // Le entrega el ID del producto y el cambio.
      // Esta función modifica la cantidad y actualiza la pantalla.
      cambiarCantidad(id, cambio);
    });
  }
}

function mostrarEstadoEnVivo() {
  // Busca en el HTML el elemento con ID "estado-debug".
  // Convierte el objeto estado a texto JSON.
  // null indica que no se aplicará una transformación adicional.
  // 2 indica que se utilizarán dos espacios de indentación.
  // Muestra todos los datos actuales del programa en pantalla.
  document.getElementById("estado-debug").textContent = JSON.stringify(estado, null, 2);
}

// ============================================================================
// 6. REGISTRO DE VISTAS, EVENTOS PRINCIPALES Y ARRANQUE
// ============================================================================

// Registra mostrarCatalogo().
// Se ejecutará cada vez que se llame a actualizarPantalla().
suscribirVista(mostrarCatalogo);

// Registra mostrarCarrito().
// Se ejecutará cada vez que se llame a actualizarPantalla().
suscribirVista(mostrarCarrito);

// Registra mostrarEstadoEnVivo().
// Se ejecutará cada vez que se llame a actualizarPantalla().
suscribirVista(mostrarEstadoEnVivo);

// Busca el campo de búsqueda en el HTML.
// Escucha el evento "input", que ocurre cuando el usuario escribe o modifica el texto.
document.getElementById("filtro-input").addEventListener("input", function (evento) {

  // Guarda el texto que escribió el usuario en estado.filtro.
  // evento.target hace referencia al campo donde se escribió.
  // evento.target.value contiene el texto ingresado.
  estado.filtro = evento.target.value;

  // Actualiza la pantalla.
  // Esto ejecutará mostrarCatalogo(), que volverá a filtrar los productos.
  // También ejecutará mostrarCarrito() y mostrarEstadoEnVivo().
  actualizarPantalla();
});

// Busca el botón de confirmar en el HTML.
// Escucha el evento click y ejecuta confirmarPedido().
document.getElementById("btn-confirmar").addEventListener("click", confirmarPedido);

// Busca el botón de limpiar en el HTML.
// Escucha el evento click y ejecuta vaciarCarrito().
document.getElementById("btn-limpiar").addEventListener("click", vaciarCarrito);

// Dibujamos la pantalla por primera vez al cargar la página.

// Ejecuta las tres funciones que fueron registradas anteriormente:
// 1. mostrarCatalogo()       -> muestra los productos disponibles.
// 2. mostrarCarrito()       -> muestra el carrito y sus totales.
// 3. mostrarEstadoEnVivo()  -> muestra el objeto estado en formato JSON.
actualizarPantalla();