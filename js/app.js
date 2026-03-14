// Productivity Dashboard Application

/**
 * StorageUtil - Thin wrapper around localStorage for JSON serialization
 * Handles errors gracefully and returns null on failures
 */
const StorageUtil = {
  /**
   * Get a value from localStorage and parse it as JSON
   * @param {string} key - The storage key
   * @returns {*|null} - Parsed value or null if not found/corrupted
   */
  get(key) {
    try {
      const item = localStorage.getItem(key);
      if (item === null) {
        return null;
      }
      return JSON.parse(item);
    } catch (error) {
      console.warn(`StorageUtil.get: Failed to parse data for key "${key}"`, error);
      return null;
    }
  },

  /**
   * Set a value in localStorage after JSON serialization
   * @param {string} key - The storage key
   * @param {*} value - The value to store
   */
  set(key, value) {
    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
    } catch (error) {
      console.warn(`StorageUtil.set: Failed to store data for key "${key}"`, error);
    }
  }
};

/**
 * GreetingWidget - Displays current time, date, and time-based greeting
 * Updates every second via setInterval
 */
const GreetingWidget = (function() {
  let elements = {};
  let intervalId = null;

  /**
   * Get the appropriate greeting based on the hour (0-23)
   * @param {number} hour - Hour in 24-hour format (0-23)
   * @returns {string} - Greeting message
   */
  function _getGreeting(hour) {
    if (hour >= 5 && hour <= 11) {
      return "Good morning";
    } else if (hour >= 12 && hour <= 16) {
      return "Good afternoon";
    } else if (hour >= 17 && hour <= 20) {
      return "Good evening";
    } else {
      // 21-23 or 0-4
      return "Good night";
    }
  }

  /**
   * Format time in 12-hour format with AM/PM
   * @returns {string} - Formatted time string (e.g., "9:05 AM")
   */
  function _formatTime() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    
    // Convert to 12-hour format
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 should be 12
    
    // Pad minutes with leading zero
    const minutesStr = minutes < 10 ? '0' + minutes : minutes;
    
    return `${hours}:${minutesStr} ${ampm}`;
  }

  /**
   * Format date in human-readable format
   * @returns {string} - Formatted date string
   */
  function _formatDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return now.toLocaleDateString('en-US', options);
  }

  /**
   * Update the display with current time, date, and greeting
   */
  function _tick() {
    const now = new Date();
    const hour = now.getHours();
    
    if (elements.greeting) {
      elements.greeting.textContent = _getGreeting(hour) + ', Isti';
    }
    if (elements.time) {
      elements.time.textContent = _formatTime();
    }
    if (elements.date) {
      elements.date.textContent = _formatDate();
    }
  }

  /**
   * Initialize the widget with DOM element references
   * @param {Object} els - Object containing DOM element references
   * @param {HTMLElement} els.greeting - Element to display greeting
   * @param {HTMLElement} els.time - Element to display time
   * @param {HTMLElement} els.date - Element to display date
   */
  function init(els) {
    elements = els;
    
    // Initial update
    _tick();
    
    // Start interval to update every second
    intervalId = setInterval(_tick, 1000);
  }

  // Public API
  return {
    init,
    // Expose private methods for testing
    _tick,
    _getGreeting,
    _formatTime,
    _formatDate
  };
})();

/**
 * FocusTimer - 25-minute Pomodoro-style countdown timer
 * Manages timer state (idle, running, paused) and provides start/stop/reset controls
 */
const FocusTimer = (function() {
  let elements = {};
  let state = 'idle';
  let remaining = 1500; // 25 minutes in seconds
  let intervalId = null;

  /**
   * Format seconds into MM:SS format
   * @param {number} seconds - Number of seconds (0-1500)
   * @returns {string} - Formatted time string (e.g., "25:00")
   */
  function _formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    
    // Zero-pad both minutes and seconds
    const minsStr = mins < 10 ? '0' + mins : mins;
    const secsStr = secs < 10 ? '0' + secs : secs;
    
    return `${minsStr}:${secsStr}`;
  }

  /**
   * Play an audible notification using Web Audio API
   * Wrapped in try/catch to handle browsers where AudioContext is unavailable
   */
  function _notify() {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800; // 800 Hz beep
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.warn('FocusTimer._notify: Audio notification failed', error);
    }
  }

  /**
   * Update the timer display
   */
  function _updateDisplay() {
    if (elements.display) {
      elements.display.textContent = _formatTime(remaining);
    }
  }

  /**
   * Tick function called every second by setInterval
   * Decrements remaining time only when state is 'running'
   */
  function _tick() {
    if (state === 'running') {
      remaining--;
      _updateDisplay();
      
      // Check if timer reached zero
      if (remaining <= 0) {
        _notify();
        reset();
      }
    }
  }

  /**
   * Start the timer (set state to 'running')
   */
  function start() {
    state = 'running';
  }

  /**
   * Stop/pause the timer (set state to 'paused')
   * Preserves remaining time
   */
  function stop() {
    state = 'paused';
  }

  /**
   * Reset the timer to initial state
   * Sets state to 'idle' and remaining to 1500 seconds (25 minutes)
   */
  function reset() {
    state = 'idle';
    remaining = 1500;
    _updateDisplay();
  }

  /**
   * Initialize the timer with DOM element references
   * @param {Object} els - Object containing DOM element references
   * @param {HTMLElement} els.display - Element to display timer
   * @param {HTMLElement} els.startBtn - Start button element
   * @param {HTMLElement} els.stopBtn - Stop button element
   * @param {HTMLElement} els.resetBtn - Reset button element
   */
  function init(els) {
    elements = els;
    
    // Wire up button event handlers
    if (elements.startBtn) {
      elements.startBtn.addEventListener('click', start);
    }
    if (elements.stopBtn) {
      elements.stopBtn.addEventListener('click', stop);
    }
    if (elements.resetBtn) {
      elements.resetBtn.addEventListener('click', reset);
    }
    
    // Initial display update
    _updateDisplay();
    
    // Start interval to tick every second
    intervalId = setInterval(_tick, 1000);
  }

  // Public API
  return {
    init,
    start,
    stop,
    reset,
    // Expose private methods for testing
    _tick,
    _formatTime,
    _notify
  };
})();

/**
 * TaskList - Manages an ordered array of Task objects with localStorage persistence
 * Each task has: { id, text, done, createdAt }
 */
const TaskList = (function() {
  let elements = {};
  let tasks = [];

  /**
   * Generate the next unique id based on current tasks
   * @returns {number} - Next available id
   */
  function _nextId() {
    if (tasks.length === 0) return 1;
    return Math.max(...tasks.map(t => t.id)) + 1;
  }

  /**
   * Save current tasks array to localStorage
   */
  function _save() {
    StorageUtil.set('pd_tasks', tasks);
  }

  /**
   * Render the task list to the DOM
   * Outputs tasks in creation order; visually distinguishes completed tasks
   */
  function _render() {
    if (!elements.list) return;

    elements.list.innerHTML = '';

    tasks.forEach(function(task) {
      const li = document.createElement('li');
      li.dataset.id = task.id;

      // Checkbox for toggling completion
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', function() {
        toggleComplete(task.id);
      });

      // Task text span
      const span = document.createElement('span');
      span.textContent = task.text;
      if (task.done) {
        span.classList.add('done');
      }

      // Edit button
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      editBtn.className = 'btn-secondary';
      editBtn.addEventListener('click', function() {
        const newText = window.prompt('Edit task:', task.text);
        if (newText !== null) {
          editTask(task.id, newText);
        }
      });

      // Delete button
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.className = 'btn-danger';
      deleteBtn.addEventListener('click', function() {
        deleteTask(task.id);
      });

      li.appendChild(checkbox);
      li.appendChild(span);
      li.appendChild(editBtn);
      li.appendChild(deleteBtn);
      elements.list.appendChild(li);
    });
  }

  /**
   * Initialize the TaskList with DOM element references
   * Loads tasks from localStorage and renders them
   * @param {Object} els - DOM element references
   * @param {HTMLElement} els.list - Container element for task items
   * @param {HTMLElement} els.input - Text input for new tasks
   * @param {HTMLElement} els.addBtn - Button to add a new task
   */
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

  /**
   * Add a new task with the given text
   * Rejects empty or whitespace-only text
   * @param {string} text - Task description
   */
  function addTask(text) {
    if (!text || text.trim().length === 0) return;

    const task = {
      id: _nextId(),
      text: text.trim(),
      done: false,
      createdAt: Date.now()
    };

    tasks.push(task);
    _save();
    _render();
  }

  /**
   * Delete a task by id
   * No-op if id is not found
   * @param {number} id - Task id to remove
   */
  function deleteTask(id) {
    tasks = tasks.filter(function(t) { return t.id !== id; });
    _save();
    _render();
  }

  /**
   * Edit a task's text by id
   * Rejects whitespace-only newText
   * @param {number} id - Task id to edit
   * @param {string} newText - New task text
   */
  function editTask(id, newText) {
    if (!newText || newText.trim().length === 0) return;

    tasks = tasks.map(function(t) {
      if (t.id === id) {
        return Object.assign({}, t, { text: newText.trim() });
      }
      return t;
    });

    _save();
    _render();
  }

  /**
   * Toggle the completion status of a task by id
   * @param {number} id - Task id to toggle
   */
  function toggleComplete(id) {
    tasks = tasks.map(function(t) {
      if (t.id === id) {
        return Object.assign({}, t, { done: !t.done });
      }
      return t;
    });

    _save();
    _render();
  }

  // Expose internal state for testing
  function _getTasks() {
    return tasks;
  }

  function _setTasks(newTasks) {
    tasks = newTasks;
  }

  // Public API
  return {
    init,
    addTask,
    deleteTask,
    editTask,
    toggleComplete,
    _save,
    _render,
    _nextId,
    _getTasks,
    _setTasks
  };
})();

/**
 * QuickLinks - Manages an ordered array of Link objects with localStorage persistence
 * Each link has: { id, name, url, createdAt }
 */
const QuickLinks = (function() {
  let elements = {};
  let links = [];

  /**
   * Generate the next unique id based on current links
   * @returns {number} - Next available id
   */
  function _nextId() {
    if (links.length === 0) return 1;
    return Math.max(...links.map(l => l.id)) + 1;
  }

  /**
   * Save current links array to localStorage
   */
  function _save() {
    StorageUtil.set('pd_links', links);
  }

  /**
   * Render the links list to the DOM
   * Outputs links as pill buttons in creation order; each link opens URL in a new tab
   */
  function _render() {
    if (!elements.list) return;

    elements.list.innerHTML = '';

    links.forEach(function(link) {
      const li = document.createElement('li');
      li.dataset.id = link.id;

      // Link anchor that opens in a new tab
      const a = document.createElement('a');
      a.textContent = link.name;
      a.href = link.url;
      a.addEventListener('click', function(e) {
        e.preventDefault();
        window.open(link.url, '_blank');
      });

      // Small × delete button styled as part of the pill
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = '×';
      deleteBtn.className = 'btn-link-delete';
      deleteBtn.setAttribute('aria-label', 'Delete ' + link.name);
      deleteBtn.addEventListener('click', function() {
        deleteLink(link.id);
      });

      li.appendChild(a);
      li.appendChild(deleteBtn);
      elements.list.appendChild(li);
    });
  }

  /**
   * Initialize the QuickLinks with DOM element references
   * Loads links from localStorage and renders them
   * @param {Object} els - DOM element references
   * @param {HTMLElement} els.list - Container element for link items
   * @param {HTMLElement} els.urlInput - Text input for URL
   * @param {HTMLElement} els.nameInput - Text input for display name
   * @param {HTMLElement} els.addBtn - Button to add a new link
   */
  function init(els) {
    elements = els;
    links = StorageUtil.get('pd_links') || [];

    if (elements.addBtn) {
      elements.addBtn.addEventListener('click', function() {
        const url = elements.urlInput ? elements.urlInput.value : '';
        const name = elements.nameInput ? elements.nameInput.value : '';
        addLink(url, name);
        if (elements.urlInput) elements.urlInput.value = '';
        if (elements.nameInput) elements.nameInput.value = '';
      });
    }

    _render();
  }

  /**
   * Add a new link with the given url and name
   * Rejects empty or whitespace-only url or name
   * @param {string} url - The URL to link to
   * @param {string} name - Display name for the link
   */
  function addLink(url, name) {
    if (!url || url.trim().length === 0) return;
    if (!name || name.trim().length === 0) return;

    const link = {
      id: _nextId(),
      name: name.trim(),
      url: url.trim(),
      createdAt: Date.now()
    };

    links.push(link);
    _save();
    _render();
  }

  /**
   * Delete a link by id
   * No-op if id is not found
   * @param {number} id - Link id to remove
   */
  function deleteLink(id) {
    links = links.filter(function(l) { return l.id !== id; });
    _save();
    _render();
  }

  // Expose internal state for testing
  function _getLinks() {
    return links;
  }

  function _setLinks(newLinks) {
    links = newLinks;
  }

  // Public API
  return {
    init,
    addLink,
    deleteLink,
    _save,
    _render,
    _nextId,
    _getLinks,
    _setLinks
  };
})();

/**
 * App - Bootstrap that wires all widgets to their DOM elements on DOMContentLoaded
 */
const App = (function() {
  function _initTheme() {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;

    // Restore saved preference or default to light
    const saved = StorageUtil.get('pd_theme') || 'light';
    _applyTheme(saved);

    toggle.addEventListener('click', function() {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      _applyTheme(next);
      StorageUtil.set('pd_theme', next);
    });
  }

  function _applyTheme(theme) {
    const toggle = document.getElementById('theme-toggle');
    document.documentElement.setAttribute('data-theme', theme);
    if (toggle) toggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  function init() {
    _initTheme();

    // Greeting Widget
    GreetingWidget.init({
      greeting: document.getElementById('greeting'),
      time:     document.getElementById('time'),
      date:     document.getElementById('date')
    });

    // Focus Timer Widget
    FocusTimer.init({
      display:  document.getElementById('timer-display'),
      startBtn: document.getElementById('timer-start'),
      stopBtn:  document.getElementById('timer-stop'),
      resetBtn: document.getElementById('timer-reset')
    });

    // Task List Widget — prevent default form submission
    const taskForm = document.getElementById('task-form');
    if (taskForm) {
      taskForm.addEventListener('submit', function(e) { e.preventDefault(); });
    }
    TaskList.init({
      list:   document.getElementById('task-list'),
      input:  document.getElementById('task-input'),
      addBtn: document.getElementById('task-add-btn')
    });

    // Quick Links Widget — prevent default form submission
    const linkForm = document.getElementById('link-form');
    if (linkForm) {
      linkForm.addEventListener('submit', function(e) { e.preventDefault(); });
    }
    QuickLinks.init({
      list:      document.getElementById('link-list'),
      nameInput: document.getElementById('link-name-input'),
      urlInput:  document.getElementById('link-url-input'),
      addBtn:    document.getElementById('link-add-btn')
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return { init };
})();
