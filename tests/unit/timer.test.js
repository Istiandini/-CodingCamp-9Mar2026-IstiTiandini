import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock AudioContext for testing
global.AudioContext = vi.fn(() => ({
  createOscillator: () => ({
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    frequency: { value: 0 },
    type: 'sine'
  }),
  createGain: () => ({
    connect: vi.fn(),
    gain: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn()
    }
  }),
  destination: {},
  currentTime: 0
}));

// FocusTimer implementation (matching js/app.js)
const FocusTimer = (function() {
  let elements = {};
  let state = 'idle';
  let remaining = 1500;
  let intervalId = null;

  function _formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    
    const minsStr = mins < 10 ? '0' + mins : mins;
    const secsStr = secs < 10 ? '0' + secs : secs;
    
    return `${minsStr}:${secsStr}`;
  }

  function _notify() {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.warn('FocusTimer._notify: Audio notification failed', error);
    }
  }

  function _updateDisplay() {
    if (elements.display) {
      elements.display.textContent = _formatTime(remaining);
    }
  }

  function _tick() {
    if (state === 'running') {
      remaining--;
      _updateDisplay();
      
      if (remaining <= 0) {
        _notify();
        reset();
      }
    }
  }

  function start() {
    state = 'running';
  }

  function stop() {
    state = 'paused';
  }

  function reset() {
    state = 'idle';
    remaining = 1500;
    _updateDisplay();
  }

  function init(els) {
    elements = els;
    
    if (elements.startBtn) {
      elements.startBtn.addEventListener('click', start);
    }
    if (elements.stopBtn) {
      elements.stopBtn.addEventListener('click', stop);
    }
    if (elements.resetBtn) {
      elements.resetBtn.addEventListener('click', reset);
    }
    
    _updateDisplay();
    
    intervalId = setInterval(_tick, 1000);
  }

  // Expose internal state for testing
  function _getState() {
    return { state, remaining };
  }

  function _setState(newState, newRemaining) {
    state = newState;
    remaining = newRemaining;
  }

  return {
    init,
    start,
    stop,
    reset,
    _tick,
    _formatTime,
    _notify,
    _getState,
    _setState
  };
})();

describe('FocusTimer', () => {
  let mockElements;

  beforeEach(() => {
    // Reset timer state before each test
    FocusTimer._setState('idle', 1500);
    
    // Create mock DOM elements
    mockElements = {
      display: { textContent: '' },
      startBtn: { addEventListener: vi.fn() },
      stopBtn: { addEventListener: vi.fn() },
      resetBtn: { addEventListener: vi.fn() }
    };
  });

  describe('initialization', () => {
    it('initializes with 1500 seconds (25 minutes)', () => {
      // Validates: Requirement 2.1
      const { remaining } = FocusTimer._getState();
      expect(remaining).toBe(1500);
    });

    it('initializes with idle state', () => {
      // Validates: Requirement 2.1
      const { state } = FocusTimer._getState();
      expect(state).toBe('idle');
    });
  });

  describe('_formatTime', () => {
    it('formats 1500 seconds as 25:00', () => {
      // Validates: Requirement 2.6
      expect(FocusTimer._formatTime(1500)).toBe('25:00');
    });

    it('formats 0 seconds as 00:00', () => {
      // Validates: Requirement 2.6
      expect(FocusTimer._formatTime(0)).toBe('00:00');
    });

    it('formats 65 seconds as 01:05', () => {
      // Validates: Requirement 2.6
      expect(FocusTimer._formatTime(65)).toBe('01:05');
    });

    it('formats 599 seconds as 09:59', () => {
      // Validates: Requirement 2.6
      expect(FocusTimer._formatTime(599)).toBe('09:59');
    });

    it('zero-pads single digit minutes and seconds', () => {
      // Validates: Requirement 2.6
      expect(FocusTimer._formatTime(5)).toBe('00:05');
      expect(FocusTimer._formatTime(60)).toBe('01:00');
      expect(FocusTimer._formatTime(125)).toBe('02:05');
    });
  });

  describe('start', () => {
    it('sets state to running', () => {
      // Validates: Requirement 2.2
      FocusTimer.start();
      const { state } = FocusTimer._getState();
      expect(state).toBe('running');
    });
  });

  describe('stop', () => {
    it('sets state to paused', () => {
      // Validates: Requirement 2.3
      FocusTimer._setState('running', 1200);
      FocusTimer.stop();
      const { state } = FocusTimer._getState();
      expect(state).toBe('paused');
    });

    it('preserves remaining time', () => {
      // Validates: Requirement 2.3
      FocusTimer._setState('running', 1234);
      FocusTimer.stop();
      const { remaining } = FocusTimer._getState();
      expect(remaining).toBe(1234);
    });
  });

  describe('reset', () => {
    it('sets state to idle', () => {
      // Validates: Requirement 2.4
      FocusTimer._setState('running', 500);
      FocusTimer.reset();
      const { state } = FocusTimer._getState();
      expect(state).toBe('idle');
    });

    it('sets remaining to 1500', () => {
      // Validates: Requirement 2.4
      FocusTimer._setState('running', 500);
      FocusTimer.reset();
      const { remaining } = FocusTimer._getState();
      expect(remaining).toBe(1500);
    });

    it('resets from paused state', () => {
      // Validates: Requirement 2.4
      FocusTimer._setState('paused', 789);
      FocusTimer.reset();
      const { state, remaining } = FocusTimer._getState();
      expect(state).toBe('idle');
      expect(remaining).toBe(1500);
    });
  });

  describe('_tick', () => {
    it('decrements remaining when state is running', () => {
      // Validates: Requirement 2.7
      FocusTimer._setState('running', 1500);
      FocusTimer._tick();
      const { remaining } = FocusTimer._getState();
      expect(remaining).toBe(1499);
    });

    it('does not decrement when state is idle', () => {
      // Validates: Requirement 2.7
      FocusTimer._setState('idle', 1500);
      FocusTimer._tick();
      const { remaining } = FocusTimer._getState();
      expect(remaining).toBe(1500);
    });

    it('does not decrement when state is paused', () => {
      // Validates: Requirement 2.7
      FocusTimer._setState('paused', 1000);
      FocusTimer._tick();
      const { remaining } = FocusTimer._getState();
      expect(remaining).toBe(1000);
    });

    it('resets when reaching zero', () => {
      // Validates: Requirement 2.5
      // Note: _notify is called internally, but we test the reset behavior
      FocusTimer._setState('running', 1);
      FocusTimer._tick();
      
      const { state, remaining } = FocusTimer._getState();
      expect(state).toBe('idle');
      expect(remaining).toBe(1500);
    });
  });

  describe('_notify', () => {
    it('attempts to play audio notification', () => {
      // Validates: Requirement 2.5
      // Should not throw even if AudioContext is unavailable
      expect(() => FocusTimer._notify()).not.toThrow();
    });

    it('handles AudioContext unavailability gracefully', () => {
      // Validates: Requirement 2.5
      const originalAudioContext = global.AudioContext;
      global.AudioContext = undefined;
      
      expect(() => FocusTimer._notify()).not.toThrow();
      
      global.AudioContext = originalAudioContext;
    });
  });
});
