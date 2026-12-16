import { describe, it, expect } from 'vitest'
import { Session, map } from './index.ts'
describe('Neutral simulation', () => {
  it('can walk to every original object without entering its tile', () => {
    const game = Session.start()
    for (const { x, y, id } of map.instances) {
      const path = game.route({ x, y })
      if (!path) throw Error(id)
      for (const to of path) expect(game.step(to)).toBe(true)
      expect(game.inReach(id)).toBe(true)
    }
  })
  it('blocks corner cutting, collision, non-adjacent and invalid moves', () => {
    const s = Session.start()
    expect(s.step({ x: 7, y: 8 })).toBe(true)
    for (const to of [
      { x: 6, y: 8 },
      { x: 6, y: 7 },
      { x: 3, y: 7 },
      { x: 7.5, y: 8 },
    ])
      expect(s.step(to)).toBe(false)
    expect(s.player).toEqual({ x: 7, y: 8 })
    expect(s.world.events.at(-1)?.type).toBe('blocked')
    expect(s.route({ x: -1, y: 0 })).toBeNull()
    expect(s.at({ x: 9, y: 11 })?.id).toBe('pool')
  })
  it('continues position, attributes, events and spawn locations after save', () => {
    const s = Session.start(0)
    s.step({ x: 8, y: 7 })
    s.apply('echo', 'healing', 17)
    s.world.set('player', 'inventory', { seed: 1 })
    s.apply('oak', 'fire', 4)
    s.spawn('tree')
    const saved = s.serialize()
    const r = Session.restore(saved)
    expect(r.serialize()).toBe(saved)
    expect(r.spawn('undead')).toBe(s.spawn('undead'))
    expect(s.serialize()).toBe(r.serialize())
    expect(() => r.spawn('hero')).toThrow()
  })
  it('refuses another map, overlaps, water, broken templates and a missing hero', () => {
    const s = Session.start()
    const snapshot = s.world.snapshot()
    expect(() => Session.restore(JSON.stringify({ ...snapshot, serial: 0xffffffff }))).toThrow()
    const exhausted = Number.MAX_SAFE_INTEGER
    expect(() =>
      Session.restore(JSON.stringify({ ...snapshot, sequence: exhausted, events: [] })),
    ).toThrow()
    const hero = snapshot.entities[0].components
    for (const position of [
      { x: 6, y: 8 },
      { x: 9, y: 11 },
      { x: 100, y: 8 },
    ]) {
      hero.position = position
      expect(() => Session.restore(JSON.stringify(snapshot))).toThrow()
    }
    hero.position = { x: 8, y: 8 }
    hero.life = 'undead'
    expect(() => Session.restore(JSON.stringify(snapshot))).toThrow()
    expect(() => Session.restore(s.serialize().replace('neutral', 'foo'))).toThrow()
    snapshot.entities.shift()
    expect(() => Session.restore(JSON.stringify(snapshot))).toThrow()
    expect(() => Session.restore(' '.repeat(1000001))).toThrow()
  })
})
