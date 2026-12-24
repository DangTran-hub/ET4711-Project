import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    proxy: mode === 'chat' ? {} : {
      '/api/v1': process.env.API_PROXY_TARGET || 'http://127.0.0.1:3000',
    },
  },
}))
