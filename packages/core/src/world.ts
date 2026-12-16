import {
  type Components,
  type DomainEvent,
  type Entity,
  type Snapshot,
  components,
  entity,
  key,
  number32,
  stateSchema,
} from './model.ts'

export function nextUint32(state: number): [number, number] {
  const next = (state + 0x6d2b79f5) >>> 0
  let t = next
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return [next, (t ^ (t >>> 14)) >>> 0]
}
export class World {
  readonly map: string
  readonly seed: number
  #rng: number
  #serial = 0
  #sequence = 0
  #entities = new Map<string, Entity>()
  #elements = new Set<string>()
  #events: DomainEvent[] = []
  #listeners = new Set<(e: Readonly<DomainEvent>) => void>()
  constructor(seed: number, map = 'neutral') {
    this.seed = this.#rng = number32.parse(seed)
    this.map = key.parse(map)
  }
  static from(input: unknown) {
    const s = stateSchema.parse(input)
    const w = new World(s.seed, s.map)
    w.#rng = s.randomState
    w.#serial = s.serial
    w.#sequence = s.sequence
    w.#elements = new Set(s.elements)
    w.#events = s.events
    for (const e of s.entities) w.#entities.set(e.id, e)
    return w
  }
  next() {
    const [rng, n] = nextUint32(this.#rng)
    this.#rng = rng
    return n / 4294967296
  }
  get sequence() {
    return this.#sequence
  }
  get events(): readonly DomainEvent[] {
    return this.#events.map((e) => ({ ...e, at: e.at && { ...e.at } }))
  }
  get elements() {
    return Array.from(this.#elements)
  }
  get all() {
    return Array.from(this.#entities.values(), (e) => entity.parse(e))
  }
  get(id: string) {
    const e = this.#entities.get(id)
    return e && entity.parse(e)
  }
  snapshot(): Snapshot {
    return stateSchema.parse({
      schema: 1,
      map: this.map,
      seed: this.seed,
      randomState: this.#rng,
      serial: this.#serial,
      sequence: this.#sequence,
      elements: this.elements,
      entities: [...this.#entities.values()],
      events: this.#events,
    })
  }
  subscribe(fn: (e: Readonly<DomainEvent>) => void) {
    this.#listeners.add(fn)
    return () => this.#listeners.delete(fn)
  }
  #record(event: Omit<DomainEvent, 'seq'>) {
    const e = { ...event, seq: ++this.#sequence }
    this.#events.push(e)
    if (this.#events.length > 200) this.#events.shift()
    for (const listener of this.#listeners) listener({ ...e, at: e.at && { ...e.at } })
    return { ...e, at: e.at && { ...e.at } }
  }
  register(element: string) {
    key.parse(element)
    if (this.#elements.has(element)) return false
    if (this.#elements.size >= 64) throw Error('Too many elements')
    this.#elements.add(element)
    this.#record({ type: 'registered', id: element })
    return true
  }
  #validate(c: Components) {
    const clean = components.parse(c)
    if (Object.keys(clean.elements ?? {}).some((k) => !this.#elements.has(k)))
      throw Error('Unknown element')
    return clean
  }
  create(kind: string, values: Components = {}, requested?: string) {
    if (this.#entities.size >= 512) throw Error('World full')
    const c = this.#validate(values)
    key.parse(kind)
    let id = requested
    if (id === undefined) {
      do {
        if (this.#serial === 0xffffffff) throw Error('ID limit')
        id = `e-${++this.#serial}`
      } while (this.#entities.has(id))
    }
    key.parse(id)
    if (this.#entities.has(id)) throw Error('Duplicate id')
    this.#entities.set(id, { id, kind, components: c })
    this.#record({ type: 'created', id, key: kind })
    return id
  }
  remove(id: string) {
    if (!this.#entities.delete(id)) return false
    this.#record({ type: 'removed', id })
    return true
  }
  set<K extends keyof Components>(id: string, k: K, value: NonNullable<Components[K]>) {
    const e = this.#entities.get(id)
    if (!e) throw Error('Missing entity')
    if (value == null) throw Error('Missing value')
    e.components = this.#validate({ ...e.components, [k]: value })
    if (k === 'position') this.#record({ type: 'moved', id, at: e.components.position })
    else this.#record({ type: 'set', id, key: k })
  }
  unset(id: string, k: keyof Components) {
    const e = this.#entities.get(id)
    if (!e || !Object.hasOwn(e.components, k)) return false
    delete e.components[k]
    this.#record({ type: 'unset', id, key: k })
    return true
  }
  blocked(id: string) {
    if (this.#entities.has(id)) this.#record({ type: 'blocked', id })
  }
  // A reaction commits as one state change and one event. Observers never see a half-applied rule.
  react(
    id: string,
    effect: string,
    change?: { patch: Components; result: Pick<DomainEvent, 'before' | 'after' | 'amount' | 'status'> },
  ) {
    const e = this.#entities.get(id)
    if (!key.safeParse(id).success || !key.safeParse(effect).success || !e || !change)
      return this.#record({
        type: 'ignored',
        id: key.safeParse(id).success ? id : 'unknown',
        key: key.safeParse(effect).success ? effect : 'unknown',
      })
    const { patch, result } = change
    e.components = this.#validate({ ...e.components, ...patch })
    return this.#record({ type: 'applied', id, key: effect, ...result })
  }
}
