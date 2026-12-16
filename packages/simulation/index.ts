import { adventure, type Action } from './adventure.ts'
import { craft, farmer, plantCrop, harvestCrop } from './economy.ts'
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
import { cellKey, extraSites, extraTemplates, forestGate, regionAt, regionEntry, regionGate, offsetFor, villageBlocked, villageSites, visitorSites, type Region } from './regions.ts'
import rules from '../content/reactions.json' with { type: 'json' }
export { map }
const engine = new EffectEngine(rules)
export const effects = [...new Set(engine.rules.map((rule) => rule.effect))]
export const tile = (p: Point) => p.x + map.width * p.y
const origin = (e: Entity) => {
  if (!e.components.position) throw Error('Missing position')
  return e.components.position
}
const inside = (p: Point) => regionAt(p) !== undefined
const dist = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const shoreline = map.waterTiles.map(([x, y]) => ({ x, y }))
const water = new Set(shoreline.map(cellKey))
const buildings = villageBlocked()
const templates: Record<string, Components> = { ...map.templates, ...extraTemplates }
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
  const extras = extraSites(world.seed)
  const extended = Boolean(world.get(forestGate.id))
  const required = extended ? [...map.instances, forestGate, ...villageSites] : map.instances
  for (const instance of required) {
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
    if (!base || !inside(p) || (!extended && regionAt(p) !== 'forest') || seen.has(cellKey(p)) || water.has(cellKey(p)) !== (e.id === 'pool') || (buildings.has(cellKey(p)) && e.kind !== 'house'))
      throw Error('Invalid tile')
    const extra = extended ? extras.find((i) => i.id === e.id) : undefined
    if (extra && (extra.kind !== e.kind || dist(extra, p) !== 0)) throw Error('Invalid regional site')
    if (!required.some((i) => i.id === e.id) && !extra && !map.spawnable.includes(e.kind))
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
    seen.add(cellKey(p))
  }
}

export class Session {
  readonly world: World
  private constructor(world: World) {
    validateWorld(world)
    this.world = world
  }
  static start(seed = 314, region: Region = 'forest') {
    const world = new World(seed, map.map)
    for (const element of map.elements) world.register(element)
    for (const { kind, id, x, y } of map.instances) place(world, kind, { x, y }, id)
    const session = new Session(world)
    if (region === 'village') {
      session.enableRegions()
      world.set('player', 'position', regionEntry.village)
    }
    return session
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
  get region(): Region { return regionAt(this.player) ?? 'forest' }
  get gate() { return regionGate[this.region] }
  enableRegions() {
    if (this.world.get(forestGate.id)) {
      for (const site of visitorSites) {
        if (!this.world.get(site.id) && !this.at(site)) place(this.world, site.kind, { x: site.x, y: site.y }, site.id)
      }
      return
    }
    if (dist(this.player, forestGate) === 0) {
      const free = [{ x: 15, y: 8 }, { x: 16, y: 7 }, { x: 16, y: 9 }].find((p) => !this.at(p))
      if (!free) throw Error('No safe gate entry')
      this.world.set('player', 'position', free)
    }
    for (const site of extraSites(this.world.seed)) {
      if (this.world.get(site.id) || this.at(site)) continue
      place(this.world, site.kind, { x: site.x, y: site.y }, site.id)
    }
  }
  travel() {
    if (!this.inReach(this.gate)) return false
    const next = this.region === 'village' ? 'forest' : 'village'
    const entry = regionEntry[next]
    const cells = [entry, ...[-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: entry.x + dx, y: entry.y + dy })))]
    const free = cells.find((p) => regionAt(p) === next && !this.at(p) && !buildings.has(cellKey(p)))
    if (!free) return false
    this.world.set('player', 'position', free)
    return true
  }
  private walls() {
    const occupied = new Set([...water, ...buildings])
    for (const e of this.world.all)
      if (e.id !== 'player' && e.components.interaction?.solid) occupied.add(cellKey(origin(e)))
    return (p: Point) => regionAt(p) !== this.region || occupied.has(cellKey(p))
  }
  at(p: Point) {
    if (!inside(p)) return
    if (water.has(cellKey(p))) return this.world.get('pool')
    return this.world.all.find((e) => cellKey(origin(e)) === cellKey(p))
  }
  inReach(id: string, from = this.player) {
    const target = this.world.get(id)
    if (!target || regionAt(origin(target)) !== regionAt(from)) return false
    const cells = id === 'pool' ? shoreline : [origin(target)]
    return cells.some((p) => dist(p, from) <= (target.components.interaction?.range ?? 0))
  }
  // Breadth-first search with fixed ordering. Occupied cells are approached from a free side.
  route(to: Point): Point[] | null {
    if (regionAt(to) !== this.region) return null
    const target = this.at(to),
      blocked = this.walls(),
      start = this.player
    const queue = [start],
      parent = new Map<number, Point | null>([[cellKey(start), null]])
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i]
      if (target ? this.inReach(target.id, p) : dist(p, to) === 0) {
        const path: Point[] = []
        for (let q: Point | null = p; q && cellKey(q) !== cellKey(start); q = parent.get(cellKey(q)) ?? null)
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
        if (blocked(q) || parent.has(cellKey(q))) continue
        queue.push(q)
        parent.set(cellKey(q), p)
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
    if ((action === 'gather' || action === 'forage') && this.region !== 'forest') return 'invalid'
    if (this.world.get(forestGate.id) && ['craft', 'plant', 'harvest'].includes(action)) return 'invalid'
    return adventure(this.world, id, action)
  }
  craft(station: string, recipe: string) {
    if (!this.inReach(station)) return 'approach'
    return craft(this.world, station, recipe)
  }
  plant(slot: number, crop: string) {
    if (!this.inReach(farmer)) return 'approach'
    return plantCrop(this.world, slot, crop)
  }
  harvest(slot: number) {
    if (!this.inReach(farmer)) return 'approach'
    return harvestCrop(this.world, slot)
  }
  spawn(kind: string) {
    if (!map.spawnable.includes(kind)) throw Error('Unknown template')
    const p = this.player,
      blocked = this.walls(),
      free: Point[] = []
    for (let y = 1; y < map.height - 1; y++)
      for (let x = offsetFor(this.region) + 1; x < offsetFor(this.region) + map.width - 1; x++) {
        const q = { x, y }
        if (dist(p, q) > 1 && dist(p, q) <= 5 && !blocked(q)) free.push(q)
      }
    if (!free.length) throw Error('No space')
    return place(this.world, kind, free[Math.floor(this.world.next() * free.length)])
  }
}
