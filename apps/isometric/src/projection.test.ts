import { expect, it } from 'vitest'
import { map } from '../../../packages/simulation/index.ts'
import { project, tileAt } from './projection.ts'
it('maps each isometric tile and its interior back to the same neutral cell', () => {
  for (let x = 0; x < map.width; x++)
    for (let y = 0; y < map.height; y++) {
      const p = project({ x, y })
      expect(tileAt(p)).toEqual({ x, y })
      expect(tileAt({ ...p, x: p.x + 15, y: p.y + 3 })).toEqual({ x, y })
    }
})
