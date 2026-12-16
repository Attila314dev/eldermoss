import { expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import ts from 'typescript'

it('keeps graphics, persistence and host APIs outside the domain and simulation', () => {
  for (const layer of ['core/src', 'simulation']) {
    const root = resolve('packages', layer)
    const allowed = layer === 'core/src' ? ['zod'] : ['@eldermoss/core']
    for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
      if (!file.endsWith('.ts') || file.endsWith('.test.ts')) continue
      const path = resolve(root, file)
      const source = readFileSync(path, 'utf8')
      for (const dep of ts.preProcessFile(source, true, true).importedFiles) {
        if (allowed.includes(dep.fileName)) continue
        if (layer === 'simulation' && /^\.\.\/content\/[\w.-]+\.json$/.test(dep.fileName)) continue
        expect(dep.fileName, path).toMatch(/^\.\.?\//)
        expect(relative(root, resolve(path, '..', dep.fileName)), path).not.toMatch(/^\.\./)
      }
      const forbidden = new Set([
        'window',
        'document',
        'indexedDB',
        'localStorage',
        'Phaser',
        'HTMLCanvasElement',
      ])
      const visit = (node: ts.Node) => {
        if (ts.isIdentifier(node) && forbidden.has(node.text)) throw Error(`${path} uses ${node.text}`)
        ts.forEachChild(node, visit)
      }
      visit(ts.createSourceFile(path, source, ts.ScriptTarget.Latest))
    }
  }
})
