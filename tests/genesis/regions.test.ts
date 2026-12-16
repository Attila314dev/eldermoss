import { describe, expect, it } from 'vitest'
import { Session } from '../../packages/simulation/index.ts'
import { generateTiles, forestSites, regionAt, villageSites } from '../../packages/simulation/regions.ts'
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
