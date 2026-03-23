import '@testing-library/jest-dom';
import { beforeAll, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Ensure jsdom environment is properly initialized
beforeAll(() => {
  // Verify DOM is available
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('jsdom environment not properly initialized');
  }
});

// Cleanup after each test
afterEach(() => {
  cleanup();
});
