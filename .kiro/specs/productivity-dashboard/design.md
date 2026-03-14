# Design Document: Productivity Dashboard

## Overview

The Productivity Dashboard is a zero-dependency, single-page web application built with plain HTML5, CSS3, and ES2015+ JavaScript. It delivers four widgets — a greeting/clock, a Pomodoro-style focus timer, a to-do list, and a quick-links panel — all within three files (`index.html`, `css/styles.css`, `js/app.js`). All state is persisted to the browser's `localStorage`; there is no backend, no build step, and no external libraries.

The design prioritises simplicity: one module per widget, a shared storage utility, and a thin bootstrap function that wires everything together on `DOMContentLoaded`.

---

## Architecture

The application follows a **component-per-widget** architecture inside a single JavaScript file. Each widget is an immediately-invoked factory function that returns a public API. A lightweight `Storage` utility wraps `localStorage`. A top-level `App` object bootstraps all widgets and owns the global `setInterval` ticks.

```mermaid
graph TD
    HTML[index.html] --> CSS[css/styles.css]
    HTML --> JS[js/app.js]

    subgraph app.js
        App[App bootstrap] --> Greeting[GreetingWidget]
        App --> Timer[FocusTimer]
        App --> Tasks[TaskList]
        App --> Links[QuickLinks]
        Tasks --> Storage[StorageUtil]
        Links --> Storage
    end
```

### Tick Architecture

Two `setInterval` loops run independently:

| Interval | Owner | Purpose |
|---|---|---|
| 1 000 ms | `GreetingWidget` | Update clock display |
| 1 000 ms | `FocusTimer` | Decrement countdown when running |

Both are started on page load and never cleared (the timer interval is a no-op when `timerState !== 'running'`).

---

## Components and Interfaces

### StorageUtil

Thin wrapper around `localStorage` that serialises/deserialises JSON.

```js
StorageUtil = {
  get(key)        // → parsed value | null
  set(key, value) // → void  (JSON.stringify)
}
```

Storage keys:
- `"pd_tasks"` — array of Task objects
- `"pd_links"` — array of Link objects

### GreetingWidget

Reads the system clock every second and updates the DOM.

```js
GreetingWidget = {
  init(elements)  // binds DOM refs, starts interval
  // private: _tick(), _getGreeting(hour)
}
```

Greeting rules (hour in 24-hour):

| Hour range | Message |
|---|---|
| 5 – 11 | Good morning |
| 12 – 16 | Good afternoon |
| 17 – 20 | Good evening |
| 21 – 23, 0 – 4 | Good night |

### FocusTimer

Manages a 25-minute countdown with three controls.

```js
FocusTimer = {
  init(elements)   // binds DOM refs, wires button events
  start()          // sets state → 'running'
  stop()           // sets state → 'paused'
  reset()          // sets state → 'idle', remaining → 1500
  // private: _tick(), _formatTime(seconds), _notify()
}
```

State machine:

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> running : start()
    running --> paused : stop()
    paused --> running : start()
    running --> idle : reset()
    paused --> idle : reset()
    running --> idle : reaches zero (notify)
```

`_notify()` plays a short beep via the Web Audio API (`AudioContext` + `OscillatorNode`) — no external audio file required.

### TaskList

Manages an ordered array of Task objects and syncs to `localStorage` after every mutation.

```js
TaskList = {
  init(elements)              // loads from storage, renders
  addTask(text)               // creates Task, saves, renders
  deleteTask(id)              // removes Task, saves, renders
  editTask(id, newText)       // updates text, saves, renders
  toggleComplete(id)          // flips done flag, saves, renders
  // private: _save(), _render(), _nextId()
}
```

### QuickLinks

Manages an ordered array of Link objects and syncs to `localStorage` after every mutation.

```js
QuickLinks = {
  init(elements)              // loads from storage, renders
  addLink(url, name)          // creates Link, saves, renders
  deleteLink(id)              // removes Link, saves, renders
  // private: _save(), _render(), _nextId()
}
```

---

## Data Models

### Task

```js
{
  id:        number,   // auto-increment integer, unique within session + storage
  text:      string,   // non-empty task description
  done:      boolean,  // completion status
  createdAt: number    // Date.now() timestamp
}
```

Tasks are stored as a JSON array under key `"pd_tasks"`. Order in the array equals creation order (newest last).

### Link

```js
{
  id:        number,   // auto-increment integer
  name:      string,   // user-defined display label (non-empty)
  url:       string,   // user-supplied URL (non-empty)
  createdAt: number    // Date.now() timestamp
}
```

Links are stored as a JSON array under key `"pd_links"`. Order in the array equals creation order.

### TimerState (in-memory only)

```js
{
  state:     'idle' | 'running' | 'paused',
  remaining: number   // seconds, 0–1500
}
```

Timer state is intentionally not persisted — the timer resets to 25:00 on every page load.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Time format is always 12-hour with AM/PM

*For any* timestamp, the formatted time string produced by `GreetingWidget._formatTime()` must match the pattern `H:MM AM` or `H:MM PM` (hour 1–12, two-digit minutes, AM/PM suffix).

**Validates: Requirements 1.1**

---

### Property 2: Date string is always non-empty and contains day/month/year components

*For any* `Date` object, the formatted date string produced by `GreetingWidget._formatDate()` must be a non-empty string containing recognisable numeric or named month/day/year components.

**Validates: Requirements 1.2**

---

### Property 3: Greeting is correct for every hour of the day

*For any* integer hour in [0, 23], `GreetingWidget._getGreeting(hour)` must return exactly:
- `"Good morning"` for hours 5–11
- `"Good afternoon"` for hours 12–16
- `"Good evening"` for hours 17–20
- `"Good night"` for hours 0–4 and 21–23

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Timer format is always MM:SS

*For any* integer number of seconds in [0, 1500], `FocusTimer._formatTime(seconds)` must return a string matching the pattern `MM:SS` where MM is zero-padded minutes and SS is zero-padded seconds.

**Validates: Requirements 2.6**

---

### Property 5: Reset always returns timer to initial state

*For any* timer state (`idle`, `running`, or `paused`) and any remaining time value, calling `FocusTimer.reset()` must set `remaining` to 1500 and `state` to `'idle'`.

**Validates: Requirements 2.4**

---

### Property 6: Stop preserves remaining time

*For any* running timer with remaining time `r`, calling `FocusTimer.stop()` must set `state` to `'paused'` and leave `remaining` equal to `r`.

**Validates: Requirements 2.3**

---

### Property 7: Adding a valid task grows the list and persists it

*For any* task list state and any non-empty, non-whitespace string `text`, calling `TaskList.addTask(text)` must increase the list length by exactly one, and the new task's text must equal `text`. After the call, `localStorage["pd_tasks"]` must contain the updated list including the new task.

**Validates: Requirements 3.1, 4.1**

---

### Property 8: Whitespace-only task text is rejected

*For any* string composed entirely of whitespace characters (including the empty string), calling `TaskList.addTask(text)` must leave the task list unchanged and must not write a new task to `localStorage`.

**Validates: Requirements 3.2**

---

### Property 9: Deleting a task removes it from the list and persists

*For any* task list containing a task with id `i`, calling `TaskList.deleteTask(i)` must result in no task with id `i` remaining in the list, and `localStorage["pd_tasks"]` must reflect the deletion.

**Validates: Requirements 3.3, 4.3**

---

### Property 10: Editing a task updates its text and persists

*For any* task with id `i` and any non-empty string `newText`, calling `TaskList.editTask(i, newText)` must update that task's `text` field to `newText` without changing any other task, and `localStorage["pd_tasks"]` must reflect the change.

**Validates: Requirements 3.4, 4.2**

---

### Property 11: Toggling completion flips the done flag and persists; double-toggle is identity

*For any* task with id `i` and current `done` value `d`, calling `TaskList.toggleComplete(i)` must set `done` to `!d`. Calling it twice must restore `done` to `d`. After each call, `localStorage["pd_tasks"]` must reflect the current state.

**Validates: Requirements 3.5, 4.4**

---

### Property 12: Tasks are stored and loaded in creation order

*For any* sequence of task additions, the order of tasks returned by `TaskList` (and stored in `localStorage`) must match insertion order (ascending `createdAt`).

**Validates: Requirements 3.6**

---

### Property 13: Task list round-trips through localStorage

*For any* array of Task objects written to `localStorage["pd_tasks"]`, calling `TaskList.init()` must produce an internal list equal to the stored array (same ids, texts, done flags, and order).

**Validates: Requirements 4.5, 4.6 (edge-case: empty array)**

---

### Property 14: Adding a valid link grows the list and persists it

*For any* links state and any non-empty `url` and `name`, calling `QuickLinks.addLink(url, name)` must increase the list length by exactly one, and the new link must have the supplied `url` and `name`. `localStorage["pd_links"]` must contain the updated list.

**Validates: Requirements 5.1, 6.1**

---

### Property 15: Empty URL or name is rejected

*For any* combination where `url` or `name` (or both) is empty or whitespace-only, calling `QuickLinks.addLink(url, name)` must leave the links list unchanged and must not write a new link to `localStorage`.

**Validates: Requirements 5.2**

---

### Property 16: Deleting a link removes it from the list and persists

*For any* links list containing a link with id `i`, calling `QuickLinks.deleteLink(i)` must result in no link with id `i` remaining, and `localStorage["pd_links"]` must reflect the deletion.

**Validates: Requirements 5.4, 6.2**

---

### Property 17: Links are stored and loaded in creation order

*For any* sequence of link additions, the order of links in the list must match insertion order (ascending `createdAt`).

**Validates: Requirements 5.5**

---

### Property 18: Link list round-trips through localStorage

*For any* array of Link objects written to `localStorage["pd_links"]`, calling `QuickLinks.init()` must produce an internal list equal to the stored array.

**Validates: Requirements 6.3, 6.4 (edge-case: empty array)**

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` unavailable (private browsing, quota exceeded) | Wrap all `StorageUtil` calls in `try/catch`; log a warning; the widget continues to function in-memory for the session |
| `JSON.parse` fails on stored data (corrupted) | Catch the error in `StorageUtil.get()`; return `null`; the widget initialises with an empty list |
| `AudioContext` unavailable or blocked | Wrap `FocusTimer._notify()` in `try/catch`; silently skip the beep; the timer still reaches zero and resets |
| `addTask` / `addLink` called with invalid input | Return early without mutating state or writing to storage; no error is thrown to the caller |
| `deleteTask` / `deleteLink` called with unknown id | Filter produces the same array; no-op; storage is written (idempotent) |
| `editTask` called with whitespace-only text | Treat as invalid; reject the edit; leave the task unchanged |

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:

- **Unit tests** cover specific examples, integration points, and edge cases (e.g. empty storage on first load, timer reaching exactly zero).
- **Property-based tests** verify universal correctness across randomly generated inputs (e.g. any valid task text, any hour value, any second count).

### Property-Based Testing Library

Use **[fast-check](https://github.com/dubzzz/fast-check)** (MIT licence, no runtime dependency — dev-only). Each property test must run a minimum of **100 iterations**.

Each test must include a comment tag in the format:

```
// Feature: productivity-dashboard, Property N: <property text>
```

### Unit Test Coverage

Focus unit tests on:
- Timer initialises to 1500 seconds (Req 2.1)
- Timer emits notification callback when reaching zero (Req 2.5)
- `StorageUtil.get()` returns `null` when key is absent (Req 4.6, 6.4)
- `StorageUtil.get()` returns `null` on corrupted JSON
- `TaskList.init()` with empty storage produces empty list (Req 4.6)
- `QuickLinks.init()` with empty storage produces empty list (Req 6.4)
- Link click opens URL in new tab (Req 5.3) — verify `window.open` is called with correct args

### Property Test Mapping

| Property | Test description | fast-check arbitraries |
|---|---|---|
| P1 | Time format is 12-hour with AM/PM | `fc.integer({min:0, max:86399})` (seconds since midnight) |
| P2 | Date string is non-empty with components | `fc.date()` |
| P3 | Greeting correct for every hour | `fc.integer({min:0, max:23})` |
| P4 | Timer format is MM:SS | `fc.integer({min:0, max:1500})` |
| P5 | Reset always returns to initial state | `fc.constantFrom('idle','running','paused')`, `fc.integer({min:0,max:1500})` |
| P6 | Stop preserves remaining | `fc.integer({min:1, max:1500})` |
| P7 | Valid task add grows list and persists | `fc.string({minLength:1}).filter(s => s.trim().length > 0)` |
| P8 | Whitespace task rejected | `fc.stringOf(fc.constantFrom(' ','\t','\n'))` |
| P9 | Delete removes task and persists | `fc.array(taskArb, {minLength:1})` |
| P10 | Edit updates text and persists | `fc.array(taskArb, {minLength:1})`, `fc.string({minLength:1})` |
| P11 | Toggle flips done; double-toggle is identity | `fc.array(taskArb, {minLength:1})` |
| P12 | Tasks in creation order | `fc.array(fc.string({minLength:1}), {minLength:2})` |
| P13 | Task list round-trips localStorage | `fc.array(taskArb)` |
| P14 | Valid link add grows list and persists | `fc.string({minLength:1})` × 2 |
| P15 | Empty URL or name rejected | `fc.oneof(fc.constant(''), fc.stringOf(fc.constant(' ')))` |
| P16 | Delete link removes and persists | `fc.array(linkArb, {minLength:1})` |
| P17 | Links in creation order | `fc.array(linkArb, {minLength:2})` |
| P18 | Link list round-trips localStorage | `fc.array(linkArb)` |

### Test File Structure

```
tests/
  unit/
    storage.test.js
    greeting.test.js
    timer.test.js
    tasklist.test.js
    quicklinks.test.js
  property/
    greeting.prop.test.js
    timer.prop.test.js
    tasklist.prop.test.js
    quicklinks.prop.test.js
```

Tests run with a standard test runner (e.g. Vitest or Jest) — no build step required for the application itself.
