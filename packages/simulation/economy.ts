import type { World } from '@eldermoss/core'
import { materials, awardProfession, nowSeconds } from './professions.ts'

export type Text = readonly [string, string]
export type Item = { id: string; name: Text; category: 'material' | 'component' | 'food' | 'tool' | 'quest'; description: Text }
export const items: readonly Item[] = [
  ...materials.map((m): Item => ({ id: m.id, name: [m.name[0], m.name[1]], category: 'material', description: [m.source[0], m.source[1]] })),
  { id: 'plank', name: ['Deszka', 'Plank'], category: 'component', description: ['Feldolgozott fa', 'Processed wood'] },
  { id: 'stone-blade', name: ['Kőpenge', 'Stone blade'], category: 'component', description: ['Megmunkált kő', 'Worked stone'] },
  { id: 'cord', name: ['Zsinór', 'Cord'], category: 'component', description: ['Növényi rostból', 'Plant fibre cord'] },
  { id: 'resin-binder', name: ['Gyantakötő', 'Resin binder'], category: 'component', description: ['Természetes kötőanyag', 'Natural binder'] },
  { id: 'herb-seed', name: ['Gyógyfűmag', 'Herb seed'], category: 'material', description: ['Anna kertjébe ültethető', 'Plant in Anna’s garden'] },
  { id: 'stone-knife', name: ['Kőkés', 'Stone knife'], category: 'tool', description: ['Kezdetleges szerszám; bónusz később', 'Basic tool; bonuses later'] },
  { id: 'lantern', name: ['Lámpás', 'Lantern'], category: 'quest', description: ['A gyökérpecsét kulcsa', 'Key to the root seal'] },
  { id: 'herb-tea', name: ['Gyógytea', 'Herbal tea'], category: 'food', description: ['Fogyasztási hatás később', 'Consumption effects later'] },
  { id: 'herb-soup', name: ['Erdei leves', 'Forest soup'], category: 'food', description: ['Fogyasztási hatás később', 'Consumption effects later'] },
  { id: 'oath', name: ['Eira útmutatása', 'Eira’s guidance'], category: 'quest', description: ['Történeti tárgy', 'Story item'] },
  { id: 'relic', name: ['Gyökérereklye', 'Root relic'], category: 'quest', description: ['A tisztás ereklyéje', 'Glade relic'] },
]
export type Recipe = { id: string; station: string; output: string; amount: number; inputs: Readonly<Record<string, number>>; xp: number }
export const recipes: readonly Recipe[] = [
  { id: 'plank', station: 'smith', output: 'plank', amount: 2, inputs: { wood: 2 }, xp: 10 },
  { id: 'stone-blade', station: 'smith', output: 'stone-blade', amount: 1, inputs: { stone: 2, flint: 1 }, xp: 10 },
  { id: 'lantern', station: 'smith', output: 'lantern', amount: 1, inputs: { wood: 4, stone: 2 }, xp: 20 },
  { id: 'stone-knife', station: 'smith', output: 'stone-knife', amount: 1, inputs: { plank: 1, 'stone-blade': 1, cord: 1, 'resin-binder': 1 }, xp: 25 },
  { id: 'cord', station: 'merchant', output: 'cord', amount: 1, inputs: { reed: 2, 'moss-fiber': 1 }, xp: 10 },
  { id: 'resin-binder', station: 'merchant', output: 'resin-binder', amount: 1, inputs: { resin: 1, bark: 1 }, xp: 10 },
  { id: 'herb-seed', station: 'merchant', output: 'herb-seed', amount: 2, inputs: { 'wild-herb': 1 }, xp: 5 },
  { id: 'herb-tea', station: 'cook', output: 'herb-tea', amount: 1, inputs: { herb: 1 }, xp: 10 },
  { id: 'herb-soup', station: 'cook', output: 'herb-soup', amount: 1, inputs: { herb: 2, 'wild-herb': 1 }, xp: 15 },
]
export const farmer = 'villager-anna'
export const stations: Record<string, Text> = {
  smith: ['Bram műhelye', 'Bram’s forge'],
  merchant: ['Orin műhelye', 'Orin’s workshop'],
  cook: ['Mira konyhája', 'Mira’s kitchen'],
  [farmer]: ['Anna kertje', 'Anna’s garden'],
}
export const inventory = (world: World) => world.get('player')?.components.inventory ?? {}
export function stacks(world: World) {
  const bag = inventory(world)
  return items.filter((item) => (bag[item.id] ?? 0) > 0).map((item) => ({ ...item, count: bag[item.id] }))
}
export function recipeState(world: World, r: Recipe) {
  const bag = inventory(world)
  const inputs = Object.entries(r.inputs).map(([id, need]) => ({ id, need, have: bag[id] ?? 0 }))
  return { inputs, ready: inputs.every((x) => x.have >= x.need), owned: bag[r.output] ?? 0 }
}
export function craft(world: World, station: string, id: string) {
  const recipe = recipes.find((r) => r.id === id && r.station === station)
  if (!recipe || !world.get(station)) return 'invalid'
  const state = recipeState(world, recipe)
  if (!state.ready) return 'materials'
  const bag = { ...inventory(world) }
  const next = state.owned + recipe.amount
  if (!Number.isSafeInteger(next)) return 'bag-full'
  if (bag.garden && bag.herb) bag['farm-harvested'] = 1 // Preserve the completed legacy garden quest before consuming herbs.
  for (const { id, need } of state.inputs) bag[id] -= need
  bag[recipe.output] = next
  awardProfession(world, bag, 'crafting', recipe.xp)
  world.set('player', 'inventory', bag)
  return 'crafted'
}
export type CraftNode = { id: string; amount: number; station?: string; children: CraftNode[] }
export function craftingTree(id: string, amount = 1, ancestors: readonly string[] = []): CraftNode {
  const recipe = recipes.find((r) => r.output === id)
  if (!recipe || ancestors.includes(id)) return { id, amount, children: [] }
  const batches = Math.ceil(amount / recipe.amount)
  return { id, amount, station: recipe.station, children: Object.entries(recipe.inputs).map(([child, n]) => craftingTree(child, n * batches, [...ancestors, id])) }
}
export const crops = [
  { id: 'herb', input: 'herb-seed', alternative: 'wild-herb', output: 'herb', amount: 3, seconds: 45 },
  { id: 'reed', input: 'reed', alternative: 'reed', output: 'reed', amount: 3, seconds: 30 },
] as const
export const farmSlots = 4
export function plotState(world: World, slot: number, now = nowSeconds()) {
  const timers = world.get('player')?.components.timers ?? {}
  const crop = crops.find((c) => timers[`farm-${slot}-${c.id}`] !== undefined)
  const readyAt = crop ? timers[`farm-${slot}-${crop.id}`] : 0
  return { slot, crop, remaining: Math.max(0, readyAt - now) }
}
export function plantCrop(world: World, slot: number, cropId: string, now = nowSeconds()) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= farmSlots || plotState(world, slot, now).crop) return 'invalid'
  const crop = crops.find((c) => c.id === cropId)
  if (!crop) return 'invalid'
  const bag = { ...inventory(world) }
  const input = (bag[crop.input] ?? 0) > 0 ? crop.input : crop.alternative
  if (!(bag[input] > 0)) return 'materials'
  bag[input] -= 1
  bag.garden = 1
  awardProfession(world, bag, 'farming', 10)
  world.set('player', 'inventory', bag)
  world.set('player', 'timers', { ...world.get('player')?.components.timers, [`farm-${slot}-${crop.id}`]: now + crop.seconds })
  return 'planted'
}
export function harvestCrop(world: World, slot: number, now = nowSeconds()) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= farmSlots) return 'invalid'
  const { crop, remaining } = plotState(world, slot, now)
  if (!crop) return 'plant-first'
  if (remaining > 0) return 'growing'
  const bag = { ...inventory(world) }
  const next = (bag[crop.output] ?? 0) + crop.amount
  if (!Number.isSafeInteger(next)) return 'bag-full'
  bag[crop.output] = next
  if (crop.id === 'herb') bag['farm-harvested'] = 1
  awardProfession(world, bag, 'farming', 10)
  const timers = { ...world.get('player')?.components.timers }
  delete timers[`farm-${slot}-${crop.id}`]
  world.set('player', 'inventory', bag)
  world.set('player', 'timers', timers)
  return 'harvested'
}
