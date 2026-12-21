// TaskFlow: a to-do list in plain JavaScript

// localStorage keeps data in the browser, even after a refresh.
// It stores only text, so the tasks array is saved as a JSON string.
const STORAGE_KEY = "taskflow.tasks";

const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const errorText = document.getElementById("error");
const list = document.getElementById("task-list");
const emptyText = document.getElementById("empty");
const filterButtons = document.querySelectorAll(".filter");

let tasks = loadTasks(); // each task looks like { id, text, completed }
let currentFilter = "all";
let editingId = null;    // id of the task being edited, if any
let editDraft = "";      // keeps unsaved edit text when the list redraws

// Reads saved tasks when the page opens.
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return []; // storage is blocked or the data is damaged
  }
}

// Writes the whole array to localStorage.
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    errorText.textContent = "Couldn't save. Your browser may be blocking storage.";
  }
}

// Call after every change: save first, then redraw.
function update() {
  saveTasks();
  render();
}

function addTask(text) {
  tasks.unshift({ id: String(Date.now()), text: text, completed: false });
  if (currentFilter === "completed") setFilter("all"); // so the new task is visible
  update();
}

// Switches a task between pending and completed.
function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  task.completed = !task.completed;
  update();
  focusTask(id, "input[type='checkbox']");
}

// Asks for confirmation, then removes the task.
function deleteTask(task) {
  if (!confirm(`Delete "${task.text}"?`)) return;
  tasks = tasks.filter((t) => t.id !== task.id);
  if (editingId === task.id) editingId = null;
  update();
  input.focus();
}

function startEdit(task) {
  editingId = task.id;
  editDraft = task.text;
  render();
  focusTask(task.id, "input");
}

function closeEdit(id) {
  editingId = null;
  render();
  focusTask(id, ".edit");
}

// Keeps keyboard users in place after the list is redrawn.
function focusTask(id, selector) {
  const element = list.querySelector(`[data-id="${id}"] ${selector}`);
  (element || document.querySelector(".filter[aria-pressed='true']")).focus();
}

function createButton(text, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  if (onClick) button.addEventListener("click", onClick);
  return button;
}

// The row shown while editing a task.
function createEditForm(task) {
  const editForm = document.createElement("form");
  editForm.className = "edit-form";

  const field = document.createElement("input");
  field.type = "text";
  field.value = editDraft;
  field.maxLength = 120;
  field.setAttribute("aria-label", "Edit task");
  field.addEventListener("input", () => {
    editDraft = field.value;
    field.setCustomValidity("");
  });
  field.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeEdit(task.id);
  });

  const save = createButton("Save", "btn primary");
  save.type = "submit";
  const cancel = createButton("Cancel", "btn", () => closeEdit(task.id));

  editForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = field.value.trim(); // trim() removes extra spaces
    if (!text) {
      field.setCustomValidity("A task can't be empty.");
      field.reportValidity();
      return;
    }
    task.text = text;
    saveTasks();
    closeEdit(task.id);
  });

  editForm.append(field, save, cancel);
  return editForm;
}

// Builds one <li>. textContent is used so typed HTML never runs as code.
function createTaskItem(task) {
  const item = document.createElement("li");
  item.className = task.completed ? "task done" : "task";
  item.dataset.id = task.id;

  if (task.id === editingId) {
    item.append(createEditForm(task));
    return item;
  }

  const label = document.createElement("label");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.addEventListener("change", () => toggleTask(task.id));
  const text = document.createElement("span");
  text.textContent = task.text;
  label.append(checkbox, text);

  const actions = document.createElement("div");
  actions.className = "actions";
  const edit = createButton("Edit", "btn edit", () => startEdit(task));
  edit.setAttribute("aria-label", `Edit task: ${task.text}`);
  const remove = createButton("Delete", "btn delete", () => deleteTask(task));
  remove.setAttribute("aria-label", `Delete task: ${task.text}`);
  actions.append(edit, remove);

  item.append(label, actions);
  return item;
}

// Draws the counts, progress bar, list and empty message.
function render() {
  const completed = tasks.filter((t) => t.completed).length;
  const percent = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  document.getElementById("total-count").textContent = tasks.length;
  document.getElementById("pending-count").textContent = tasks.length - completed;
  document.getElementById("completed-count").textContent = completed;
  document.getElementById("progress").value = percent;
  document.getElementById("progress-text").textContent = `${percent}% complete`;

  const visible = tasks.filter((t) => {
    if (currentFilter === "pending") return !t.completed;
    if (currentFilter === "completed") return t.completed;
    return true;
  });
  list.replaceChildren(...visible.map(createTaskItem));

  emptyText.hidden = visible.length > 0;
  if (tasks.length === 0) {
    emptyText.textContent = "Your list is empty. Add your first task above.";
  } else if (currentFilter === "pending") {
    emptyText.textContent = "Nothing pending. You're all caught up!";
  } else {
    emptyText.textContent = "No completed tasks yet. Tick one off to see it here.";
  }
}

function setFilter(filter) {
  currentFilter = filter;
  filterButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  });
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const text = input.value.trim();
  if (!text) {
    errorText.textContent = "Type a task before adding it.";
    input.focus();
    return;
  }
  errorText.textContent = "";
  addTask(text);
  input.value = "";
  input.focus();
});

input.addEventListener("input", () => (errorText.textContent = ""));

filterButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});

render(); // show saved tasks on page load
