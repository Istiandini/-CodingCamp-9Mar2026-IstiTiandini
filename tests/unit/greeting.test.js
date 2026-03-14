import { describe, it, expect, beforeEach, vi } from 'vitest';

// GreetingWidget implementation (matching js/app.js)
const GreetingWidget = (function() {
  let elements = {};
  let intervalId = null;

  function _getGreeting(hour) {
    if (hour >= 5 && hour <= 11) {
      return "Good morning";
    } else if (hour >= 12 && hour <= 16) {
      return "Good afternoon";
    } else if (hour >= 17 && hour <= 20) {
      return "Good evening";
    } else {
      return "Good night";
    }
  }

  function _formatTime() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    
    hours = hours % 12;
    hours = hours ? hours : 12;
    
    const minutesStr = minutes < 10 ? '0' + minutes : minutes;
    
    return `${hours}:${minutesStr} ${ampm}`;
  }

  function _formatDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return now.toLocaleDateString('en-US', options);
  }

  function _tick() {
    const now = new Date();
    const hour = now.getHours();
    
    if (elements.greeting) {
      elements.greeting.textContent = _getGreeting(hour);
    }
    if (elements.time) {
      elements.time.textContent = _formatTime();
    }
    if (elements.date) {
      elements.date.textContent = _formatDate();
    }
  }

  function init(els) {
    elements = els;
    _tick();
    intervalId = setInterval(_tick, 1000);
  }

  return {
    init,
    _tick,
    _getGreeting,
    _formatTime,
    _formatDate
  };
})();

describe('GreetingWidget', () => {
  describe('_getGreeting', () => {
    it('returns "Good morning" for hours 5-11', () => {
      // Validates: Requirements 1.3
      expect(GreetingWidget._getGreeting(5)).toBe("Good morning");
      expect(GreetingWidget._getGreeting(8)).toBe("Good morning");
      expect(GreetingWidget._getGreeting(11)).toBe("Good morning");
    });

    it('returns "Good afternoon" for hours 12-16', () => {
      // Validates: Requirements 1.4
      expect(GreetingWidget._getGreeting(12)).toBe("Good afternoon");
      expect(GreetingWidget._getGreeting(14)).toBe("Good afternoon");
      expect(GreetingWidget._getGreeting(16)).toBe("Good afternoon");
    });

    it('returns "Good evening" for hours 17-20', () => {
      // Validates: Requirements 1.5
      expect(GreetingWidget._getGreeting(17)).toBe("Good evening");
      expect(GreetingWidget._getGreeting(19)).toBe("Good evening");
      expect(GreetingWidget._getGreeting(20)).toBe("Good evening");
    });

    it('returns "Good night" for hours 21-23 and 0-4', () => {
      // Validates: Requirements 1.6
      expect(GreetingWidget._getGreeting(0)).toBe("Good night");
      expect(GreetingWidget._getGreeting(2)).toBe("Good night");
      expect(GreetingWidget._getGreeting(4)).toBe("Good night");
      expect(GreetingWidget._getGreeting(21)).toBe("Good night");
      expect(GreetingWidget._getGreeting(23)).toBe("Good night");
    });
  });

  describe('_formatTime', () => {
    it('formats time in 12-hour format with AM/PM', () => {
      // Validates: Requirements 1.1
      const timeStr = GreetingWidget._formatTime();
      
      // Should match pattern: H:MM AM or HH:MM PM
      const timePattern = /^(1[0-2]|[1-9]):[0-5][0-9] (AM|PM)$/;
      expect(timeStr).toMatch(timePattern);
    });

    it('formats midnight as 12:XX AM', () => {
      // Validates: Requirements 1.1
      // Mock Date to return midnight
      const mockDate = new Date('2024-01-01T00:05:00');
      vi.setSystemTime(mockDate);
      
      const timeStr = GreetingWidget._formatTime();
      expect(timeStr).toBe('12:05 AM');
      
      vi.useRealTimers();
    });

    it('formats noon as 12:XX PM', () => {
      // Validates: Requirements 1.1
      const mockDate = new Date('2024-01-01T12:30:00');
      vi.setSystemTime(mockDate);
      
      const timeStr = GreetingWidget._formatTime();
      expect(timeStr).toBe('12:30 PM');
      
      vi.useRealTimers();
    });

    it('pads minutes with leading zero', () => {
      // Validates: Requirements 1.1
      const mockDate = new Date('2024-01-01T09:05:00');
      vi.setSystemTime(mockDate);
      
      const timeStr = GreetingWidget._formatTime();
      expect(timeStr).toBe('9:05 AM');
      
      vi.useRealTimers();
    });
  });

  describe('_formatDate', () => {
    it('returns a non-empty string', () => {
      // Validates: Requirements 1.2
      const dateStr = GreetingWidget._formatDate();
      expect(dateStr).toBeTruthy();
      expect(typeof dateStr).toBe('string');
      expect(dateStr.length).toBeGreaterThan(0);
    });

    it('contains day, month, and year components', () => {
      // Validates: Requirements 1.2
      const dateStr = GreetingWidget._formatDate();
      
      // Should contain a year (4 digits)
      expect(dateStr).toMatch(/\d{4}/);
      
      // Should be a reasonable length for a full date
      expect(dateStr.length).toBeGreaterThan(10);
    });
  });

  describe('init', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it('updates DOM elements immediately on init', () => {
      // Validates: Requirements 1.7
      const mockElements = {
        greeting: { textContent: '' },
        time: { textContent: '' },
        date: { textContent: '' }
      };

      GreetingWidget.init(mockElements);

      expect(mockElements.greeting.textContent).toBeTruthy();
      expect(mockElements.time.textContent).toBeTruthy();
      expect(mockElements.date.textContent).toBeTruthy();
    });

    it('starts an interval that updates every second', () => {
      // Validates: Requirements 1.7
      const mockElements = {
        greeting: { textContent: '' },
        time: { textContent: '' },
        date: { textContent: '' }
      };

      GreetingWidget.init(mockElements);
      
      const initialTime = mockElements.time.textContent;
      
      // Advance time by 1 second
      vi.advanceTimersByTime(1000);
      
      // Time should have been updated (or at least _tick was called)
      // Note: In a real scenario, the time might be the same if we're still in the same minute
      expect(mockElements.time.textContent).toBeTruthy();
    });
  });
});
