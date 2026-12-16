import type { Components, Point } from '@eldermoss/core'
import { characters } from '../content/characters.ts'
import { map } from './level.ts'

export type Region = 'forest' | 'village'
export type Site = Point & { id: string; kind: string }
export const villageOffset = 20
export const regionWidth = 17
export const regionHeight = 17
export const regionAt = (p: Point): Region | undefined =>
  Number.isInteger(p.x) && Number.isInteger(p.y) && p.y >= 0 && p.y < regionHeight
    ? p.x >= 0 && p.x < regionWidth ? 'forest'
      : p.x >= villageOffset && p.x < villageOffset + regionWidth ? 'village' : undefined
    : undefined
export const offsetFor = (region: Region) => region === 'village' ? villageOffset : 0
export const regionEntry: Record<Region, Point> = { forest: { x: 8, y: 8 }, village: { x: 28, y: 8 } }
export const regionGate: Record<Region, string> = { forest: 'forest-gate', village: 'village-gate' }
export const extraTemplates: Record<string, Components> = {
  house: { material: 'wood' },
  villager: { life: 'human', health: { value: 100, max: 100 }, statuses: [] },
  gate: {},
}
const site = (id: string, kind: string, x: number, y: number): Site => ({ id, kind, x: x + villageOffset, y })
export const villageSites: readonly Site[] = [
  site('smith-house', 'house', 4, 5), site('cook-house', 'house', 11, 5),
  site('merchant-house', 'house', 4, 12), site('home-east', 'house', 12, 12),
  site('home-north', 'house', 8, 3), site('home-south', 'house', 8, 14),
  site('smith', 'villager', 5, 6), site('cook', 'villager', 10, 6),
  site('merchant', 'villager', 5, 11), site('villager-anna', 'villager', 7, 9),
  site('villager-borin', 'villager', 10, 9), site('villager-lina', 'villager', 9, 12),
  site('village-gate', 'gate', 16, 8),
]
// Optional additive residents: an occupied tile in an old save is never overwritten.
export const visitorSites: readonly Site[] = characters.flatMap((c) =>
  c.at ? [site(c.id, c.id === 'visitor-orris' ? 'undead' : 'villager', c.at[0], c.at[1])] : [],
)
export const forestGate: Site = { id: 'forest-gate', kind: 'gate', x: 16, y: 8 }
export const cellKey = (p: Point) => p.x + 40 * p.y
// The visual generator has its own deterministic hash; it never consumes gameplay RNG.
export function noise(seed: number, x: number, y: number, salt = 0) {
  let n = (seed ^ Math.imul(x + 101, 374761393) ^ Math.imul(y + 103, 668265263) ^ Math.imul(salt + 1, 1274126177)) >>> 0
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function houseFootprint(s: Point): Point[] {
  return [s, { x: s.x - 1, y: s.y }, { x: s.x, y: s.y - 1 }, { x: s.x - 1, y: s.y - 1 }]
}
export function villageBlocked() {
  return new Set(villageSites.filter((s) => s.kind === 'house').flatMap(houseFootprint).map(cellKey))
}
export type TerrainTile = { x: number; y: number; type: 'grass' | 'road' | 'water' | 'plaza'; shade: number; decor: 'grass' | 'flower' | 'none' }
export function generateTiles(seed: number, region: Region): TerrainTile[] {
  const offset = offsetFor(region)
  const occupied = new Set((region === 'village' ? [...villageSites, ...visitorSites] : [...map.instances, forestGate]).map(cellKey))
  const houses = villageBlocked()
  const water = new Set(map.waterTiles.map(([x, y]) => cellKey({ x, y })))
  const tiles: TerrainTile[] = []
  for (let x = 0; x < regionWidth; x++) for (let y = 0; y < regionHeight; y++) {
    const p = { x: x + offset, y }
    const key = cellKey(p)
    const type = region === 'forest' && water.has(key) ? 'water'
      : region === 'village' && x >= 7 && x <= 9 && y >= 7 && y <= 9 ? 'plaza'
      : region === 'village' && (x === 8 || y === 8 || (y === 6 && x >= 4 && x <= 11) || (y === 11 && x >= 4 && x <= 12)) ? 'road' : 'grass'
    const d = noise(seed, p.x, p.y, 3)
    const decor = type !== 'grass' || occupied.has(key) || houses.has(key) ? 'none' : d < .14 ? 'flower' : d < .45 ? 'grass' : 'none'
    tiles.push({ ...p, type, shade: Math.floor(noise(seed, p.x, p.y, 2) * 4), decor })
  }
  return tiles
}
// Keep all old quest anchors stable. Additional procedural gathering nodes use an independent seed.
export function forestSites(seed: number): Site[] {
  const used = new Set([...map.instances.map(cellKey), ...map.waterTiles.map(([x, y]) => cellKey({ x, y })), cellKey(forestGate)])
  const result: Site[] = []
  const candidates: Point[] = []
  for (let x = 1; x < 16; x++) for (let y = 1; y < 16; y++) {
    // Preserve the central tutorial and open cross-map paths.
    if (x >= 4 && x <= 12 && y >= 3 && y <= 13 || x === 8 || y === 8 || used.has(cellKey({ x, y }))) continue
    candidates.push({ x, y })
  }
  candidates.sort((a, b) => noise(seed, a.x, a.y, 5) - noise(seed, b.x, b.y, 5))
  for (const p of candidates) {
    if (result.some((s) => Math.abs(s.x - p.x) + Math.abs(s.y - p.y) < 3)) continue
    const kind = result.length % 3 === 2 ? 'rock' : 'tree'
    result.push({ ...p, id: 'wild-' + result.length, kind })
    if (result.length === 9) break
  }
  return result
}
export function extraSites(seed: number): Site[] {
  return [forestGate, ...villageSites, ...forestSites(seed), ...visitorSites]
}
