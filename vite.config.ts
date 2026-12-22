import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 45217,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 45217,
    strictPort: true,
  },
})
