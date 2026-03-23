import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    // Ensure jsdom is properly configured
    environmentOptions: {
      jsdom: {
        resources: 'usable',
      },
    },
  },
});
