export class TaskModel {
  constructor() {
    this.tasks = [
      { id: 1, title: 'Definir arquitectura MVC en cliente', priority: 'Alta', completed: true },
      { id: 2, title: 'Encapsular Web Components en la Vista', priority: 'Media', completed: false }
    ];
    this.onTaskListChanged = null;
  }

  // Vincula un callback (del Controlador) para notificar cambios
  bindTaskListChanged(callback) {
    this.onTaskListChanged = callback;
  }

  // Método interno para disparar la notificación
  _commit(tasks) {
    this.tasks = tasks;
    if (this.onTaskListChanged) {
      this.onTaskListChanged([...this.tasks]);
    }
  }

  getAll() {
    return [...this.tasks];
  }

  add(title, priority) {
    const newTask = {
      id: Date.now(),
      title: title.trim(),
      priority,
      completed: false
    };
    this._commit([...this.tasks, newTask]);
  }

  toggleComplete(id) {
    const updatedTasks = this.tasks.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    );
    this._commit(updatedTasks);
  }

  delete(id) {
    const filteredTasks = this.tasks.filter(task => task.id !== id);
    this._commit(filteredTasks);
  }
}