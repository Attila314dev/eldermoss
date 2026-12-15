import { type Game, type Item, bosses, stage } from './journey.ts'
export type Point = { x: number; y: number }
export type Kind =
  | 'guide'
  | 'plant'
  | 'home'
  | 'gate'
  | 'enemy'
  | 'boss'
  | 'valve'
  | 'echo'
  | 'chest'
  | 'exit'
  | 'friend'
  | 'garden'
  | 'work'
  | 'well'
  | 'wildpet'
  | 'stone'
  | 'nest'
export type Obj = Point & { id: string; k: Kind; sprite: string; n: number; size: number; m?: Item }
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const W = 1120,
  H = 1100
const originalPools = (s: Game) =>
  s.area === 'ruin'
    ? [
        [332, 489, 116, 151],
        [788, 489, 116, 151],
      ]
    : s.area === 'home'
      ? [[851, 545, 108, 140]]
      : [
          [323, 559, 130, 148],
          [810, 802, 105, 107],
          [773, 310, 95, 84],
        ]
export const pools = (s: Game) =>
  s.area === 'wild' && s.region % 2
    ? originalPools(s).map(([x, y, w, h]) => [W - x, y, w, h])
    : originalPools(s)
export function walkable(s: Game, x: number, y: number) {
  return (
    x >= 84 &&
    x <= 1036 &&
    y >= 92 &&
    y <= 1012 &&
    pools(s).every(([cx, cy, w, h]) => ((x - cx) / (w + 10)) ** 2 + ((y - cy) / (h + 10)) ** 2 > 1)
  )
}
export function line(s: Game, a: Point, b: Point) {
  const n = Math.max(1, Math.ceil(dist(a, b) / 9))
  for (let i = 1; i <= n; i++)
    if (!walkable(s, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false
  return true
}
// Search only when the direct path crosses water. The destination may be on a bank.
export function path(s: Game, a: Point, b: Point): Point[] {
  if (line(s, a, b)) return [b]
  const start = { x: Math.round(a.x / 24) * 24, y: Math.round(a.y / 24) * 24 }
  const q = [start],
    parent = new Map<Point, Point>(),
    seen = new Set<number>()
  let best = a
  for (let i = 0; i < q.length; i++) {
    const p = q[i]
    if (dist(p, b) < dist(best, b)) best = p
    if (dist(p, b) < 26 && line(s, p, b)) {
      best = b
      parent.set(b, p)
      break
    }
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ]) {
      const x = p.x + 24 * dx,
        y = p.y + 24 * dy,
        id = y * 2000 + x
      if (seen.has(id) || !walkable(s, x, y)) continue
      seen.add(id)
      const next = { x, y }
      q.push(next)
      parent.set(next, p)
    }
  }
  let out: Point[] = []
  for (let p: Point | undefined = best; p && p !== start && p !== a; p = parent.get(p)) out.unshift(p)
  const steps: Point[] = []
  while (out.length) {
    let j = out.length - 1
    while (j > 0 && !line(s, steps.at(-1) || a, out[j])) j--
    steps.push(out[j])
    out = out.slice(j + 1)
  }
  return steps
}
export function objects(s: Game, now: number) {
  const r = s.region,
    o: Obj[] = []
  function put(k: Kind, x: number, y: number, sprite: string, size: number, n = 0, m?: Item) {
    const id = [r, s.area, k, n].join('-')
    if (
      (k === 'chest' && s.treasures.includes(id)) ||
      (k === 'enemy' && ((s.timers[id] || 0) > now || (s.area === 'ruin' && !!(s.seals[r] & (1 << n)))))
    )
      return
    o.push({ id, k, x: s.area === 'wild' && r % 2 ? W - x : x, y, sprite, size, n, m })
  }
  if (s.area === 'wild') {
    put('guide', 625, 645, r === 0 ? 'f3' : 't' + [0, 3, 5, 4, 12, 14][r], 83)
    put('gate', 560, 167, 'f6', 135)
    put('home', 312, 875, 'f5', 119)
    put('chest', 149, 302, 'f11', 66)
    put('stone', 494, 474, 'f15', 78)
    put('well', 933, 467, 'f7', 94)
    put('friend', 400, 332, 't' + [0, 4, 6, 10, 13, 16][r], 81, r * 3 + 1)
    put('friend', 902, 607, 't' + [4, 5, 8, 11, 14, 9][r], 78, r * 3 + 2)
    const plants: [number, number, Item, number][] = [
      [460, 687, 'berry', 10],
      [660, 828, 'wood', 8],
      [410, 907, 'ore', 9],
      [719, 568, 'leaf', 14],
      [900, 972, 'berry', 10],
      [931, 199, 'wood', 8],
      [169, 727, 'wood', 8],
      [234, 374, 'ore', 9],
      [554, 342, 'dew', 7],
      [651, 235, 'leaf', 14],
      [129, 497, 'leaf', 14],
      [320, 184, 'berry', 10],
      [796, 466, 'ore', 9],
      [560, 949, 'dew', 7],
      [881, 686, 'leaf', 14],
    ]
    plants.forEach(([x, y], i) => {
      const [, , m, sprite] = plants[(i + r * 4) % plants.length]
      put('plant', x, y, 'f' + sprite, m === 'dew' ? 55 : 65, i, m)
    })
    ;[
      [502, 553],
      [667, 400],
      [240, 940],
      [970, 372],
    ].forEach(([x, y], i) => put('enemy', x, y, 'e' + ((r * 4 + i) % 20), 72, i))
    ;[
      [165, 925],
      [140, 182],
      [971, 569],
      [656, 937],
    ].forEach(([x, y], i) => {
      const n = r * 4 + i
      if (!s.pets.includes(n)) put('wildpet', x, y, 'p' + n, 61, n)
    })
  } else if (s.area === 'home') {
    put('exit', 560, 932, 'f15', 96)
    put('home', 560, 300, s.gear.includes('house') ? 't17' : 't19', 170)
    put('work', 401, 541, 't18', 127)
    put('garden', 694, 605, 't22', 104)
    put('nest', 696, 366, 'p' + s.buddy, 92)
    put('friend', 470, 694, 't0', 92, r * 3 + 1)
    put('well', 310, 783, 't23', 108)
    put('chest', 947, 307, 'f11', 67)
  } else {
    put('exit', 558, 1000, 'f15', 69)
    put('echo', 473, 840, 'f7', 105)
    put('enemy', 204, 727, 'e' + ((r * 4) % 20), 103, 0)
    put('enemy', 920, 713, 'e' + ((r * 4 + 1) % 20), 103, 1)
    put('valve', 560, 528, 't24', 116)
    put('chest', 151, 311, 'f11', 74)
    put('chest', 958, 326, 'f11', 74, 1)
    put('boss', 560, 209, s.guard[r] ? 'f6' : r === 0 ? 'f13' : 'e' + bosses[r], 146)
    put('well', 720, 879, 't23', 82)
  }
  return o
}
export function goal(s: Game, obs: Obj[]): Obj | undefined {
  const st = stage(s)
  const sorted = obs.slice().sort((a, b) => dist(s, a) - dist(s, b))
  if (s.area === 'home') return sorted.find((o) => o.k === 'exit')
  const kind = (
    {
      talk: 'guide',
      trial: 'plant',
      craft: 'plant',
      enter: 'gate',
      echo: 'echo',
      sentinels: 'enemy',
      pipes: 'valve',
      boss: 'boss',
      repair: 'boss',
      clear: 'exit',
    } as const
  )[st]
  return sorted.find(
    (o) => o.k === kind && (kind !== 'plant' || o.m === (st === 'trial' ? 'berry' : 'wood')),
  )
}
