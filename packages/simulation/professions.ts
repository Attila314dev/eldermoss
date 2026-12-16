import type { Entity, World } from '@eldermoss/core'
import catalog from '../content/gathering.json' with { type: 'json' }

export type GatheringAction = 'gather' | 'forage'
type Bag = Record<string, number>
type Source = {
  action: string; kind: string; target?: string; profession: string; xp: number; respawnSeconds: number
  yields: Record<string, number | undefined>
}
const sources: readonly Source[] = catalog.sources
export const professions = catalog.professions
export const materials = catalog.materials
const thresholds = catalog.thresholds

export function gatheringSource(entity: Entity, action: GatheringAction) {
  return sources.find((s) => s.action === action && s.kind === entity.kind && s.target === entity.id)
    ?? sources.find((s) => s.action === action && s.kind === entity.kind && !s.target)
}
export function gatheringMarker(id: string, action: GatheringAction) {
  return (action === 'gather' ? 'gathered-' : 'foraged-') + id
}
export const nowSeconds = () => Math.floor(Date.now() / 1000)
export function gatheringRemaining(world: World, id: string, action: GatheringAction, now = nowSeconds()) {
  const marker = gatheringMarker(id, action)
  return Math.max(0, (world.get('player')?.components.timers?.[marker] ?? 0) - now)
}
export function professionXP(world: World, id: string) {
  const bag = world.get('player')?.components.inventory ?? {}
  if (bag['xp-' + id] !== undefined) return bag['xp-' + id]
  // Existing Genesis/Roots saves: credit activities completed before professions existed.
  if (id === 'crafting') return bag.lantern ? 20 : 0
  if (id === 'farming') return (bag.garden ? 10 : 0) + (bag.herb ? 10 : 0)
  return world.all.reduce((xp, entity) => {
    for (const action of ['gather', 'forage'] as const) {
      const source = gatheringSource(entity, action)
      if (source?.profession === id && bag[gatheringMarker(entity.id, action)]) xp += source.xp
    }
    return xp
  }, 0)
}
export function professionState(world: World, id: string) {
  const xp = professionXP(world, id)
  const level = thresholds.filter((n) => xp >= n).length
  return { xp, level, floor: thresholds[level - 1] ?? 0, next: thresholds[level] }
}
export function awardProfession(world: World, bag: Bag, id: string, amount: number) {
  if (!professions.some((p) => p.id === id)) throw Error('Unknown profession')
  bag['xp-' + id] = Math.min(1_000_000, professionXP(world, id) + amount)
}
export function gather(world: World, entity: Entity, action: GatheringAction, now = nowSeconds()): string {
  const source = gatheringSource(entity, action)
  if (!source) return 'invalid'
  const bag = { ...world.get('player')?.components.inventory }
  const marker = gatheringMarker(entity.id, action)
  if (gatheringRemaining(world, entity.id, action, now) > 0) return 'depleted'
  if (marker.length > 48) return 'invalid'
  bag[marker] = 1
  for (const [id, amount] of Object.entries(source.yields)) {
    if (amount === undefined) continue
    const next = (bag[id] ?? 0) + amount
    if (!Number.isSafeInteger(next)) return 'bag-full'
    bag[id] = next
  }
  awardProfession(world, bag, source.profession, source.xp)
  if (Object.keys(bag).length > 4096) return 'bag-full'
  world.set('player', 'inventory', bag)
  world.set('player', 'timers', { ...world.get('player')?.components.timers, [marker]: now + source.respawnSeconds })
  return 'gathered'
}
