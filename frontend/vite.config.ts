import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), react()],
  // Bound to loopback by default. `npm run dev:lan` passes --host 0.0.0.0 so phones on the same Wi-Fi can open the app;
  // the backend stays on loopback and is reached only through this proxy.
  test: { maxWorkers: 2, testTimeout: 30_000 },
  server: {
    host: '127.0.0.1', port: Number(process.env.VITE_PORT ?? 5173), strictPort: true,
    proxy: { '/api': { target: `http://127.0.0.1:${process.env.VITE_BACKEND_PORT ?? 3001}`, changeOrigin: true } },
  },
})
