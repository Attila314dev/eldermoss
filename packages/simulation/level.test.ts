import { it, expect } from 'vitest'
import level from '../content/neutral.json' with { type: 'json' }
import { map, readLevel } from './level.ts'
it('converts Tiled points at tile-height intervals and preserves named ids', () => {
  expect(map.instances).toHaveLength(19)
  expect(map.waterTiles).toHaveLength(7)
  const alt = structuredClone(level)
  const first = alt.layers[0].objects[0]
  first.id += 100
  first.x += alt.tileheight
  expect(readLevel(alt).instances[0]).toEqual({ id: 'player', kind: 'hero', x: 9, y: 8 })
})
it('rejects duplicate names, missing layers and unsupported maps at the data boundary', () => {
  const alt = structuredClone(level)
  alt.layers[0].objects[1].name = 'player'
  expect(() => readLevel(alt)).toThrow()
  expect(() => readLevel({ ...level, layers: [] })).toThrow()
  expect(() => readLevel({ ...level, orientation: 'hexagonal' })).toThrow()
})
