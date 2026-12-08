export class TaskController {
  constructor(model, view) {
    this.model = model;
    this.view = view;

    // 1. Cuando el Modelo cambia -> actualizar la Vista
    this.model.bindTaskListChanged(this.onTaskListChanged);

    // 2. Cuando la Vista emite eventos -> ejecutar acciones en el Modelo
    this.view.bindAddTask(this.handleAddTask);
    this.view.bindToggleTask(this.handleToggleTask);
    this.view.bindDeleteTask(this.handleDeleteTask);

    // 3. Renderizado inicial
    this.onTaskListChanged(this.model.getAll());
  }

  onTaskListChanged = (tasks) => {
    this.view.render(tasks);
  };

  handleAddTask = (title, priority) => {
    this.model.add(title, priority);
  };

  handleToggleTask = (id) => {
    this.model.toggleComplete(id);
  };

  handleDeleteTask = (id) => {
    this.model.delete(id);
  };
}