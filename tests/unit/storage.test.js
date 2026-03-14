import { describe, it, expect, beforeEach } from 'vitest';

// Create a mock localStorage
const createLocalStorageMock = () => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = value; },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
    get length() { return Object.keys(store).length; },
    key: (index) => Object.keys(store)[index] || null
  };
};

// Set up global localStorage mock
global.localStorage = createLocalStorageMock();

// StorageUtil implementation (matching js/app.js)
const StorageUtil = {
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

  set(key, value) {
    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
    } catch (error) {
      console.warn(`StorageUtil.set: Failed to store data for key "${key}"`, error);
    }
  }
};

describe('StorageUtil', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  describe('get', () => {
    it('returns null when key is absent', () => {
      // Validates: Requirements 4.6, 6.4
      const result = StorageUtil.get('nonexistent_key');
      expect(result).toBeNull();
    });

    it('returns null on corrupted JSON', () => {
      // Validates: Requirements 4.6, 6.4
      // Manually set corrupted JSON in localStorage
      localStorage.setItem('corrupted_key', '{invalid json}');
      const result = StorageUtil.get('corrupted_key');
      expect(result).toBeNull();
    });
  });

  describe('set and get', () => {
    it('round-trips a value correctly', () => {
      // Validates: Requirements 4.6, 6.4
      const testData = { tasks: ['task1', 'task2'], count: 2 };
      StorageUtil.set('test_key', testData);
      const result = StorageUtil.get('test_key');
      expect(result).toEqual(testData);
    });

    it('round-trips arrays correctly', () => {
      // Validates: Requirements 4.6, 6.4
      const testArray = [1, 2, 3, 'test'];
      StorageUtil.set('array_key', testArray);
      const result = StorageUtil.get('array_key');
      expect(result).toEqual(testArray);
    });

    it('round-trips strings correctly', () => {
      // Validates: Requirements 4.6, 6.4
      const testString = 'hello world';
      StorageUtil.set('string_key', testString);
      const result = StorageUtil.get('string_key');
      expect(result).toBe(testString);
    });
  });
});
