import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
const file = (path: string) => fileURLToPath(new URL(path, import.meta.url))
export default defineConfig({
  root: file('.'),
  server: { port: 5174, strictPort: true },
  build: {
    outDir: file('../../dist-genesis'),
    emptyOutDir: true,
    rollupOptions: {
      input: { game: file('./index.html'), lab: file('./lab/index.html') },
      output: { manualChunks: { phaser: ['phaser'] } },
    },
  },
})
