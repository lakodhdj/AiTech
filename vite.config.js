import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const localHost = '127.0.0.1'
const apiPort = Number(process.env.PORT || 3001)

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    proxy: {
      '/api': {
        target: `http://${localHost}:${apiPort}`,
        changeOrigin: true,
      },
    },
    hmr: {
      host: localHost,
      clientPort: 5173,
    },
  },
})
