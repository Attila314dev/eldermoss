// The adventure state is intentionally independent of the renderer & wall clock.
export const mats = ['berry', 'wood', 'ore', 'leaf', 'dew', 'coin', 'tea', 'spark'] as const
export type Item = (typeof mats)[number]
export type Cost = Partial<Record<Item, number>>
export type Area = 'wild' | 'ruin' | 'home'
export type Lang = 'hu' | 'en'
export const guides = ['Eira', 'Corvin', 'Bram', 'Ilyen', 'Astrid', 'Thorne']
export const names = [
  'Eira',
  'Nessa',
  'Ilyen',
  'Corvin',
  'Olli',
  'Enna',
  'Bram',
  'Runa',
  'Milo',
  'Ilyen',
  'Yrsa',
  'Fenn',
  'Astrid',
  'Linn',
  'Saga',
  'Thorne',
  'Ivo',
  'Nessa',
]
export const pets = [
  'Mossling',
  'Lumini',
  'Pebble',
  'Solari',
  'Myco',
  'Emberfin',
  'Orbis',
  'Vesper',
  'Kindle',
  'Slate',
  'Tuft',
  'Cirra',
  'Quill',
  'Bloom',
  'Nox',
  'Pip',
  'Rime',
  'Drift',
  'Zephyr',
  'Nim',
  'Tock',
  'Lyra',
  'Nova',
  'Jade',
]
export const skills = ['gather', 'chop', 'mine', 'herb', 'craft', 'bond', 'farm', 'combat'] as const
export const bosses = [13, 20, 21, 22, 23, 24]
export const targets = [3, 5, 4, 6, 7, 8]
export const materialCosts: Cost[] = [
  { wood: 3, ore: 2 },
  { wood: 2, leaf: 4 },
  { ore: 5, wood: 2 },
  { leaf: 5, dew: 3 },
  { ore: 4, dew: 4 },
  { wood: 4, ore: 4, dew: 3 },
]
export const recipes = [
  'pin',
  'tea',
  'jacket',
  'lantern',
  'house',
  'food',
  'antidote',
  'boots',
  'amulet',
  'dew',
] as const
export type Recipe = (typeof recipes)[number]
export const costs: Record<Recipe, Cost> = {
  pin: materialCosts[0],
  tea: { berry: 2, leaf: 1 },
  jacket: { wood: 4, leaf: 4, coin: 3 },
  lantern: { ore: 4, wood: 2, coin: 4 },
  house: { wood: 6, ore: 4 },
  food: { berry: 3, leaf: 2 },
  antidote: { leaf: 3, berry: 1 },
  boots: { ore: 4, wood: 2 },
  amulet: { ore: 3, dew: 2 },
  dew: { leaf: 2, berry: 2 },
}
export const trials = ['feed', 'antidote', 'boots', 'evolve', 'amulet', 'village']
export const favCosts: Cost[] = [
  { berry: 3, wood: 1 },
  { leaf: 3 },
  { ore: 4 },
  { tea: 2 },
  { wood: 5, dew: 2 },
]
export const base = (lang: Lang = 'hu', now = Date.now()) => ({
  v: 3,
  lang,
  created: now,
  stamp: now,
  play: 0,
  region: 0,
  area: 'wild' as Area,
  x: 560,
  y: 748,
  hp: 64,
  xp: 0,
  bag: { berry: 0, wood: 0, ore: 0, leaf: 0, dew: 0, coin: 3, tea: 2, spark: 0 },
  skill: Array<number>(8).fill(0),
  intro: false,
  met: Array<boolean>(6).fill(false),
  answer: Array<number>(6).fill(0),
  fixed: Array<boolean>(6).fill(false),
  valves: Array<number>(6).fill(0),
  route: Array<number>(6).fill(0),
  relic: Array<boolean>(6).fill(false),
  seals: Array<number>(6).fill(0),
  guard: Array<boolean>(6).fill(false),
  done: 0,
  chats: Array<boolean>(18).fill(false),
  fav: Array<boolean>(30).fill(false),
  gear: [] as Recipe[],
  gearRegion: [] as number[],
  bond: Array<number>(24).fill(0),
  stage: Array<number>(24).fill(0),
  pets: [0],
  buddy: 0,
  helper: -1,
  jobAt: now,
  job: 'wood' as Item,
  garden: 0,
  harvest: 0,
  snacks: 0,
  timers: {} as Record<string, number>,
  defeated: 0,
  epilogue: false,
  sound: false,
  reduce: false,
  assist: false,
  deaths: 0,
  treasures: [] as string[],
  hints: 0,
  runSeed: 0,
  runStep: 0,
  runHp: 6,
  runActive: false,
  runRegion: 0,
  runBuddy: 0,
  runLoot: Array<number>(8).fill(0),
  runBest: 0,
  runWins: 0,
  runBoost: 0,
})
export type Game = ReturnType<typeof base>
export const level = (s: Game) => 1 + Math.floor(Math.sqrt(s.xp / 35))
export const maxHP = (s: Game) => 56 + level(s) * 8 + (s.gear.includes('jacket') ? 24 : 0)
export const attack = (s: Game) =>
  6 +
  Math.floor(level(s) * 1.3) +
  (s.gear.includes('lantern') ? 5 : 0) +
  (s.gear.includes('amulet') ? 4 : 0)
export const rank = (n: number) => 1 + Math.floor(Math.sqrt(n / 4))
export function has(s: Game, cost: Cost) {
  return mats.every((m) => s.bag[m] >= (cost[m] || 0))
}
export function add(s: Game, c: Cost, sign = 1) {
  for (const k of mats) s.bag[k] = Math.min(999999, s.bag[k] + sign * (c[k] || 0))
}
export function pay(s: Game, c: Cost) {
  if (!has(s, c)) return false
  add(s, c, -1)
  return true
}
export function earn(s: Game, xp: number, skill: number) {
  const old = maxHP(s)
  s.xp += xp
  s.skill[skill]++
  s.hp += maxHP(s) - old
}
export function ready(s: Game, r = s.region) {
  switch (r) {
    case 0:
      return s.bond[0] > 0
    case 1:
      return s.gear.includes('antidote')
    case 2:
      return s.gear.includes('boots')
    case 3:
      return s.stage.some((n) => n > 0)
    case 4:
      return s.gear.includes('amulet')
    default:
      return s.gear.includes('house') && s.harvest > 0 && s.bond[0] > 0 && s.fav.some(Boolean)
  }
}
export function stage(s: Game, r = s.region) {
  if (s.done > r) return 'clear'
  if (!s.met[r]) return 'talk'
  if (!ready(s, r)) return 'trial'
  if (!s.fixed[r]) return 'craft'
  if (s.area !== 'ruin') return 'enter'
  if (!s.relic[r]) return 'echo'
  if (s.seals[r] !== 3) return 'sentinels'
  if (s.route[r] !== 3) return 'pipes'
  if (!s.guard[r]) return 'boss'
  return 'repair'
}
export function moveTo(s: Game, area: Area, r = s.region) {
  if (
    !Number.isInteger(r) ||
    r < 0 ||
    r > 5 ||
    r > s.done ||
    (area === 'ruin' && !(s.met[r] && s.fixed[r] && ready(s, r)))
  )
    return false
  s.region = r
  s.area = area
  s.x = 560
  s.y = area === 'ruin' ? 934 : 748
  return true
}
export function talk(s: Game, choice: number) {
  const r = s.region
  if (s.met[r] || s.area !== 'wild' || ![1, 2].includes(choice)) return false
  s.met[r] = true
  s.chats[3 * r] = true
  s.answer[r] = choice
  add(s, choice === 1 ? { tea: 1 } : { coin: 3 })
  earn(s, 10, 5)
  return true
}
export function craftCost(s: Game, k: Recipe) {
  return k === 'pin' ? materialCosts[s.region] : costs[k]
}
export function craft(s: Game, k: Recipe) {
  const r = s.region
  if (
    s.gear.includes(k) ||
    (k === 'pin' && (!s.met[r] || s.fixed[r])) ||
    (k === 'antidote' && r !== 1) ||
    (k === 'boots' && r !== 2) ||
    (k === 'amulet' && r !== 4) ||
    !pay(s, craftCost(s, k))
  )
    return false
  if (k === 'pin') s.fixed[r] = true
  else if (k === 'tea' || k === 'dew') s.bag[k]++
  else if (k === 'food') s.snacks++
  else {
    s.gear.push(k)
    s.gearRegion.push(r)
    if (k === 'jacket') s.hp += 24
  }
  earn(s, 14, 4)
  return true
}
export function heal(s: Game) {
  if (s.hp >= maxHP(s) || !pay(s, { tea: 1 })) return false
  s.hp = Math.min(maxHP(s), s.hp + 40)
  return true
}
export function feed(s: Game, i: number) {
  if (!s.pets.includes(i) || !pay(s, { berry: 1 })) return false
  s.bond[i]++
  earn(s, 4, 5)
  return true
}
export function evoCost(s: Game, i: number): Cost {
  return s.stage[i] === 0 ? { dew: 2, leaf: 3 } : { spark: 2, dew: 4, coin: 10 }
}
export function evolve(s: Game, i: number) {
  if (
    !s.pets.includes(i) ||
    s.stage[i] >= 2 ||
    s.bond[i] < (s.stage[i] + 1) * 3 ||
    !pay(s, evoCost(s, i))
  )
    return false
  s.stage[i]++
  earn(s, 36, 5)
  return true
}
export function adopt(s: Game, i: number) {
  if (
    i < 0 ||
    !Number.isInteger(i) ||
    i >= 4 * (s.region + 1) ||
    i < s.region * 4 ||
    s.pets.includes(i) ||
    !s.snacks
  )
    return false
  s.pets.push(i)
  s.snacks--
  earn(s, 12, 5)
  return true
}
export function favour(s: Game, i: number) {
  if (
    i < 0 ||
    i > 29 ||
    Math.floor(i / 5) !== s.region ||
    s.fav[i] ||
    !s.met[s.region] ||
    !pay(s, favCosts[i % 5])
  )
    return false
  s.fav[i] = true
  add(s, { coin: 6, dew: 1, spark: i % 5 === 4 ? 1 : 0 })
  earn(s, 25, 5)
  return true
}
export function garden(s: Game, now: number) {
  if (!s.garden) {
    if (!pay(s, { berry: 1 })) return false
    s.garden = now + 45000
  } else {
    if (now < s.garden) return false
    s.harvest++
    s.garden = 0
    add(s, { berry: 5, leaf: 2, dew: 1 })
    earn(s, 14, 6)
  }
  return true
}
export const jobPeriod = (s: Game) => 60000 / (1 + (s.stage[s.helper] || 0) * 0.5)
export function collect(s: Game, now: number, claim = false) {
  if (s.helper < 0 || now < s.jobAt) return 0
  const n = Math.floor(Math.min(now - s.jobAt, 8 * 3600000) / jobPeriod(s))
  if (claim && n > 0) {
    s.jobAt = now - ((now - s.jobAt) % jobPeriod(s))
    add(s, { [s.job]: n })
  }
  return n
}
export function gather(s: Game, id: string, m: Item, now: number): Cost | null {
  const slot = mats.indexOf(m)
  if (slot < 0 || slot > 4 || (s.timers[id] || 0) > now) return null
  const reward: Cost = {
    [m]: (slot === 4 ? 1 : 2) + Math.min(2, Math.floor(rank(s.skill[Math.min(3, slot)]) / 3)),
  }
  s.timers[id] = now + (slot === 4 ? 25000 : 13500)
  add(s, reward)
  earn(s, 5, Math.min(3, slot))
  return reward
}
// Each junction diverts a fraction back to the roots. Three binary taps per bank.
export const tapMask = (i: number, tap: number) =>
  [
    [1, 2, 4],
    [3, 6, 4],
    [3, 7, 6],
  ][i][tap]
export const pipeTarget = (r: number, i: number) => [5, 3, 6, 1, 2, 4][(r + i * 2) % 6]
export function turn(s: Game, tap: number) {
  const r = s.region,
    i = s.route[r]
  if (
    !s.relic[r] ||
    s.seals[r] !== 3 ||
    s.area !== 'ruin' ||
    i >= 3 ||
    tap < 0 ||
    tap > 2 ||
    !Number.isInteger(tap)
  )
    return false
  s.valves[r] ^= tapMask(i, tap)
  if (s.valves[r] === pipeTarget(r, i)) {
    s.valves[r] = 0
    s.route[r]++
    earn(s, 12, 4)
  }
  return true
}
export function finish(s: Game) {
  const r = s.region
  if (
    s.area !== 'ruin' ||
    r !== s.done ||
    !s.guard[r] ||
    s.route[r] !== 3 ||
    !s.fixed[r] ||
    !ready(s, r)
  )
    return false
  s.done++
  s.hp = maxHP(s)
  add(s, { coin: 18, spark: 2, tea: 2 })
  earn(s, 80, 7)
  return true
}
