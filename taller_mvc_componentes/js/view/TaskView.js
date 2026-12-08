import './components/TaskForm.js';
import './components/TaskCard.js';

export class TaskView {
  constructor() {
    this.taskListContainer = document.getElementById('taskListContainer');
    this.taskCounter = document.getElementById('taskCounter');
    this.taskForm = document.getElementById('taskFormComponent');
  }

  // Dibuja la lista completa usando el componente <task-card>
  render(tasks) {
    this.taskListContainer.innerHTML = '';
    this.taskCounter.textContent = tasks.length;
    tasks.forEach(task => {
      const cardElement = document.createElement('task-card');
      cardElement.taskData = task;
      this.taskListContainer.appendChild(cardElement);
    });
  }

  // Conecta los eventos de los Web Components con los manejadores del Controlador
  bindAddTask(handler) {
    this.taskForm.addEventListener('task-created', (e) => {
      const { title, priority } = e.detail;
      handler(title, priority);
    });
  }

  bindToggleTask(handler) {
    this.taskListContainer.addEventListener('task-toggle', (e) => {
      handler(e.detail.id);
    });
  }

  bindDeleteTask(handler) {
    this.taskListContainer.addEventListener('task-delete', (e) => {
      handler(e.detail.id);
    });
  }
}