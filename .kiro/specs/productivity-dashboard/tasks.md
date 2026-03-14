# Implementation Plan: Productivity Dashboard

## Overview

Implement a zero-dependency, single-page productivity dashboard in three files (`index.html`, `css/styles.css`, `js/app.js`). Tests live in `tests/unit/` and `tests/property/` using Vitest + fast-check.

## Tasks

- [x] 1. Set up project structure and test scaffolding
  - Create `index.html`, `css/styles.css`, `js/app.js` as empty stubs
  - Create `tests/unit/` and `tests/property/` directories
  - Add `package.json` with Vitest and fast-check as dev dependencies
  - Add `vitest.config.js` (or equivalent) configured for the `tests/` directory
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 2. Implement StorageUtil
  - [x] 2.1 Write `StorageUtil` in `js/app.js` with `get(key)` and `set(key, value)` methods
    - `get` returns parsed value or `null`; wraps `JSON.parse` in try/catch to handle corrupted data
    - `set` wraps `JSON.stringify` + `localStorage.setItem` in try/catch; logs warning on failure
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 6.1, 6.2, 6.3, 6.4_
  - [x] 2.2 Write unit tests for `StorageUtil` in `tests/unit/storage.test.js`
    - `get` returns `null` when key is absent
    - `get` returns `null` on corrupted JSON
    - `set` then `get` round-trips a value correctly
    - _Requirements: 4.6, 6.4_

- [x] 3. Implement GreetingWidget
  - [x] 3.1 Write `GreetingWidget` in `js/app.js` with `init(elements)`, `_tick()`, `_getGreeting(hour)`, `_formatTime()`, and `_formatDate()` methods
    - `_formatTime` outputs 12-hour format with AM/PM (e.g. `9:05 AM`)
    - `_formatDate` outputs a human-readable date string with day, month, and year
    - `_getGreeting` maps hour 0–23 to the four greeting strings per design rules
    - `init` starts a 1 000 ms interval calling `_tick()`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_
  - [ ]* 3.2 Write property test P1 in `tests/property/greeting.prop.test.js`
    - **Property 1: Time format is always 12-hour with AM/PM**
    - **Validates: Requirements 1.1**
  - [ ]* 3.3 Write property test P2 in `tests/property/greeting.prop.test.js`
    - **Property 2: Date string is always non-empty and contains day/month/year components**
    - **Validates: Requirements 1.2**
  - [ ]* 3.4 Write property test P3 in `tests/property/greeting.prop.test.js`
    - **Property 3: Greeting is correct for every hour of the day**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
  - [ ]* 3.5 Write unit tests for `GreetingWidget` in `tests/unit/greeting.test.js`
    - Verify each greeting boundary (hours 0, 4, 5, 11, 12, 16, 17, 20, 21, 23)
    - _Requirements: 1.3, 1.4, 1.5, 1.6_

- [x] 4. Implement FocusTimer
  - [x] 4.1 Write `FocusTimer` in `js/app.js` with `init(elements)`, `start()`, `stop()`, `reset()`, `_tick()`, `_formatTime(seconds)`, and `_notify()` methods
    - Initialises with `remaining = 1500` and `state = 'idle'`
    - `start()` sets state to `'running'`; `stop()` sets state to `'paused'`; `reset()` sets state to `'idle'` and `remaining` to 1500
    - `_tick()` decrements `remaining` only when `state === 'running'`; calls `_notify()` and resets when `remaining` reaches 0
    - `_notify()` plays a beep via Web Audio API wrapped in try/catch
    - `_formatTime` zero-pads minutes and seconds to produce `MM:SS`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_
  - [ ]* 4.2 Write property test P4 in `tests/property/timer.prop.test.js`
    - **Property 4: Timer format is always MM:SS**
    - **Validates: Requirements 2.6**
  - [ ]* 4.3 Write property test P5 in `tests/property/timer.prop.test.js`
    - **Property 5: Reset always returns timer to initial state**
    - **Validates: Requirements 2.4**
  - [ ]* 4.4 Write property test P6 in `tests/property/timer.prop.test.js`
    - **Property 6: Stop preserves remaining time**
    - **Validates: Requirements 2.3**
  - [ ]* 4.5 Write unit tests for `FocusTimer` in `tests/unit/timer.test.js`
    - Timer initialises to 1500 seconds
    - `_notify()` callback is invoked when remaining reaches zero
    - _Requirements: 2.1, 2.5_

- [x] 5. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement TaskList
  - [x] 6.1 Write `TaskList` in `js/app.js` with `init(elements)`, `addTask(text)`, `deleteTask(id)`, `editTask(id, newText)`, `toggleComplete(id)`, `_save()`, `_render()`, and `_nextId()` methods
    - `init` loads from `StorageUtil.get("pd_tasks")` (defaults to `[]`) and calls `_render()`
    - `addTask` rejects empty/whitespace-only text; appends a new Task object `{id, text, done: false, createdAt}`; calls `_save()` and `_render()`
    - `deleteTask` filters out the task by id; calls `_save()` and `_render()`
    - `editTask` rejects whitespace-only `newText`; updates matching task's `text`; calls `_save()` and `_render()`
    - `toggleComplete` flips `done` on matching task; calls `_save()` and `_render()`
    - `_render()` outputs tasks in creation order; visually distinguishes completed tasks
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_
  - [ ]* 6.2 Write property test P7 in `tests/property/tasklist.prop.test.js`
    - **Property 7: Adding a valid task grows the list and persists it**
    - **Validates: Requirements 3.1, 4.1**
  - [ ]* 6.3 Write property test P8 in `tests/property/tasklist.prop.test.js`
    - **Property 8: Whitespace-only task text is rejected**
    - **Validates: Requirements 3.2**
  - [ ]* 6.4 Write property test P9 in `tests/property/tasklist.prop.test.js`
    - **Property 9: Deleting a task removes it from the list and persists**
    - **Validates: Requirements 3.3, 4.3**
  - [ ]* 6.5 Write property test P10 in `tests/property/tasklist.prop.test.js`
    - **Property 10: Editing a task updates its text and persists**
    - **Validates: Requirements 3.4, 4.2**
  - [ ]* 6.6 Write property test P11 in `tests/property/tasklist.prop.test.js`
    - **Property 11: Toggling completion flips the done flag; double-toggle is identity**
    - **Validates: Requirements 3.5, 4.4**
  - [ ]* 6.7 Write property test P12 in `tests/property/tasklist.prop.test.js`
    - **Property 12: Tasks are stored and loaded in creation order**
    - **Validates: Requirements 3.6**
  - [ ]* 6.8 Write property test P13 in `tests/property/tasklist.prop.test.js`
    - **Property 13: Task list round-trips through localStorage**
    - **Validates: Requirements 4.5, 4.6**
  - [ ]* 6.9 Write unit tests for `TaskList` in `tests/unit/tasklist.test.js`
    - `init` with empty storage produces empty list
    - Edit with whitespace-only text is rejected
    - Delete with unknown id is a no-op
    - _Requirements: 3.2, 3.4, 4.6_

- [x] 7. Implement QuickLinks
  - [x] 7.1 Write `QuickLinks` in `js/app.js` with `init(elements)`, `addLink(url, name)`, `deleteLink(id)`, `_save()`, `_render()`, and `_nextId()` methods
    - `init` loads from `StorageUtil.get("pd_links")` (defaults to `[]`) and calls `_render()`
    - `addLink` rejects empty/whitespace-only `url` or `name`; appends `{id, name, url, createdAt}`; calls `_save()` and `_render()`
    - `deleteLink` filters out the link by id; calls `_save()` and `_render()`
    - `_render()` outputs links in creation order; each link opens its URL in a new tab via `window.open`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.1, 6.2, 6.3, 6.4_
  - [ ]* 7.2 Write property test P14 in `tests/property/quicklinks.prop.test.js`
    - **Property 14: Adding a valid link grows the list and persists it**
    - **Validates: Requirements 5.1, 6.1**
  - [ ]* 7.3 Write property test P15 in `tests/property/quicklinks.prop.test.js`
    - **Property 15: Empty URL or name is rejected**
    - **Validates: Requirements 5.2**
  - [ ]* 7.4 Write property test P16 in `tests/property/quicklinks.prop.test.js`
    - **Property 16: Deleting a link removes it from the list and persists**
    - **Validates: Requirements 5.4, 6.2**
  - [ ]* 7.5 Write property test P17 in `tests/property/quicklinks.prop.test.js`
    - **Property 17: Links are stored and loaded in creation order**
    - **Validates: Requirements 5.5**
  - [ ]* 7.6 Write property test P18 in `tests/property/quicklinks.prop.test.js`
    - **Property 18: Link list round-trips through localStorage**
    - **Validates: Requirements 6.3, 6.4**
  - [ ]* 7.7 Write unit tests for `QuickLinks` in `tests/unit/quicklinks.test.js`
    - `init` with empty storage produces empty list
    - Link click calls `window.open` with correct URL and `'_blank'`
    - Delete with unknown id is a no-op
    - _Requirements: 5.3, 6.4_

- [x] 8. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Build index.html and wire up the App bootstrap
  - [x] 9.1 Write `index.html` with semantic markup for all four widgets
    - Include DOM elements referenced by each widget's `init(elements)` call
    - Link `css/styles.css` and `js/app.js` (deferred)
    - _Requirements: 7.4, 9.1_
  - [x] 9.2 Write the `App` bootstrap in `js/app.js`
    - On `DOMContentLoaded`, query all required DOM elements and call `init` on each widget
    - Start the shared 1 000 ms interval for `FocusTimer._tick()`
    - _Requirements: 7.1, 9.3_

- [x] 10. Implement CSS layout and visual styles
  - Write `css/styles.css` with a responsive grid layout
  - Support viewport widths 320 px – 1 920 px using CSS Grid or Flexbox with media queries
  - Style interactive elements with hover and focus states
  - Visually distinguish completed tasks (e.g. strikethrough + muted colour)
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [x] 11. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check with a minimum of 100 iterations each
- Unit tests cover specific examples, edge cases, and integration points
- Timer state is intentionally not persisted — it resets to 25:00 on every page load
