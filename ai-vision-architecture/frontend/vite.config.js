import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    host: true,
    allowedHosts: ['pastiest-unsuperlatively-luvenia.ngrok-free.dev'],   // ✅ simplest + avoids ngrok issues

    // Ngrok free tier blocks WebSocket handshakes with a warning screen.
    // Disabling HMR stops the console spam. You'll just need to manually refresh when editing.
    hmr: false,

    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/ai-api': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/ai-api/, ''),
      },
    },
  },
})
