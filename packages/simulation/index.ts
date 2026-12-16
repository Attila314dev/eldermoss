import { adventure, type Action } from './adventure.ts'
import {
  World,
  EffectEngine,
  encode,
  decode,
  type Components,
  type Entity,
  type Point,
} from '@eldermoss/core'
import { map } from './level.ts'
import rules from '../content/reactions.json' with { type: 'json' }
export { map }
const engine = new EffectEngine(rules)
export const effects = [...new Set(engine.rules.map((rule) => rule.effect))]
export const tile = (p: Point) => p.x + map.width * p.y
const origin = (e: Entity) => {
  if (!e.components.position) throw Error('Missing position')
  return e.components.position
}
const inside = (p: Point) =>
  Number.isInteger(p.x) &&
  Number.isInteger(p.y) &&
  p.x >= 0 &&
  p.y >= 0 &&
  p.x < map.width &&
  p.y < map.height
const dist = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const shoreline = map.waterTiles.map(([x, y]) => ({ x, y }))
const water = new Set(shoreline.map(tile))
const templates: Record<string, Components> = map.templates
function place(world: World, kind: string, position: Point, id?: string) {
  return world.create(
    kind,
    { ...templates[kind], position, interaction: { solid: true, range: 1 } },
    id,
  )
}

function validateWorld(world: World) {
  if (world.map !== map.map || !map.elements.every((k) => world.elements.includes(k)))
    throw Error('Unknown world')
  const seen = new Set<number>()
  for (const instance of map.instances) {
    const existing = world.get(instance.id)
    if (
      !existing ||
      existing.kind !== instance.kind ||
      (existing.id !== 'player' && dist(origin(existing), instance) !== 0)
    )
      throw Error('Missing or misplaced scenery')
  }
  for (const e of world.all) {
    const p = origin(e),
      c = e.components
    const base = templates[e.kind]
    if (!base || !inside(p) || seen.has(tile(p)) || water.has(tile(p)) !== (e.id === 'pool'))
      throw Error('Invalid tile')
    if (!map.instances.some((i) => i.id === e.id) && !map.spawnable.includes(e.kind))
      throw Error('Invalid spawn')
    if (
      c.life !== base.life ||
      c.material !== base.material ||
      c.health?.max !== base.health?.max ||
      typeof c.heat !== typeof base.heat ||
      (c.heat ?? 0) > (base.heat ?? 0) ||
      !c.interaction?.solid ||
      c.interaction.range !== 1
    )
      throw Error('Incompatible components')
    seen.add(tile(p))
  }
}

export class Session {
  readonly world: World
  private constructor(world: World) {
    validateWorld(world)
    this.world = world
  }
  static start(seed = 314) {
    const world = new World(seed, map.map)
    for (const element of map.elements) world.register(element)
    for (const { kind, id, x, y } of map.instances) place(world, kind, { x, y }, id)
    return new Session(world)
  }
  static restore(raw: string) {
    const decoded = decode(raw)
    // Keep headroom for future events and spawns, including after a hand-edited import.
    if (decoded.sequence > Number.MAX_SAFE_INTEGER - 1_000_000 || decoded.serial > 0xffffffff - 512)
      throw Error('Exhausted counters')
    if (JSON.stringify(decoded.entities).length > 600000) throw Error('Entity data too large')
    return new Session(World.from(decoded))
  }
  serialize() {
    return encode(this.world.snapshot())
  }
  get player() {
    const hero = this.world.get('player')
    if (!hero) throw Error('Missing player')
    return origin(hero)
  }
  private walls() {
    const occupied = new Set(water)
    for (const e of this.world.all)
      if (e.id !== 'player' && e.components.interaction?.solid) occupied.add(tile(origin(e)))
    return (p: Point) => !inside(p) || occupied.has(tile(p))
  }
  at(p: Point) {
    if (!inside(p)) return
    if (water.has(tile(p))) return this.world.get('pool')
    return this.world.all.find((e) => tile(origin(e)) === tile(p))
  }
  inReach(id: string, from = this.player) {
    const target = this.world.get(id)
    if (!target) return false
    const cells = id === 'pool' ? shoreline : [origin(target)]
    return cells.some((p) => dist(p, from) <= (target.components.interaction?.range ?? 0))
  }
  // Breadth-first search with fixed ordering. Occupied cells are approached from a free side.
  route(to: Point): Point[] | null {
    if (!inside(to)) return null
    const target = this.at(to),
      blocked = this.walls(),
      start = this.player
    const queue = [start],
      parent = new Map<number, Point | null>([[tile(start), null]])
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i]
      if (target ? this.inReach(target.id, p) : dist(p, to) === 0) {
        const path: Point[] = []
        for (let q: Point | null = p; q && tile(q) !== tile(start); q = parent.get(tile(q)) ?? null)
          path.push(q)
        return path.reverse()
      }
      for (const [dx, dy] of [
        [-1, 0],
        [0, -1],
        [1, 0],
        [0, 1],
      ]) {
        const q = { x: p.x + dx, y: p.y + dy }
        if (blocked(q) || parent.has(tile(q))) continue
        queue.push(q)
        parent.set(tile(q), p)
      }
    }
    return null
  }
  step(to: Point) {
    const p = this.player,
      blocked = this.walls()
    const dx = Math.abs(p.x - to.x),
      dy = Math.abs(p.y - to.y)
    if (
      !inside(to) ||
      dx > 1 ||
      dy > 1 ||
      dx + dy === 0 ||
      blocked(to) ||
      (dx && dy && (blocked({ x: p.x, y: to.y }) || blocked({ x: to.x, y: p.y })))
    ) {
      this.world.blocked('player')
      return false
    }
    this.world.set('player', 'position', to)
    return true
  }
  apply(id: string, effect: string, strength: number) {
    return engine.apply(this.world, id, effect, strength)
  }
  interact(id: string, action: Action) {
    if (!this.inReach(id)) return 'approach'
    return adventure(this.world, id, action)
  }
  spawn(kind: string) {
    if (!map.spawnable.includes(kind)) throw Error('Unknown template')
    const p = this.player,
      blocked = this.walls(),
      free: Point[] = []
    for (let y = 1; y < map.height - 1; y++)
      for (let x = 1; x < map.width - 1; x++) {
        const q = { x, y }
        if (dist(p, q) > 1 && dist(p, q) <= 5 && !blocked(q)) free.push(q)
      }
    if (!free.length) throw Error('No space')
    return place(this.world, kind, free[Math.floor(this.world.next() * free.length)])
  }
}
