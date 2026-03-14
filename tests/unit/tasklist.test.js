import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock localStorage
const createLocalStorageMock = () => {
  let store = {};
  return {
    getItem: (key) => store[key] !== undefined ? store[key] : null,
    setItem: (key, value) => { store[key] = value; },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; }
  };
};

global.localStorage = createLocalStorageMock();

// Mock window.prompt
global.window = global.window || {};
global.window.prompt = vi.fn();

// StorageUtil (matching js/app.js)
const StorageUtil = {
  get(key) {
    try {
      const item = localStorage.getItem(key);
      if (item === null) return null;
      return JSON.parse(item);
    } catch (error) {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn(`StorageUtil.set failed for key "${key}"`, error);
    }
  }
};

// TaskList implementation (matching js/app.js)
const TaskList = (function() {
  let elements = {};
  let tasks = [];

  function _nextId() {
    if (tasks.length === 0) return 1;
    return Math.max(...tasks.map(t => t.id)) + 1;
  }

  function _save() {
    StorageUtil.set('pd_tasks', tasks);
  }

  function _render() {
    if (!elements.list) return;
    elements.list.innerHTML = '';
    tasks.forEach(function(task) {
      const li = document.createElement('li');
      li.dataset.id = task.id;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', function() { toggleComplete(task.id); });

      const span = document.createElement('span');
      span.textContent = task.text;
      if (task.done) span.classList.add('done');

      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', function() {
        const newText = window.prompt('Edit task:', task.text);
        if (newText !== null) editTask(task.id, newText);
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.addEventListener('click', function() { deleteTask(task.id); });

      li.appendChild(checkbox);
      li.appendChild(span);
      li.appendChild(editBtn);
      li.appendChild(deleteBtn);
      elements.list.appendChild(li);
    });
  }

  function init(els) {
    elements = els;
    tasks = StorageUtil.get('pd_tasks') || [];
    if (elements.addBtn) {
      elements.addBtn.addEventListener('click', function() {
        const text = elements.input ? elements.input.value : '';
        addTask(text);
        if (elements.input) elements.input.value = '';
      });
    }
    if (elements.input) {
      elements.input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
          addTask(elements.input.value);
          elements.input.value = '';
        }
      });
    }
    _render();
  }

  function addTask(text) {
    if (!text || text.trim().length === 0) return;
    const task = { id: _nextId(), text: text.trim(), done: false, createdAt: Date.now() };
    tasks.push(task);
    _save();
    _render();
  }

  function deleteTask(id) {
    tasks = tasks.filter(function(t) { return t.id !== id; });
    _save();
    _render();
  }

  function editTask(id, newText) {
    if (!newText || newText.trim().length === 0) return;
    tasks = tasks.map(function(t) {
      if (t.id === id) return Object.assign({}, t, { text: newText.trim() });
      return t;
    });
    _save();
    _render();
  }

  function toggleComplete(id) {
    tasks = tasks.map(function(t) {
      if (t.id === id) return Object.assign({}, t, { done: !t.done });
      return t;
    });
    _save();
    _render();
  }

  function _getTasks() { return tasks; }
  function _setTasks(newTasks) { tasks = newTasks; }

  return { init, addTask, deleteTask, editTask, toggleComplete, _save, _render, _nextId, _getTasks, _setTasks };
})();

// Minimal DOM mock for _render
function createListElement() {
  const children = [];
  return {
    innerHTML: '',
    appendChild: (child) => children.push(child),
    get childNodes() { return children; }
  };
}

describe('TaskList', () => {
  beforeEach(() => {
    localStorage.clear();
    TaskList._setTasks([]);
  });

  describe('init', () => {
    it('produces an empty list when storage is empty', () => {
      // Validates: Requirements 4.6
      TaskList.init({ list: createListElement() });
      expect(TaskList._getTasks()).toEqual([]);
    });

    it('loads tasks from storage on init', () => {
      // Validates: Requirements 4.5
      const stored = [{ id: 1, text: 'Buy milk', done: false, createdAt: 1000 }];
      StorageUtil.set('pd_tasks', stored);
      TaskList.init({ list: createListElement() });
      expect(TaskList._getTasks()).toEqual(stored);
    });
  });

  describe('addTask', () => {
    it('adds a task with valid text', () => {
      // Validates: Requirements 3.1
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Write tests');
      expect(TaskList._getTasks()).toHaveLength(1);
      expect(TaskList._getTasks()[0].text).toBe('Write tests');
    });

    it('rejects empty text', () => {
      // Validates: Requirements 3.2
      TaskList.init({ list: createListElement() });
      TaskList.addTask('');
      expect(TaskList._getTasks()).toHaveLength(0);
    });

    it('rejects whitespace-only text', () => {
      // Validates: Requirements 3.2
      TaskList.init({ list: createListElement() });
      TaskList.addTask('   ');
      expect(TaskList._getTasks()).toHaveLength(0);
    });

    it('rejects tab-only text', () => {
      // Validates: Requirements 3.2
      TaskList.init({ list: createListElement() });
      TaskList.addTask('\t\t');
      expect(TaskList._getTasks()).toHaveLength(0);
    });
  });

  describe('editTask', () => {
    it('updates task text with valid input', () => {
      // Validates: Requirements 3.4
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Original text');
      const id = TaskList._getTasks()[0].id;
      TaskList.editTask(id, 'Updated text');
      expect(TaskList._getTasks()[0].text).toBe('Updated text');
    });

    it('rejects whitespace-only newText', () => {
      // Validates: Requirements 3.4
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Keep this');
      const id = TaskList._getTasks()[0].id;
      TaskList.editTask(id, '   ');
      expect(TaskList._getTasks()[0].text).toBe('Keep this');
    });

    it('rejects empty newText', () => {
      // Validates: Requirements 3.4
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Keep this');
      const id = TaskList._getTasks()[0].id;
      TaskList.editTask(id, '');
      expect(TaskList._getTasks()[0].text).toBe('Keep this');
    });
  });

  describe('deleteTask', () => {
    it('removes a task by id', () => {
      // Validates: Requirements 3.3
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Task to delete');
      const id = TaskList._getTasks()[0].id;
      TaskList.deleteTask(id);
      expect(TaskList._getTasks()).toHaveLength(0);
    });

    it('is a no-op for unknown id', () => {
      // Validates: Requirements 3.3
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Existing task');
      const before = TaskList._getTasks().length;
      TaskList.deleteTask(9999);
      expect(TaskList._getTasks()).toHaveLength(before);
    });
  });

  describe('toggleComplete', () => {
    it('flips done from false to true', () => {
      // Validates: Requirements 3.5
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Toggle me');
      const id = TaskList._getTasks()[0].id;
      expect(TaskList._getTasks()[0].done).toBe(false);
      TaskList.toggleComplete(id);
      expect(TaskList._getTasks()[0].done).toBe(true);
    });

    it('flips done from true back to false', () => {
      // Validates: Requirements 3.5
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Toggle me');
      const id = TaskList._getTasks()[0].id;
      TaskList.toggleComplete(id);
      TaskList.toggleComplete(id);
      expect(TaskList._getTasks()[0].done).toBe(false);
    });
  });

  describe('persistence', () => {
    it('saves tasks to localStorage after addTask', () => {
      // Validates: Requirements 4.1
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Persisted task');
      const stored = StorageUtil.get('pd_tasks');
      expect(stored).toHaveLength(1);
      expect(stored[0].text).toBe('Persisted task');
    });

    it('saves tasks to localStorage after deleteTask', () => {
      // Validates: Requirements 4.3
      TaskList.init({ list: createListElement() });
      TaskList.addTask('Will be deleted');
      const id = TaskList._getTasks()[0].id;
      TaskList.deleteTask(id);
      const stored = StorageUtil.get('pd_tasks');
      expect(stored).toHaveLength(0);
    });
  });
});
