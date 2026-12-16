import type { Point } from '@eldermoss/core'
import { map } from '../../../packages/simulation/index.ts'
const w = map.tilewidth / 2,
  h = map.tileheight / 2
export const project = ({ x, y }: Point) => ({ x: (x - y) * w, y: (x + y) * h })
export const tileAt = ({ x, y }: Point) => ({
  x: Math.round((y / h + x / w) / 2) + 0,
  y: Math.round((y / h - x / w) / 2) + 0,
})
