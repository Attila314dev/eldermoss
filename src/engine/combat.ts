import { type Game, add, earn, attack, maxHP } from './journey.ts'
import { type Point, type Obj, dist, walkable } from './map.ts'
export function start(s: Game, o: Obj) {
  const boss = o.k === 'boss'
  const cap = boss ? 182 + 92 * s.region : (s.area === 'ruin' ? 72 : 38) + s.region * 22
  return {
    o,
    boss,
    cap,
    hp: cap,
    cd: 0,
    pet: 1,
    dodge: 0,
    shield: 0,
    clock: 0,
    wind: 0,
    aim: { x: 0, y: 0 },
    beat: 0,
    hit: 0,
    hurt: 0,
    charge: 0,
    pulse: 0,
  }
}
export type Fight = ReturnType<typeof start>
export const radius = (f: Fight) => (f.boss ? (f.beat % 3 === 2 ? 107 : 76) : 62)
export const power = (s: Game) =>
  2 + 2 * s.stage[s.buddy] + Math.min(5, Math.floor(s.bond[s.buddy] / 3)) + (s.buddy % 3)
export function strike(s: Game, f: Fight, charged = false) {
  if (f.cd > 0 || dist(s, f.o) > 132 || (charged && f.charge < 3)) return 0
  f.cd = charged ? 0.72 : 0.46
  f.hit = 0.18
  const dmg = attack(s) * (charged ? 3 : 1)
  f.hp -= dmg
  f.charge = charged ? 0 : Math.min(3, f.charge + 1)
  return dmg
}
export function dodge(s: Game, f: Fight, dir?: Point) {
  if (f.dodge > 0) return false
  f.dodge = s.gear.includes('boots') ? 1.3 : 1.75
  f.shield = 0.52
  const dx = dir?.x ?? s.x - f.o.x,
    dy = dir?.y ?? s.y - f.o.y,
    d = Math.hypot(dx, dy) || 1
  for (let i = 0; i < 8; i++) {
    const x = s.x + (dx / d) * 9,
      y = s.y + (dy / d) * 9
    if (!walkable(s, x, y)) break
    s.x = x
    s.y = y
  }
  return true
}
export function tick(s: Game, f: Fight, dt: number) {
  for (const k of ['cd', 'pet', 'dodge', 'shield', 'hit', 'hurt', 'pulse'] as const)
    f[k] = Math.max(0, f[k] - dt)
  const was = f.wind
  f.clock += dt
  if (f.wind > 0) {
    f.wind = Math.max(0, f.wind - dt)
    if (was && !f.wind) {
      if (dist(s, f.aim) < radius(f) && !f.shield) {
        s.hp = Math.max(0, s.hp - ((f.boss ? 14 : 8) + s.region * 3))
        f.hurt = 0.28
      }
      f.beat++
      f.pulse = 0.3
      f.clock = 0
    }
  } else {
    const reach = dist(s, f.o)
    if (reach > 76 && reach < 360) {
      const a = Math.atan2(s.y - f.o.y, s.x - f.o.x),
        x = f.o.x + Math.cos(a) * dt * 82,
        y = f.o.y + Math.sin(a) * dt * 82
      if (walkable(s, x, y)) {
        f.o.x = x
        f.o.y = y
      }
    }
    if (f.clock > (f.boss && f.hp < f.cap / 2 ? 0.75 : 1.18) && reach < 180) {
      f.wind = f.boss ? 0.89 : 1.05
      f.aim = { x: s.x, y: s.y }
    }
  }
  if (!f.pet && dist(s, f.o) < 175 && s.bond[s.buddy] > 0) {
    f.pet = 1.6
    f.hp -= power(s)
    f.hit = 0.15
  }
  if (s.assist && f.hp > 0) strike(s, f, f.charge === 3)
}
export function outcome(s: Game, f: Fight, now: number, won: boolean) {
  if (!won) {
    if (!s.hp) {
      s.hp = maxHP(s)
      s.deaths++
      s.x = 560
      s.y = s.area === 'ruin' ? 934 : 748
    }
    return
  }
  if (f.boss) s.guard[s.region] = true
  else if (s.area === 'ruin') s.seals[s.region] |= 1 << f.o.n
  else s.timers[f.o.id] = now + 55000
  s.defeated++
  add(s, { coin: f.boss ? 14 : 3, dew: 1, spark: f.boss ? 2 : 0 })
  earn(s, f.boss ? 74 : 23, 7)
}
