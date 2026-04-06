'use strict';

// ===========================
// State
// ===========================
const STORAGE_KEY = 'todo-app-tasks';
const THEME_KEY = 'todo-app-theme';

let tasks = [];
let currentFilter = 'all';

// ===========================
// LocalStorage
// ===========================
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    tasks = raw ? JSON.parse(raw) : [];
  } catch {
    tasks = [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ===========================
// CRUD
// ===========================
function addTask(title, priority) {
  const task = {
    id: Date.now().toString(),
    title: title.trim(),
    priority,
    completed: false,
    createdAt: new Date().toISOString(),
  };
  tasks.unshift(task);
  saveTasks();
  return task;
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
  }
}

function updateTask(id, title, priority) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.title = title.trim();
    task.priority = priority;
    saveTasks();
  }
}

// ===========================
// Filtering
// ===========================
function getFilteredTasks() {
  switch (currentFilter) {
    case 'active':
      return tasks.filter(t => !t.completed);
    case 'completed':
      return tasks.filter(t => t.completed);
    default:
      return tasks;
  }
}

// ===========================
// Rendering
// ===========================
const PRIORITY_LABELS = { high: '高', medium: '中', low: '低' };

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderTask(task) {
  const li = document.createElement('li');
  li.className = `task-item${task.completed ? ' completed' : ''}`;
  li.dataset.id = task.id;

  li.innerHTML = `
    <input
      type="checkbox"
      class="task-item__checkbox"
      aria-label="完了切り替え"
      ${task.completed ? 'checked' : ''}
    />
    <div class="task-item__body">
      <div class="task-item__title">${escapeHtml(task.title)}</div>
      <div class="task-item__meta">
        <span class="badge badge--${task.priority}">${PRIORITY_LABELS[task.priority]}</span>
      </div>
    </div>
    <div class="task-item__actions">
      <button class="btn btn--edit" data-action="edit" aria-label="編集">✏️</button>
      <button class="btn btn--danger" data-action="delete" aria-label="削除">🗑</button>
    </div>
  `;

  return li;
}

function renderTasks() {
  const list = document.getElementById('taskList');
  const emptyState = document.getElementById('emptyState');
  const filtered = getFilteredTasks();

  list.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
    filtered.forEach(task => list.appendChild(renderTask(task)));
  }

  updateStats();
}

function updateStats() {
  const stats = document.getElementById('taskStats');
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const active = total - completed;

  if (total === 0) {
    stats.textContent = '';
    return;
  }
  stats.textContent = `全${total}件 — 未完了: ${active}件 / 完了: ${completed}件`;
}

// ===========================
// Dark Mode
// ===========================
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
}

function toggleDarkMode() {
  const current = document.documentElement.dataset.theme;
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) {
    applyTheme(saved);
  } else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }
}

// ===========================
// Modal
// ===========================
function openEditModal(task) {
  document.getElementById('editId').value = task.id;
  document.getElementById('editInput').value = task.title;
  document.getElementById('editPriority').value = task.priority;
  document.getElementById('editModal').classList.remove('hidden');
  document.getElementById('editInput').focus();
}

function closeEditModal() {
  document.getElementById('editModal').classList.add('hidden');
}

// ===========================
// Event Handlers
// ===========================
function handleTaskListClick(e) {
  const item = e.target.closest('.task-item');
  if (!item) return;
  const id = item.dataset.id;

  if (e.target.classList.contains('task-item__checkbox')) {
    toggleTask(id);
    renderTasks();
    return;
  }

  const action = e.target.dataset.action || e.target.closest('[data-action]')?.dataset.action;
  if (action === 'delete') {
    item.style.animation = 'none';
    item.style.opacity = '0';
    item.style.transform = 'translateX(16px)';
    item.style.transition = 'opacity 0.2s, transform 0.2s';
    setTimeout(() => {
      deleteTask(id);
      renderTasks();
    }, 200);
  } else if (action === 'edit') {
    const task = tasks.find(t => t.id === id);
    if (task) openEditModal(task);
  }
}

// ===========================
// Init
// ===========================
function init() {
  loadTasks();
  loadTheme();
  renderTasks();

  // Add task form
  document.getElementById('taskForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = document.getElementById('taskInput');
    const priority = document.getElementById('prioritySelect').value;
    const title = input.value.trim();
    if (!title) return;
    addTask(title, priority);
    input.value = '';
    input.focus();
    renderTasks();
  });

  // Task list interactions
  document.getElementById('taskList').addEventListener('click', handleTaskListClick);

  // Filter buttons
  document.querySelectorAll('.btn--filter').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      document.querySelectorAll('.btn--filter').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTasks();
    });
  });

  // Dark mode toggle
  document.getElementById('darkModeToggle').addEventListener('click', toggleDarkMode);

  // Edit form submit
  document.getElementById('editForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('editId').value;
    const title = document.getElementById('editInput').value;
    const priority = document.getElementById('editPriority').value;
    if (!title.trim()) return;
    updateTask(id, title, priority);
    closeEditModal();
    renderTasks();
  });

  // Cancel edit
  document.getElementById('cancelEdit').addEventListener('click', closeEditModal);

  // Close modal on overlay click
  document.getElementById('modalOverlay').addEventListener('click', closeEditModal);

  // Close modal on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeEditModal();
  });
}

document.addEventListener('DOMContentLoaded', init);
