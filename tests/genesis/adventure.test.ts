import { describe, expect, it } from 'vitest'
import { Session } from '../../packages/simulation/index.ts'
function approach(s: Session, id: string) {
  const pos = s.world.get(id)?.components.position
  if (!pos) throw Error('missing target')
  const path = s.route(pos)
  if (!path) throw Error('unreachable')
  for (const p of path) expect(s.step(p)).toBe(true)
}
describe('Roots of Life', () => {
  it('completes the quest and garden and preserves inventory on reload', () => {
    const s = Session.start()
    expect(s.interact('oak', 'gather')).toBe('approach')
    for (const id of ['oak', 'twin', 'east', 'boulder']) {
      approach(s, id)
      expect(s.interact(id, 'gather')).toBe('gathered')
      expect(s.interact(id, 'gather')).toBe('depleted')
    }
    approach(s, 'hearth')
    expect(s.interact('hearth', 'craft')).toBe('crafted')
    approach(s, 'pool')
    expect(s.interact('pool', 'plant')).toBe('planted')
    expect(s.interact('pool', 'harvest')).toBe('harvested')
    approach(s, 'eira')
    expect(s.interact('eira', 'speak')).toBe('heal-first')
    s.apply('eira', 'healing', 40)
    expect(s.interact('eira', 'speak')).toBe('oath')
    approach(s, 'echo')
    expect(s.interact('echo', 'seal')).toBe('seal-hint')
    s.apply('echo', 'physical', 40)
    expect(s.interact('echo', 'seal')).toBe('sealed')
    expect(Session.restore(s.serialize()).world.get('player')?.components.inventory?.relic).toBe(1)
  })
})
