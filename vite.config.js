import {defineConfig} from 'vite'
import {resolve} from 'path'
// base './' keeps every URL relative, so the build works under /apex-gt/ on GitHub Pages.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {input: {index: resolve(__dirname, 'index.html'), lab: resolve(__dirname, 'lab.html'), drive: resolve(__dirname, 'drive.html')}}
  },
  server: {host: '127.0.0.1', port: 5173}
})
