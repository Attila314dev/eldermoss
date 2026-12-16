import { gatheringRemaining, gatheringSource, type GatheringAction } from './professions.ts'
import { farmer } from './economy.ts'
import { regionAt } from './regions.ts'
import type { Session } from './index.ts'

export type Text = readonly [string, string]
type Requirement =
  | { type: 'item'; item: string; amount: number; target: string }
  | { type: 'resource'; item: string; amount: number; kind: string; bypass: string; action?: GatheringAction }
  | { type: 'health'; target: string; bypass?: string }
  | { type: 'heat'; target: string }
export type QuestStep = { id: string; title: Text; requirement: Requirement }
export type QuestDefinition = { id: string; title: Text; category: Text; steps: readonly QuestStep[] }
export const quests: readonly QuestDefinition[] = [
  { id: 'roots', title: ['A gyökerek titka', 'Secret of the roots'], category: ['Fő küldetés', 'Main quest'], steps: [
    { id: 'heal', title: ['Gyógyítsd meg Eirát', 'Heal Eira'], requirement: { type: 'health', target: 'eira', bypass: 'oath' } },
    { id: 'talk', title: ['Beszélj Eirával', 'Talk to Eira'], requirement: { type: 'item', item: 'oath', amount: 1, target: 'eira' } },
    { id: 'wood', title: ['Gyűjts fát', 'Gather wood'], requirement: { type: 'resource', item: 'wood', amount: 4, kind: 'tree', bypass: 'lantern' } },
    { id: 'stone', title: ['Gyűjts követ', 'Gather stone'], requirement: { type: 'resource', item: 'stone', amount: 2, kind: 'rock', bypass: 'lantern' } },
    { id: 'craft', title: ['Készíts lámpást a tábortűznél (4 fa, 2 kő)', 'Craft a lantern at the campfire (4 wood, 2 stone)'], requirement: { type: 'item', item: 'lantern', amount: 1, target: 'hearth' } },
    { id: 'guardian', title: ['Állítsd helyre az élőholt életerejét', 'Restore the undead guardian'], requirement: { type: 'health', target: 'echo', bypass: 'relic' } },
    { id: 'seal', title: ['Oldd fel a gyökérpecsétet', 'Unlock the root seal'], requirement: { type: 'item', item: 'relic', amount: 1, target: 'echo' } },
  ] },
  { id: 'garden', title: ['Tóparti kert', 'Lakeside garden'], category: ['Mellékküldetés', 'Side quest'], steps: [
    { id: 'wood', title: ['Gyűjts fát', 'Gather wood'], requirement: { type: 'resource', item: 'wood', amount: 2, kind: 'tree', bypass: 'garden' } },
    { id: 'plant', title: ['Telepíts kertet a tónál (2 fa)', 'Plant a garden by the pond (2 wood)'], requirement: { type: 'item', item: 'garden', amount: 1, target: 'pool' } },
    { id: 'harvest', title: ['Szüretelj gyógyfüvet', 'Harvest a herb'], requirement: { type: 'item', item: 'herb', amount: 1, target: 'pool' } },
  ] },
  { id: 'trial', title: ['A tisztás próbája', 'Trial of the glade'], category: ['Mesterpróba', 'Mastery trial'], steps: [
    { id: 'heal', title: ['Gyógyítsd meg Eirát', 'Heal Eira'], requirement: { type: 'health', target: 'eira' } },
    { id: 'echo', title: ['Töltsd fel az élőholt életerejét', 'Restore the undead to full health'], requirement: { type: 'health', target: 'echo' } },
    { id: 'water', title: ['Oltsd el a tábortüzet', 'Put out the campfire'], requirement: { type: 'heat', target: 'hearth' } },
  ] },
]

export function questState(session: Session, quest: QuestDefinition) {
  const bag = session.world.get('player')?.components.inventory ?? {}
  const extended = Boolean(session.world.get('smith'))
  if (extended && quest.id === 'roots') quest = { ...quest, steps: quest.steps.map((step) => step.id === 'craft' ? { ...step, title: ['Készíts lámpást Bramnál (4 fa, 2 kő)', 'Craft a lantern at Bram’s forge (4 wood, 2 stone)'], requirement: { type: 'item', item: 'lantern', amount: 1, target: 'smith' } } : step) }
  if (extended && quest.id === 'garden') quest = { ...quest, title: ['Anna kertje', 'Anna’s garden'], steps: [
    { id: 'seed', title: ['Gyűjts vadon termő gyógyfüvet', 'Gather wild herbs'], requirement: { type: 'resource', item: 'wild-herb', amount: 1, kind: 'tree', action: 'forage', bypass: 'garden' } },
    { id: 'plant', title: ['Ültess gyógyfüvet Anna kertjében', 'Plant herbs in Anna’s garden'], requirement: { type: 'item', item: 'garden', amount: 1, target: farmer } },
    { id: 'harvest', title: ['Arasd le az érett gyógyfüvet', 'Harvest mature herbs'], requirement: { type: 'item', item: 'herb', amount: 1, target: farmer } },
  ] }
  const steps = quest.steps.map((step) => {
    const r = step.requirement
    let current = 0
    let total = 1
    if (r.type === 'item' || r.type === 'resource') {
      total = r.amount
      current = bag[r.item] ?? 0
      if (quest.id === 'garden' && step.id === 'harvest' && bag['farm-harvested']) current = total
      if (r.type === 'resource' && bag[r.bypass]) current = total
    } else if (r.type === 'health') {
      const hp = session.world.get(r.target)?.components.health
      total = hp?.max ?? 1
      current = r.bypass && bag[r.bypass] ? total : hp?.value ?? 0
    } else {
      current = Number(session.world.get(r.target)?.components.heat === 0)
    }
    current = Math.min(total, current)
    return { ...step, current, total, done: current === total }
  })
  const completed = steps.filter((step) => step.done).length
  return { quest, steps, completed, done: completed === steps.length, next: steps.find((step) => !step.done) }
}

export function questTarget(session: Session, step: QuestStep): string | undefined {
  const r = step.requirement
  if (r.type !== 'resource') return session.world.get(r.target) ? r.target : undefined
  const action = r.action ?? 'gather'
  let best: { id: string; length: number } | undefined
  let remote = false
  for (const e of session.world.all) {
    if (e.kind !== r.kind || !e.components.position || regionAt(e.components.position) !== 'forest' || !gatheringSource(e, action)?.yields[r.item] || gatheringRemaining(session.world, e.id, action) > 0) continue
    if (regionAt(e.components.position) !== session.region) { remote = true; continue }
    const path = session.route(e.components.position)
    if (path && (!best || path.length < best.length)) best = { id: e.id, length: path.length }
  }
  return best?.id ?? (remote ? session.gate : undefined)
}
