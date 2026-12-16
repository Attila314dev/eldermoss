import { describe, expect, it } from 'vitest'
import { quests, questState, questTarget } from '../../packages/simulation/quests.ts'
import { professionState } from '../../packages/simulation/professions.ts'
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

describe('Quest tracker', () => {
  it('resolves reachable unharvested resources and keeps consumed crafting steps complete', () => {
    const s = Session.start()
    const roots = quests.find((q) => q.id === 'roots')
    if (!roots) throw Error('missing quest')
    expect(questState(s, roots).next?.id).toBe('heal')
    approach(s, 'eira')
    s.apply('eira', 'healing', 40)
    expect(questState(s, roots).next?.id).toBe('talk')
    s.interact('eira', 'speak')
    for (let i = 0; i < 2; i++) {
      const next = questState(s, roots).next
      if (!next) throw Error('missing step')
      expect(next.id).toBe('wood')
      const target = questTarget(s, next)
      if (!target) throw Error('missing tree')
      expect(target).toBeTruthy()
      approach(s, target)
      expect(s.interact(target, 'gather')).toBe('gathered')
    }
    const next = questState(s, roots).next
      if (!next) throw Error('missing step')
    expect(next.id).toBe('stone')
    const rock = questTarget(s, next)
    if (!rock) throw Error('missing rock')
    approach(s, rock)
    s.interact(rock, 'gather')
    expect(questState(s, roots).next?.id).toBe('craft')
    approach(s, 'hearth')
    s.interact('hearth', 'craft')
    expect(questState(s, roots).next?.id).toBe('guardian')
    expect(questState(Session.restore(s.serialize()), roots).completed).toBe(5)
    approach(s, 'echo')
    s.apply('echo', 'physical', 40)
    s.interact('echo', 'seal')
    expect(questState(s, roots).done).toBe(true)
  })
})

describe('Professions and gathering', () => {
  it('awards materials and XP only once, restores progress, and preserves legacy credit', () => {
    const s = Session.start()
    approach(s, 'oak')
    expect(s.interact('oak', 'gather')).toBe('gathered')
    expect(s.interact('oak', 'gather')).toBe('depleted')
    expect(s.world.get('player')?.components.inventory?.bark).toBe(1)
    expect(professionState(s.world, 'woodcutting').xp).toBe(10)
    approach(s, 'pine')
    expect(s.interact('pine', 'gather')).toBe('gathered')
    expect(professionState(s.world, 'woodcutting').level).toBe(2)
    approach(s, 'moss')
    expect(s.interact('moss', 'forage')).toBe('gathered')
    expect(s.interact('moss', 'gather')).toBe('gathered')
    expect(professionState(s.world, 'mining').xp).toBe(10)
    const restored = Session.restore(s.serialize())
    expect(restored.world.get('player')?.components.inventory?.['moss-fiber']).toBe(2)
    expect(professionState(restored.world, 'herbalism').xp).toBe(10)
    const old = Session.start()
    old.world.set('player', 'inventory', { wood: 2, 'gathered-oak': 1 })
    expect(professionState(old.world, 'woodcutting').xp).toBe(10)
    approach(old, 'pine')
    old.interact('pine', 'gather')
    expect(professionState(old.world, 'woodcutting').xp).toBe(20)
  })
})
