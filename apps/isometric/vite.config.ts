import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
const file = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// Only share the two icons with the alpha public directory. Never publish its SW or profile UI.
function notices(): Plugin {
  const deps = [
    'phaser',
    'eventemitter3',
    'zod',
    '@fontsource/alegreya',
    '@fontsource/nunito-sans',
    '@fontsource/cinzel',
  ]
  const text = deps
    .map(
      (dep) =>
        `${dep}\n${readFileSync(file(`../../node_modules/${dep}/LICENSE${dep === 'phaser' ? '.md' : ''}`), 'utf8')}`,
    )
    .join('\n\n')
  const files = new Map<string, Buffer | string>([['NOTICE.txt', text]])
  for (const size of [192, 512]) {
    const name = `icon-${size}.png`
    files.set(name, readFileSync(file(`../../public/${name}`)))
  }
  return {
    name: 'genesis-notices',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const name = request.url?.slice(1).split('?')[0] ?? ''
        const value = files.get(name)
        if (!value) return next()
        response.setHeader(
          'Content-Type',
          typeof value === 'string' ? 'text/plain; charset=utf-8' : 'image/png',
        )
        response.end(value)
      })
    },
    generateBundle() {
      for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}
export default defineConfig({
  root: file('.'),
  plugins: [notices()],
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
