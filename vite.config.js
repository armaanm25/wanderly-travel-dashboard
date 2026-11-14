import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // API keys live on the Express server, so the browser only ever calls /api.
  envPrefix: 'WANDERLY_PUBLIC_',
  server: {
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
})
