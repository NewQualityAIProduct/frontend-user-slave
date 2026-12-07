import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const HOST_ORIGIN = 'http://localhost:5173'
const DEV_PORT = 5177

const cors = {
  origin: HOST_ORIGIN,
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: DEV_PORT,
    strictPort: true,
    origin: `http://localhost:${DEV_PORT}`,
    cors,
  },
  preview: {
    port: DEV_PORT,
    strictPort: true,
    cors,
  },
})
