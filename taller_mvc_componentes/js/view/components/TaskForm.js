export class TaskForm extends HTMLElement {
  constructor() {
    super();
    // Shadow DOM encapsula estilos y estructura interna
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.render();
    this.setupEvents();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        form { display: flex; flex-direction: column; gap: 0.8rem; margin-top: 1rem; }
        input, select, button {
          padding: 0.6rem;
          border-radius: 6px;
          border: 1px solid #cbd5e1;
          font-size: 0.95rem;
        }
        button {
          background-color: #2563eb;
          color: white;
          border: none;
          font-weight: 600;
          cursor: pointer;
        }
        button:hover { background-color: #1d4ed8; }
      </style>
      <form id="form">
        <input type="text" id="title" placeholder="Descripción de la tarea..." required />
        <select id="priority">
          <option value="Baja">Prioridad: Baja</option>
          <option value="Media" selected>Prioridad: Media</option>
          <option value="Alta">Prioridad: Alta</option>
        </select>
        <button type="submit">Agregar Tarea</button>
      </form>
    `;
  }

  setupEvents() {
    const form = this.shadowRoot.querySelector('#form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const titleInput = this.shadowRoot.querySelector('#title');
      const priorityInput = this.shadowRoot.querySelector('#priority');

      // Comunicación ascendente mediante CustomEvent (Desacoplamiento)
      this.dispatchEvent(new CustomEvent('task-created', {
        detail: {
          title: titleInput.value,
          priority: priorityInput.value
        },
        bubbles: true,
        composed: true
      }));

      form.reset();
    });
  }
}

// Registrar la etiqueta HTML personalizada <task-form>
customElements.define('task-form', TaskForm);