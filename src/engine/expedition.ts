import { type Game, type Item, type Cost, add, earn, mats } from './journey.ts'
export const routeNames = [
  'ford',
  'bramble',
  'quarry',
  'den',
  'seed',
  'spring',
  'grove',
  'cache',
  'slope',
] as const
const drops: Item[] = ['dew', 'berry', 'ore', 'coin', 'leaf', 'berry', 'wood', 'coin', 'dew']
export function startRun(s: Game, seed: number) {
  if (s.runActive || !s.met[s.region]) return false
  s.runSeed = seed >>> 0
  s.runActive = true
  s.runStep = 0
  s.runHp = 6
  s.runRegion = s.region
  s.runBuddy = s.buddy
  s.runLoot = Array(8).fill(0)
  s.runBoost = 0
  return true
}
function mix(x: number) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}
export function forks(s: Game) {
  const key = mix(s.runSeed + s.runStep * 239 + s.runRegion * 37),
    first = key % 9
  return [first, (first + 1 + (mix(key + 1) % 8)) % 9].map((id, i) => {
    const n = mix(key + 713 * (i + 1))
    const affinity = id % 3 === s.runBuddy % 3
    const risk = id === 5 ? -2 : id === 4 ? 0 : id === 7 ? 3 : (n % 3) + 1
    const cost = risk <= 0 ? risk : Math.max(0, risk - (affinity ? 1 : 0) - (s.runBoost > 0 ? 1 : 0))
    return {
      id,
      cost,
      affinity,
      drop: drops[id],
      qty: Math.max(1, risk + 1) + (affinity ? 1 : 0) + Math.floor(s.runRegion / 2),
    }
  })
}
export function spoils(s: Game): Cost {
  const c: Cost = {}
  mats.forEach((k) => {
    const n = s.runLoot[mats.indexOf(k)]
    if (n) c[k] = n
  })
  return c
}
export function stepRun(s: Game, choice: number) {
  if (!s.runActive || s.runStep >= 7 || ![0, 1].includes(choice)) return false
  const card = forks(s)[choice]
  s.runHp = Math.min(6, s.runHp - card.cost)
  if (s.runHp <= 0) {
    s.runHp = 0
    s.runActive = false
    s.runLoot.fill(0)
    return true
  }
  s.runStep++
  s.runBest = Math.max(s.runBest, s.runStep)
  s.runBoost = card.id === 4 ? 2 : Math.max(0, s.runBoost - 1)
  s.runLoot[mats.indexOf(card.drop)] += card.qty
  if (s.runStep === 7) s.runLoot[7] += 1
  return true
}
export function returnRun(s: Game) {
  if (!s.runActive) return false
  if (s.runStep === 7) s.runWins++
  if (s.runStep) {
    add(s, spoils(s))
    earn(s, s.runStep * 4, 0)
  }
  s.runActive = false
  s.runLoot.fill(0)
  return true
}
