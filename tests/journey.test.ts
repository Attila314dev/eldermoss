import { describe, it, expect } from 'vitest'
import * as J from '../src/engine/journey.ts'
import { objects, line, path, walkable, dist } from '../src/engine/map.ts'
import { pack, parse } from '../src/save/profiles.ts'
import * as C from '../src/engine/combat.ts'
describe('save format', () => {
  it('round-trips completed actions and rejects edits and damage', () => {
    const s = J.base()
    J.talk(s, 2)
    J.gather(s, '0-wild-plant-0', 'berry', 1000)
    J.feed(s, 0)
    const raw = pack(s)
    expect(parse(raw)).toEqual(s)
    expect(() => parse(raw.replace('berry', 'wood'))).toThrow()
    expect(() => parse(raw.slice(0, -6))).toThrow()
    for (const props of [
      { region: 6 },
      { helper: 0 },
      { hp: 99999 },
      { area: 'void' },
      { v: 99 },
      { stage: [] },
      { gear: ['<img>'] },
      { done: 1 },
      { bag: {} },
      { x: -1 },
    ]) {
      expect(() => parse(pack(Object.assign(J.base(), props)))).toThrow()
    }
  })
  it('migrates schema 1 without losing progress', () => {
    const s = J.base('en')
    s.bag.ore = 36
    const old: any = { ...s, v: 1 }
    delete old.hints
    delete old.assist
    delete old.reduce
    expect(parse(pack(old))).toEqual(s)
  })
})
describe('resource loop', () => {
  it('has no repeated input rewards and no partial recipe payments', () => {
    const s = J.base()
    expect(J.talk(s, 2)).toBe(true)
    expect(J.talk(s, 1)).toBe(false)
    J.gather(s, 'x', 'wood', 10)
    expect(J.gather(s, 'x', 'wood', 100)).toBeNull()
    expect(J.craft(s, 'pin')).toBe(false)
    expect(s.bag.wood).toBe(2)
    expect(J.gather(s, 'x', 'wood', 15000)).toBeTruthy()
    J.gather(s, 'y', 'ore', 1000)
    expect(J.craft(s, 'pin')).toBeTruthy()
    expect(J.craft(s, 'pin')).toBe(false)
    expect(J.moveTo(s, 'ruin')).toBe(false)
    s.bag.berry++
    J.feed(s, 0)
    expect(J.moveTo(s, 'ruin')).toBe(true)
  })
  it('stops future regions and out-of-order endings', () => {
    const s = J.base()
    expect(J.moveTo(s, 'wild', 1)).toBe(false)
    expect(J.finish(s)).toBe(false)
    expect(J.turn(s, 0)).toBe(false)
    expect(J.ready(s, 5)).toBe(false)
  })
  it('harvest and passive gathering survive a reload, cap at 8 hours, never pay twice', () => {
    let s = J.base('hu', 1000)
    s.bag.berry = 2
    s.pets.push(1)
    s.helper = 1
    expect(J.garden(s, 1000)).toBe(true)
    s = parse(pack(s))
    expect(J.garden(s, 45999)).toBe(false)
    expect(J.garden(s, 46000)).toBe(true)
    expect(J.collect(s, 0, true)).toBe(0)
    expect(J.collect(s, 36e6 + 1000, true)).toBe(480)
    expect(J.collect(s, 36e6 + 1000, true)).toBe(0)
    expect(s.bag.wood).toBe(480)
  })
  it('gates recruitment and both evolutions', () => {
    const s = J.base()
    s.snacks = 1
    expect(J.adopt(s, 6)).toBe(false)
    expect(J.adopt(s, 1)).toBe(true)
    expect(J.adopt(s, 1)).toBe(false)
    J.add(s, { berry: 7, dew: 6, spark: 2, leaf: 3, coin: 10 })
    for (let i = 0; i < 6; i++) J.feed(s, 1)
    expect(J.evolve(s, 1)).toBe(true)
    expect(J.evolve(s, 1)).toBe(true)
    expect(J.evolve(s, 1)).toBe(false)
  })
})
describe('navigation, routing and combat', () => {
  for (const area of ['wild', 'ruin', 'home'] as J.Area[])
    it('can reach every interactable in ' + area, () => {
      const s = J.base()
      s.area = area
      s.region = 2
      for (const o of objects(s, 0)) {
        expect(walkable(s, o.x, o.y), o.id).toBe(true)
        let prev = { x: 560, y: 748 }
        for (const p of path(s, prev, o)) {
          expect(line(s, prev, p), o.id).toBe(true)
          prev = p
        }
        expect(dist(o, prev), o.id).toBeLessThan(12)
      }
    })
  it('can solve all 18 boards from all possible states', () => {
    for (let r = 0; r < 6; r++)
      for (let i = 0; i < 3; i++)
        for (let start = 0; start < 8; start++) {
          const s = J.base()
          s.area = 'ruin'
          s.region = r
          s.relic[r] = true
          s.seals[r] = 3
          s.route[r] = i
          s.valves[r] = start
          if (start === J.pipeTarget(r, i)) continue
          for (let mask = 1; mask < 8; mask++) {
            const taps = [0, 1, 2].filter((j) => (1 << j) & mask)
            if (taps.reduce((n, t) => n ^ J.tapMask(i, t), start) === J.pipeTarget(r, i)) {
              taps.forEach((t) => J.turn(s, t))
              break
            }
          }
          expect(s.route[r]).toBe(i + 1)
        }
  })
  it('dodge avoids a telegraphed attack and defeat is recoverable', () => {
    const s = J.base()
    s.area = 'ruin'
    const o = objects(s, 0).find((o) => o.k === 'enemy')!
    s.x = o.x
    s.y = o.y + 55
    const f = C.start(s, o)
    C.tick(s, f, 1.3)
    expect(f.wind).toBeGreaterThan(0)
    C.tick(s, f, 0.9)
    expect(C.dodge(s, f)).toBe(true)
    C.tick(s, f, 0.2)
    expect(s.hp).toBe(J.maxHP(s))
    s.hp = 0
    C.outcome(s, f, 100, false)
    expect(s.hp).toBe(J.maxHP(s))
    expect(s.deaths).toBe(1)
    expect(s.seals[0]).toBe(0)
  })
})

import * as X from '../src/engine/expedition.ts'
describe('branch trails', () => {
  it('migrates schema 2 to an empty trail', () => {
    const old: any = { ...J.base(), v: 2 }
    for (const prop of Object.keys(old)) if (prop.startsWith('run')) delete old[prop]
    expect(parse(pack(old)).runActive).toBe(false)
  })
  it('keeps forks unchanged on reload, can bank once, losses stay separate from inventory', () => {
    let losses = 0,
      wins = 0
    for (let seed = 0; seed < 100; seed++) {
      let s = J.base()
      J.talk(s, 2)
      const bag = { ...s.bag }
      expect(X.startRun(s, seed)).toBe(true)
      while (s.runActive && s.runStep < 7) {
        const choices = X.forks(s)
        s = parse(pack(s))
        expect(X.forks(s)).toEqual(choices)
        expect(X.stepRun(s, Number(choices[1].cost < choices[0].cost))).toBe(true)
      }
      expect(s.bag).toEqual(bag)
      if (!s.runActive) {
        losses++
        expect(X.returnRun(s)).toBe(false)
      } else {
        wins++
        expect(X.returnRun(s)).toBe(true)
        expect(s.bag.spark).toBe(1)
        expect(X.returnRun(s)).toBe(false)
      }
    }
    expect(losses).toBeGreaterThan(0)
    expect(wins).toBeGreaterThan(0)
  })
  it('checks navigation for all six regions, even reflected ones', () => {
    for (let region = 0; region < 6; region++) {
      const s = J.base()
      s.region = region
      for (const o of objects(s, 0)) {
        expect(walkable(s, o.x, o.y), o.id).toBe(true)
        const route = path(s, s, o)
        expect(dist(route.at(-1)!, o)).toBeLessThan(12)
      }
    }
  })
})
