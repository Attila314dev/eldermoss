import { base, type Game, recipes, mats, maxHP } from '../engine/journey.ts'
import { walkable } from '../engine/map.ts'
function requireValid(value: unknown): asserts value {
  if (!value) throw Error('Invalid save')
}
const natural = (x: unknown) => Number.isSafeInteger(x) && Number(x) >= 0
function checksum(raw: string) {
  let n = 2166136261
  for (let i = 0; i < raw.length; i++) n = Math.imul(n ^ raw.charCodeAt(i), 16777619)
  return (n >>> 0).toString(16)
}
export function pack(s: Game) {
  const data = JSON.stringify(s)
  return JSON.stringify({ game: 'Eldermoss', data, hash: checksum(data) })
}
export function parse(raw: string): Game {
  requireValid(raw.length < 1500000)
  const box = JSON.parse(raw)
  requireValid(
    box?.game === 'Eldermoss' && typeof box.data === 'string' && checksum(box.data) === box.hash,
  )
  const s = JSON.parse(box.data)
  requireValid(s?.v === 1 || s?.v === 2 || s?.v === 3)
  if (s.v === 1) {
    s.v = 2
    s.hints = 0
    s.assist = false
    s.reduce = false
  }
  const template = base()
  if (s.v === 2) {
    for (const prop of Object.keys(template) as (keyof Game)[])
      if (prop.startsWith('run')) s[prop] = template[prop]
    s.v = 3
  }
  for (const k of Object.keys(template) as (keyof Game)[]) {
    const val = template[k],
      x = s[k]
    if (Array.isArray(val)) {
      requireValid(Array.isArray(x))
      if (val.length && k !== 'pets')
        requireValid(
          x.length === val.length &&
            x.every((n: unknown) =>
              typeof val[0] === 'boolean' ? typeof n === 'boolean' : natural(n),
            ),
        )
    } else if (typeof val === 'number') {
      requireValid(
        Number.isFinite(x) &&
          (k === 'helper'
            ? Number.isInteger(x) && x >= -1
            : ['x', 'y', 'jobAt'].includes(k)
              ? true
              : natural(x)),
      )
    } else requireValid(x !== null && typeof val === typeof x)
  }
  requireValid(
    s.runStep <= 7 &&
      s.runBest <= 7 &&
      s.runBoost <= 2 &&
      s.runHp <= 6 &&
      s.runRegion <= 5 &&
      s.pets.includes(s.runBuddy) &&
      s.runLoot.every((n: number) => n <= 70),
  )
  requireValid(
    s.xp <= 1e9 &&
      s.hp > 0 &&
      s.hp <= maxHP(s) &&
      s.region <= 5 &&
      s.region <= s.done &&
      s.done <= 6 &&
      ['wild', 'ruin', 'home'].includes(s.area) &&
      ['hu', 'en'].includes(s.lang) &&
      walkable(s, s.x, s.y),
  )
  requireValid(
    mats.every((m) => natural(s.bag[m])) &&
      mats.slice(0, 5).includes(s.job) &&
      Object.entries(s.timers).every(
        ([k, n]) => /^\d-(wild|ruin|home)-(plant|enemy)-\d{1,2}$/.test(k) && natural(n),
      ),
  )
  requireValid(
    s.pets.includes(0) &&
      s.pets.includes(s.buddy) &&
      (s.helper === -1 || (s.pets.includes(s.helper) && s.helper !== s.buddy)) &&
      s.pets.every((n: number) => natural(n) && n < 24) &&
      new Set(s.pets).size === s.pets.length,
  )
  requireValid(
    s.stage.every((n: number) => n <= 2) &&
      s.route.every((n: number) => n <= 3) &&
      s.valves.every((n: number) => n <= 7) &&
      s.seals.every((n: number) => n <= 3),
  )
  requireValid(
    s.gear.every((k: any) => recipes.includes(k)) &&
      s.gearRegion.length === s.gear.length &&
      s.gearRegion.every(natural) &&
      s.treasures.every(
        (id: unknown) => typeof id === 'string' && /^\d-(wild|ruin|home)-chest-\d$/.test(id),
      ),
  )
  for (let i = 0; i < s.done; i++) requireValid(s.guard[i] && s.fixed[i] && s.route[i] === 3)
  return s as Game
}
let db: IDBDatabase | undefined
export async function connect() {
  db = await new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open('eldermoss', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('profiles')
    req.onsuccess = () => ok(req.result)
    req.onerror = req.onblocked = () => fail(Error('Storage unavailable'))
  })
}
async function read(id: string): Promise<string | undefined> {
  if (!db) return localStorage.getItem('em:' + id) ?? undefined
  return new Promise((ok, fail) => {
    const req = db!.transaction('profiles').objectStore('profiles').get(id)
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
}
export type Slot = { game?: Game; bad?: boolean; backup?: Game; raw?: string }
export async function load(id: string): Promise<Slot> {
  const [raw, prev] = await Promise.all([read(id), read(id + '-prev')])
  const slot: Slot = { raw }
  if (raw !== undefined) {
    try {
      slot.game = parse(raw)
    } catch {
      slot.bad = true
    }
  }
  if (prev !== undefined) {
    try {
      slot.backup = parse(prev)
      if (!slot.game) slot.bad = true
    } catch {
      if (!slot.game) slot.bad = true
    }
  }
  return slot
}
// Compare against the last committed version inside the same read/write transaction.
// A stale tab must never replace a newer save. Keep the last valid payload intact.
export async function write(id: string, slot: Slot, game: Game, recover = false) {
  if (slot.bad && !recover) throw Error('Choose a recovery option first')
  const raw = pack(game)
  parse(raw)
  const old = slot.raw
  if (!db) {
    if ((await read(id)) !== old) throw Error('Conflict')
    if (old && !slot.bad) localStorage.setItem('em:' + id + '-prev', old)
    localStorage.setItem('em:' + id, raw)
  } else
    await new Promise<void>((ok, fail) => {
      const tx = db!.transaction('profiles', 'readwrite'),
        st = tx.objectStore('profiles'),
        req = st.get(id)
      req.onsuccess = () => {
        if (req.result !== old) {
          tx.abort()
          return
        }
        if (old && !slot.bad) st.put(old, id + '-prev')
        st.put(raw, id)
      }
      tx.oncomplete = () => ok()
      tx.onabort = tx.onerror = () => fail(Error('Save failed'))
    })
  if (old && !slot.bad) slot.backup = parse(old)
  slot.raw = raw
  slot.bad = false
  slot.game = parse(raw)
}
