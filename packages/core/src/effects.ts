import { type Rule, type DomainEvent, rulesSchema } from './model.ts'
import type { World } from './world.ts'

export class EffectEngine {
  readonly rules: Rule[]
  constructor(data: unknown) {
    this.rules = rulesSchema.parse(data)
  }
  apply(w: World, id: string, effect: string, strength: number): DomainEvent {
    const e = w.get(id)
    if (!e || !Number.isInteger(strength) || strength < 1 || strength > 100) return w.react(id, effect)
    const c = e.components
    const rule = this.rules.find(
      ({ effect: k, match: m }) =>
        k === effect &&
        (!m.kind || m.kind === e.kind) &&
        (!m.life || m.life === c.life) &&
        (!m.material || m.material === c.material),
    )
    if (!rule) return w.react(id, effect)
    const action = rule.action
    if (action.type === 'status') {
      const list = c.statuses ?? []
      if (list.includes(action.status) || list.length >= 64) return w.react(id, effect)
      return w.react(id, effect, {
        patch: { statuses: [...list, action.status] },
        result: { status: action.status, amount: strength },
      })
    }
    const before = action.field === 'heat' ? c.heat : c.health?.value
    const limit = action.field === 'heat' ? 1000000 : c.health?.max
    if (before === undefined || limit === undefined) return w.react(id, effect)
    const after = Math.max(0, Math.min(limit, before + strength * action.sign))
    const patch = action.field === 'heat' ? { heat: after } : { health: { value: after, max: limit } }
    return w.react(id, effect, { patch, result: { before, after, amount: strength } })
  }
}
