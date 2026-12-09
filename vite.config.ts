import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('/node_modules/')) return;
          const packagePath = id.split('/node_modules/')[1] ?? '';
          const packageName = packagePath.startsWith('@')
            ? packagePath.split('/').slice(0, 2).join('/')
            : packagePath.split('/')[0];
          if (['react', 'react-dom', 'scheduler'].includes(packageName)) return 'react-vendor';
          if (['react-router', 'react-router-dom'].includes(packageName)) return 'router';
          if (packageName.startsWith('@radix-ui/')) return 'radix';
          if (['motion', 'framer-motion'].includes(packageName)) return 'motion';
          if (packageName === 'zustand') return 'state';
          if (packageName === 'lucide-react') return 'icons';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
