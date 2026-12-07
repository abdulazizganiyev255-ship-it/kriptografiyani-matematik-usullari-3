import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  // Let Rollup preserve dynamic import boundaries. A forced charts chunk
  // included shared React dependencies and was preloaded on the check page.
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/katex/')) return 'math'
        },
      },
    },
  },
})
