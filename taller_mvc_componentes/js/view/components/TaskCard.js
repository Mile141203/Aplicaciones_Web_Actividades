export class TaskCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  // Método setter para recibir datos desde la Vista
  set taskData(data) {
    this._task = data;
    this.render();
    this.setupEvents();
  }

  render() {
    if (!this._task) return;
    const { title, priority, completed } = this._task;
    const badgeColor =
      priority === 'Alta' ? '#fee2e2; color: #991b1b' :
      priority === 'Media' ? '#fef3c7; color: #92400e' :
      '#dcfce7; color: #166534';

    this.shadowRoot.innerHTML = `
      <style>
        .card {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.9rem;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          background: ${completed ? '#f8fafc' : '#ffffff'};
          opacity: ${completed ? '0.7' : '1'};
        }
        .info { display: flex; flex-direction: column; gap: 0.3rem; }
        .title {
          font-weight: 600;
          text-decoration: ${completed ? 'line-through' : 'none'};
        }
        .tag {
          font-size: 0.75rem;
          padding: 0.15rem 0.5rem;
          border-radius: 4px;
          width: fit-content;
          font-weight: bold;
          background: ${badgeColor};
        }
        .actions { display: flex; gap: 0.4rem; }
        button {
          padding: 0.4rem 0.6rem;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.8rem;
        }
        .btn-check { background: #10b981; color: white; }
        .btn-del { background: #ef4444; color: white; }
      </style>
      <div class="card">
        <div class="info">
          <span class="title">${title}</span>
          <span class="tag">${priority}</span>
        </div>
        <div class="actions">
          <button class="btn-check" title="Completar">${completed ? '↩' : '✓'}</button>
          <button class="btn-del" title="Eliminar">✕</button>
        </div>
      </div>
    `;
  }

  setupEvents() {
    this.shadowRoot.querySelector('.btn-check').addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('task-toggle', {
        detail: { id: this._task.id },
        bubbles: true,
        composed: true
      }));
    });

    this.shadowRoot.querySelector('.btn-del').addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('task-delete', {
        detail: { id: this._task.id },
        bubbles: true,
        composed: true
      }));
    });
  }
}

// Registrar la etiqueta HTML personalizada <task-card>
customElements.define('task-card', TaskCard);