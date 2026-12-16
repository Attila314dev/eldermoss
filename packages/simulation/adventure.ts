import type { World } from '@eldermoss/core'

export type Action = 'gather' | 'craft' | 'plant' | 'harvest' | 'speak' | 'seal'
export function adventure(world: World, target: string, action: Action): string {
  const hero = world.get('player')
  const obj = world.get(target)
  if (!hero || !obj) return 'missing'
  const bag = { ...hero.components.inventory }
  const count = (id: string) => bag[id] ?? 0
  const add = (id: string, n: number) => { bag[id] = count(id) + n }
  const finish = (result: string) => { world.set('player', 'inventory', bag); return result }
  if (action === 'gather' && ['tree', 'rock'].includes(obj.kind)) {
    const marker = 'gathered-' + target
    if (count(marker)) return 'depleted'
    add(marker, 1)
    add(obj.kind === 'tree' ? 'wood' : 'stone', 2)
    return finish('gathered')
  }
  if (action === 'craft' && target === 'hearth') {
    if (count('lantern')) return 'already'
    if (count('wood') < 4 || count('stone') < 2) return 'materials'
    add('wood', -4); add('stone', -2); add('lantern', 1)
    return finish('crafted')
  }
  if (action === 'plant' && target === 'pool') {
    if (count('garden')) return 'already'
    if (count('wood') < 2) return 'materials'
    add('wood', -2); add('garden', 1)
    return finish('planted')
  }
  if (action === 'harvest' && target === 'pool') {
    if (!count('garden')) return 'plant-first'
    if (count('herb')) return 'already'
    add('herb', 1)
    return finish('harvested')
  }
  if (action === 'speak' && target === 'eira') {
    if (obj.components.health?.value !== 100) return 'heal-first'
    if (count('oath')) return 'already'
    add('oath', 1)
    return finish('oath')
  }
  if (action === 'seal' && target === 'echo') {
    if (count('relic')) return 'already'
    if (!count('oath') || !count('lantern') || obj.components.health?.value !== 100) return 'seal-hint'
    add('relic', 1)
    return finish('sealed')
  }
  return 'invalid'
}
