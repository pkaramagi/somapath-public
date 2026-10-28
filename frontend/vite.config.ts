import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: {
    host: '127.0.0.1', port: Number(process.env.VITE_PORT ?? 5173), strictPort: true,
    proxy: { '/api': { target: `http://127.0.0.1:${process.env.VITE_BACKEND_PORT ?? 3001}`, changeOrigin: true } },
  },
})
