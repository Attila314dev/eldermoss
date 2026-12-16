import { it, expect, describe } from 'vitest'
import { World, EffectEngine, encode, decode } from './src/index.ts'
import rules from '../content/reactions.json' with { type: 'json' }
const effects = new EffectEngine(rules)
describe('World', () => {
  it('creates unique ids, adds, removes and isolates components', () => {
    const w = new World(0)
    const id = w.create('human', {}, 'e-1')
    expect(w.create('human')).toBe('e-2')
    expect(() => w.create('human', {}, id)).toThrow()
    w.set(id, 'inventory', { leaf: 2 })
    const copy = w.get(id)
    if (!copy?.components.inventory) throw Error('Missing inventory')
    copy.components.inventory.leaf = 11
    expect(w.get(id)?.components.inventory?.leaf).toEqual(2)
    expect(w.unset(id, 'inventory')).toBe(true)
    expect(w.get(id)?.components.inventory).toBeUndefined()
    expect(w.remove(id)).toBe(true)
    expect(w.get(id)).toBeUndefined()
    expect(() => w.set(id, 'life', 'undead')).toThrow()
  })
  it('checks component and registry invariants before changing state', () => {
    const w = new World(2)
    expect(() => w.create('log', { elements: { fire: 1 } })).toThrow()
    expect(w.register('fire')).toBe(true)
    expect(w.register('fire')).toBe(false)
    const id = w.create('log', { elements: { fire: 1 } })
    expect(() => w.set(id, 'health', { max: 1, value: 20 })).toThrow()
    expect(w.get(id)?.components).toEqual({ elements: { fire: 1 } })
  })
  it('replays RNG draws across reloads, including seed 0', () => {
    const draw = (s: number) => {
      const a = new World(s)
      return Array.from({ length: 10 }, () => a.next())
    }
    expect(draw(0)).toEqual(draw(0))
    expect(draw(0)).not.toEqual(draw(1))
    const w = new World(999)
    w.next()
    const w2 = World.from(decode(encode(w.snapshot())))
    expect(w.next()).toBe(w2.next())
  })
  it('emits ordered events, supports unsubscribe and retains the last 200', () => {
    const w = new World(5),
      seen: number[] = []
    const unsub = w.subscribe((e) => seen.push(e.seq))
    const id = w.create('human')
    w.set(id, 'life', 'human')
    unsub()
    for (let n = 0; n < 207; n++) w.blocked(id)
    expect(seen).toEqual([1, 2])
    expect(w.events).toHaveLength(200)
    expect(w.events[0].seq).toBe(10)
    expect(World.from(w.snapshot()).sequence).toBe(209)
  })
  it('rejects invalid snapshots, duplicate ids and unknown versions', () => {
    const w = new World(1)
    w.create('rock')
    const s = w.snapshot()
    for (const bad of [
      { ...s, schema: 77 },
      { ...s, entities: [...s.entities, ...s.entities] },
      { ...s, seed: -1 },
      { ...s, sequence: 0 },
      { ...s, extra: 1 },
    ]) {
      expect(() => decode(JSON.stringify(bad))).toThrow()
    }
    expect(() => decode('{')).toThrow()
  })
})
describe('Configured effects', () => {
  it.each([
    ['human', 'physical', 30],
    ['human', 'healing', 70],
    ['undead', 'physical', 70],
    ['undead', 'healing', 30],
  ] as const)('%s + %s', (life, effect, after) => {
    const w = new World(2),
      id = w.create('subject', { life, health: { value: 50, max: 100 } })
    expect(effects.apply(w, id, effect, 20)).toMatchObject({ id, type: 'applied', before: 50, after })
    expect(w.get(id)?.components.health?.value).toBe(after)
  })
  it('ignites wood once, even without a status list', () => {
    const w = new World(1),
      tree = w.create('tree', { material: 'wood' })
    expect(effects.apply(w, tree, 'fire', 5).status).toBe('burning')
    expect(effects.apply(w, tree, 'fire', 5).type).toBe('ignored')
    expect(w.get(tree)?.components.statuses).toEqual(['burning'])
  })
  it('reduces campfire heat by the supplied value and clamps at zero', () => {
    const w = new World(1),
      id = w.create('campfire', { heat: 50 })
    expect(effects.apply(w, id, 'water', 12).after).toBe(38)
    expect(effects.apply(w, id, 'water', 70).after).toBe(0)
  })
  it('fails closed without inventing interactions', () => {
    const w = new World(1),
      id = w.create('rock', { material: 'stone' })
    const before = w.all
    for (const x of [-1, 0, NaN, Infinity, 0.5, 101, 20])
      expect(effects.apply(w, id, 'fire', x).type).toBe('ignored')
    expect(effects.apply(w, id, 'vacuum', 1).type).toBe('ignored')
    expect(effects.apply(w, 'missing', 'fire', 5).type).toBe('ignored')
    expect(w.all).toEqual(before)
    expect(() => new EffectEngine([{ effect: 'fire', match: {}, action: { type: 'eval' } }])).toThrow()
  })
  it('supports independent rule data and clamps health', () => {
    const w = new World(2),
      id = w.create('sample', { health: { value: 98, max: 100 } })
    const custom = new EffectEngine([
      {
        effect: 'sample',
        match: { kind: 'sample' },
        action: { type: 'delta', field: 'health', sign: 1 },
      },
    ])
    expect(custom.apply(w, id, 'sample', 8).after).toBe(100)
    expect(effects.apply(w, id, 'sample', 8).type).toBe('ignored')
  })
})
