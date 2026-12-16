import { describe, expect, it } from 'vitest'
import { characters } from '../../packages/simulation/characters.ts'
import { Session } from '../../packages/simulation/index.ts'
import { generateTiles, forestSites, regionAt, villageSites, visitorSites } from '../../packages/simulation/regions.ts'
function approach(s: Session, id: string) {
  const pos = s.world.get(id)?.components.position
  if (!pos) throw Error('missing target')
  const path = s.route(pos)
  if (!path) throw Error('unreachable ' + id)
  for (const p of path) expect(s.step(p)).toBe(true)
}
describe('Regional world', () => {
  it('creates stable seeded terrain and wild resources', () => {
    expect(generateTiles(314, 'village')).toEqual(generateTiles(314, 'village'))
    expect(generateTiles(314, 'forest')).not.toEqual(generateTiles(42, 'forest'))
    expect(forestSites(314)).not.toEqual(forestSites(42))
    expect(generateTiles(314, 'forest')).toHaveLength(289)
  })
  it('starts in the village, respects boundaries and saves both regions', () => {
    const s = Session.start(314, 'village')
    expect(s.region).toBe('village')
    expect(s.travel()).toBe(false)
    expect(s.route({ x: 8, y: 8 })).toBeNull()
    expect(s.inReach('eira')).toBe(false)
    for (const site of villageSites.filter((x) => x.kind === 'villager')) approach(s, site.id)
    approach(s, s.gate)
    expect(s.travel()).toBe(true)
    expect(regionAt(s.player)).toBe('forest')
    approach(s, 'oak')
    expect(s.interact('oak', 'gather')).toBe('gathered')
    approach(s, s.gate)
    expect(s.travel()).toBe(true)
    const restored = Session.restore(s.serialize())
    expect(restored.region).toBe('village')
    expect(restored.world.get('player')?.components.inventory?.wood).toBe(2)
    expect(restored.world.get('smith')?.kind).toBe('villager')
  })
  it('extends an old forest save without resetting progress', () => {
    const s = Session.start()
    approach(s, 'oak')
    s.interact('oak', 'gather')
    const old = Session.restore(s.serialize())
    old.enableRegions()
    expect(old.region).toBe('forest')
    expect(old.world.get('player')?.components.inventory?.wood).toBe(2)
    expect(Session.restore(old.serialize()).world.get('smith')).toBeDefined()
  })
})

describe('Character roster', () => {
  it('places 25 distinct residents on reachable tiles, without moving existing stations', () => {
    const s = Session.start(314, 'village')
    expect(characters).toHaveLength(25)
    expect(new Set(characters.map((c) => c.frame)).size).toBe(25)
    expect(visitorSites).toHaveLength(19)
    for (const character of characters) {
      expect(s.world.get(character.id)).toBeDefined()
      approach(s, character.id)
    }
    const restored = Session.restore(s.serialize())
    expect(restored.world.get('smith')?.components.position).toEqual({ x: 25, y: 6 })
    expect(restored.world.get('visitor-orris')?.components.life).toBe('undead')
  })
  it('adds missing residents to older extended saves without overwriting the player', () => {
    const s = Session.start(314, 'village')
    for (const site of visitorSites) s.world.remove(site.id)
    const site = visitorSites[0]
    s.world.set('player', 'position', { x: site.x, y: site.y })
    const restored = Session.restore(s.serialize())
    restored.enableRegions()
    expect(restored.world.get(site.id)).toBeUndefined()
    expect(restored.player).toEqual({ x: site.x, y: site.y })
    expect(restored.world.get(visitorSites[1].id)).toBeDefined()
    expect(Session.restore(restored.serialize()).player).toEqual(restored.player)
  })
})
