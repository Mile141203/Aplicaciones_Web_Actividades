# DocuGrado - Sistema de Registro y Control de Titulación

Aplicación web hecha con **Vue 3** (Composition API, `<script setup>`) y **Vite**.
Funciona 100 % en el navegador: los datos se guardan en `localStorage`, no hay backend.

---

## 1. Roles del sistema

| Rol | Cómo obtiene su cuenta | Qué hace |
|---|---|---|
| **Estudiante** | Se registra solo (botón "Regístrate"). El registro crea **únicamente** estudiantes. | Envía tema, objetivo y PDF. Ve su tutor, su estado, las observaciones, el historial de versiones y su calificación final con el comentario del tribunal. Cuando está avalado puede ver, imprimir y descargar su **acta de aval**. |
| **Coordinación** | Cuenta raíz precargada. | Ve un **resumen con contadores** por estado. **Crea, edita y elimina** cuentas de **tutores** y **tribunal**. **Asigna** (o cambia) el tutor de cada estudiante, con **buscador y filtro por estado** y un **límite de 5 estudiantes en curso por tutor**. Revisa la **bitácora** de actividad. |
| **Docente Tutor** | La crea Coordinación. | Ve solo a sus estudiantes. Dictamina: `Tema Aprobado`, `Rechazado` (observación obligatoria, mín. 5 letras) o `Tutoría Culminada`. |
| **Tribunal Evaluador** | La crea Coordinación. | Solo **califica** los proyectos en `Tutoría Culminada`: checklist de 3 requisitos + 4 criterios sobre 10 + comentario final obligatorio. Puede ver, imprimir y descargar el **acta de aval** de los proyectos avalados. |

**Usuarios de prueba** (clave `123`):

| Rol | Correo |
|---|---|
| Coordinación | `coord@uleam.edu.ec` |
| Estudiante | `milena@uleam.edu.ec` |
| Tutor | `fabian@uleam.edu.ec` |
| Tribunal | `tribunal@uleam.edu.ec` |

## 1.1 Funciones de gestión y seguridad

| Función | Cómo funciona | Dónde está |
|---|---|---|
| **Contraseñas cifradas** | Nunca se guarda la contraseña: se guarda su hash SHA-256 (`crypto.subtle`, incluido en el navegador). Se mezcla con el correo (sal) para que dos personas con la misma clave tengan hashes distintos. Al iniciar sesión se compara hash con hash. Los datos antiguos con clave en texto plano se convierten solos. | `datos.js` (`hashClave`, `protegerClaves`), `LoginRegister.vue` |
| **Resumen en Coordinación** | Contadores por estado con `.filter()` y `.length`. Al hacer clic en uno, se filtra la tabla. | `CoordinadorView.vue` |
| **Buscador y filtro** | Busca por nombre, correo o tema (`toLowerCase` + `includes`) y filtra por estado o "sin tutor". | `CoordinadorView.vue` |
| **Editar y eliminar personal** | Editar cambia nombres, apellidos, celular y (opcional) contraseña; el correo y el rol no cambian. No se elimina a quien tenga estudiantes en curso, proyectos avalados o avales firmados (se conserva el registro histórico). | `CoordinadorView.vue` |
| **Límite por tutor** | Máximo 5 estudiantes **en curso** (los avalados no cuentan). Se cambia en `MAX_ESTUDIANTES_POR_TUTOR`. | `datos.js`, `CoordinadorView.vue` |
| **Bitácora** | Cada acción importante guarda fecha, quién y qué hizo (registro, creación/edición/eliminación de cuentas, asignaciones, envíos, dictámenes y avales). | `datos.js` (`registrarBitacora`) y las 5 vistas |
| **Servicio web (API Crossref)** | El estudiante busca artículos científicos por tema con `fetch()` a `api.crossref.org` (gratis, sin clave, devuelve JSON), guarda los que le sirvan y el tutor los ve. | `utils/api.js`, `BuscadorReferencias.vue` |
| **Acta de aval** | Se imprime o guarda como PDF con `window.print()` (el CSS de impresión oculta todo menos el acta) y se descarga como JSON con `Blob`. | `ActaAval.vue`, `style.css` |

## 2. Flujo

`Sin entrega` → (Coordinación asigna tutor) → `Pendiente` → `Tema Aprobado` / `Rechazado` → `Tutoría Culminada` → `Avalado - 9.1/10`

Cuando el tutor aprueba el tema, el estudiante puede seguir subiendo avances (cada uno es una versión nueva).

## 3. Estructura de carpetas

```
docugrado/
├── index.html                  # página base
├── package.json                # dependencias y comandos
├── vite.config.js              # configuración de Vite
├── public/
│   └── criterios.json          # rúbrica del tribunal (se lee con fetch)
└── src/
    ├── main.js                 # arranca la app
    ├── style.css               # estilos de todo el sistema
    ├── App.vue                 # elige la pantalla según el rol + fetch de criterios.json
    ├── utils/
    │   ├── validaciones.js     # expresiones regulares (RegExp)
    │   ├── datos.js            # datos + localStorage + bitácora
    │   ├── seguridad.js        # hash SHA-256 de contraseñas (crypto.subtle)
    │   ├── calculos.js         # promedio (Math) y estado base
    │   └── api.js              # consumo de la API Crossref con fetch()
    └── components/
        ├── LoginRegister.vue   # iniciar sesión y registro de estudiantes
        ├── CoordinadorView.vue # resumen, personal (crear/editar/eliminar), asignación y bitácora
        ├── EstudianteView.vue  # envío + historial de versiones + resultado del tribunal
        ├── TutorView.vue       # revisión y dictámenes
        ├── TribunalView.vue    # rúbrica, notas, promedio y aval
        ├── ActaAval.vue        # acta de aval (imprimir / descargar JSON)
        └── BuscadorReferencias.vue # búsqueda y guardado de referencias (API)
```

Fuera de `src/` también está `tests/` (pruebas unitarias):

```
tests/
├── validaciones.test.js   # RegExp: nombres, celular, correo, PDF, notas...
├── seguridad.test.js      # hash de contraseñas
├── calculos.test.js       # promedio y estados
└── api.test.js            # API Crossref (con fetch simulado, sin internet)
```

## 4. Cómo ejecutarlo en VS Code

Necesitas [Node.js](https://nodejs.org) (versión LTS). Comprueba con `node -v` en la terminal.

1. Abre la carpeta `docugrado` en VS Code (*File → Open Folder*).
2. Abre la terminal: *Terminal → New Terminal*.
3. Escribe:
   ```bash
   npm install      # solo la primera vez
   npm run dev
   ```
4. Abre el enlace que aparece: `http://localhost:5173/`.

**Pruebas unitarias:** `npm test` (usa el ejecutor de pruebas de Node, hace falta Node 20 o superior; no necesita instalar nada más).

Otros comandos: `npm run build` (genera la carpeta `dist/`) y `npm run preview` (prueba esa versión final).

## 5. Subirlo a GitHub

1. Crea un repositorio vacío en [github.com/new](https://github.com/new) llamado `docugrado` (sin README).
2. En la terminal de VS Code:
   ```bash
   git init
   git add .
   git commit -m "DocuGrado - versión final"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/docugrado.git
   git push -u origin main
   ```
   (Cambia `TU_USUARIO` por tu usuario de GitHub. `node_modules` y `dist` no se suben: están en `.gitignore`.)

## 6. Publicarlo gratis y obtener el link público

### Opción A: Vercel (la más fácil)

1. Entra a [vercel.com](https://vercel.com) → **Sign Up** → *Continue with GitHub*.
2. Clic en **Add New… → Project** → busca `docugrado` → **Import**.
3. Vercel detecta Vite solo (Build: `npm run build`, Output: `dist`). Clic en **Deploy**.
4. En 1 minuto te da el link: `https://docugrado-xxxx.vercel.app`. Ese es el enlace público.

Cada vez que hagas `git push`, Vercel vuelve a publicar solo.

### Opción B: GitHub Pages

1. Con el código ya subido a GitHub (paso 5), en la terminal escribe:
   ```bash
   npm run deploy
   ```
   Esto compila y sube la carpeta `dist` a una rama llamada `gh-pages`.
2. En GitHub: repositorio → **Settings → Pages**.
3. En *Build and deployment* → *Source*: **Deploy from a branch** → Branch: **gh-pages** / **(root)** → **Save**.
4. Espera 1-2 minutos. El link será: `https://TU_USUARIO.github.io/docugrado/`

## 7. Requisitos de la guía y dónde están

| Requisito | Dónde |
|---|---|
| Framework (Vue 3) | Todo el proyecto |
| `JSON.parse()` / `JSON.stringify()` | `src/utils/datos.js` y `src/App.vue` |
| Consumo de datos con `fetch()` de un `.json` | `src/App.vue` (lee `public/criterios.json`) |
| Consumo de un servicio web (API) | `src/utils/api.js` (Crossref) y `src/components/BuscadorReferencias.vue` |
| Pruebas unitarias | `tests/` (se ejecutan con `npm test`) |
| Almacenamiento local (`localStorage`) | `src/utils/datos.js` |
| Botón "Restaurar datos de prueba" | Pie de página (`App.vue`) |
| Validaciones con RegExp | `src/utils/validaciones.js` |
| `crypto.subtle` (SHA-256) | `src/utils/datos.js` |
| `Date` | Fecha de cada versión (`EstudianteView.vue`), del aval (`TribunalView.vue`) y de la bitácora (`datos.js`) |
| `Math` | Promedio redondeado (`TribunalView.vue`) |
| `Array`: `filter`, `map`, `find`, `push` | Todos los componentes |
| `String`: `trim`, `toLowerCase` | `LoginRegister.vue`, `CoordinadorView.vue`, `EstudianteView.vue` |

> Notas:
> - De cada archivo adjunto solo se guarda el **nombre**, no el contenido del PDF.
> - `crypto.subtle` solo funciona en páginas seguras: `https` (Vercel, GitHub Pages) o `localhost`. Si abres la app desde una IP de red local por `http`, el login mostrará un aviso.
> - Es un sistema académico sin servidor: el hash protege la contraseña dentro del `localStorage`, pero la validación real de una app en producción debe hacerse en un backend.
