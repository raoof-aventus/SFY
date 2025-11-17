import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.PORT) || 5173;

  return {
    plugins: [react()],
    server: {
      port,
    },
    optimizeDeps: {
      exclude: ['lucide-react'],
    },
  };
});
