// Rule-level playthroughs. Numbers are action counts, NOT an estimate of human playtime.
import * as J from '../src/engine/journey.ts'
import * as C from '../src/engine/combat.ts'
import { objects, type Obj, dist, walkable } from '../src/engine/map.ts'
import { pack, parse } from '../src/save/profiles.ts'
import assert from 'node:assert/strict'
for (const style of ['direct', 'pet', 'artisan']) {
  let now = 1000000,
    s = J.base('hu', now),
    actions = 0,
    dodges = 0
  function source(k: J.Item, count: number) {
    while (s.bag[k] < count) {
      const o = objects(s, now).find((v) => v.m === k)
      assert(o)
      now += 26000
      assert(J.gather(s, o.id, k, now))
      actions++
    }
  }
  function afford(c: J.Cost) {
    for (const k of J.mats) if (c[k]) source(k, c[k]!)
  }
  function make(k: J.Recipe) {
    afford(J.craftCost(s, k))
    assert(J.craft(s, k))
    actions++
  }
  function feed(i: number, count: number) {
    for (let j = 0; j < count; j++) {
      source('berry', 1)
      assert(J.feed(s, i))
      actions++
    }
  }
  function fight(o: Obj) {
    s.x = o.x
    s.y = o.y + 55
    assert(walkable(s, s.x, s.y))
    const f = C.start(s, { ...o })
    for (let i = 0; i < 2000 && f.hp > 0; i++) {
      if (f.wind > 0 && f.wind < 0.28 && !f.dodge) {
        C.dodge(s, f)
        dodges++
      }
      if (dist(s, f.o) < 132 && !f.cd) {
        C.strike(s, f, f.charge === 3)
        actions++
      }
      if (s.hp < 40) J.heal(s)
      C.tick(s, f, 0.05)
      assert(s.hp > 0)
    }
    assert(f.hp <= 0)
    C.outcome(s, f, now, true)
  }
  s.intro = true
  for (let r = 0; r < 6; r++) {
    assert(J.moveTo(s, 'wild', r))
    assert(J.talk(s, style === 'artisan' ? 2 : 1))
    if (r === 0) feed(0, 1)
    if (style === 'artisan') {
      for (let i = 0; i < 5; i++) {
        afford(J.favCosts[i])
        assert(J.favour(s, r * 5 + i))
        actions++
      }
      if (r === 0) {
        make('jacket')
        make('lantern')
      }
    }
    if (style === 'pet') {
      for (let i = r * 4; i < (r + 1) * 4; i++)
        if (i !== 0) {
          make('food')
          assert(J.adopt(s, i))
          actions++
        }
    }
    if (r === 1) make('antidote')
    if (r === 2) make('boots')
    if (r === 3) {
      const n = style === 'pet' ? 1 : 0
      feed(n, 3)
      afford(J.evoCost(s, n))
      assert(J.evolve(s, n))
      s.buddy = n
    }
    if (r === 4) make('amulet')
    if (r === 5) {
      make('house')
      assert(J.moveTo(s, 'home'))
      if (s.bag.berry === 0) {
        J.moveTo(s, 'wild')
        source('berry', 1)
        J.moveTo(s, 'home')
      }
      assert(J.garden(s, now))
      now += 45000
      assert(J.garden(s, now))
      J.moveTo(s, 'wild')
      if (!s.fav.some(Boolean)) {
        afford(J.favCosts[0])
        assert(J.favour(s, 25))
      }
    }
    assert(J.ready(s))
    make('pin')
    assert(J.moveTo(s, 'ruin'))
    s.relic[r] = true
    for (const o of objects(s, now).filter((o) => o.k === 'enemy')) fight(o)
    assert.equal(J.stage(s), 'pipes')
    for (let i = 0; i < 3; i++) {
      const target = J.pipeTarget(r, i)
      for (let mask = 1; mask < 8; mask++) {
        const taps = [0, 1, 2].filter((j) => (1 << j) & mask)
        if (taps.reduce((v, j) => v ^ J.tapMask(i, j), 0) === target) {
          for (const tap of taps) {
            assert(J.turn(s, tap))
            actions++
          }
          break
        }
      }
    }
    assert.equal(J.stage(s), 'boss')
    fight(objects(s, now).find((o) => o.k === 'boss')!)
    assert(J.finish(s))
    assert(!J.finish(s))
    s = parse(pack(s))
  }
  assert.equal(s.done, 6)
  assert.equal(s.defeated, 18)
  console.log(
    JSON.stringify({
      style,
      regions: s.done,
      level: J.level(s),
      actions,
      dodges,
      pets: s.pets.length,
      favours: s.fav.filter(Boolean).length,
      saveBytes: pack(s).length,
    }),
  )
}
