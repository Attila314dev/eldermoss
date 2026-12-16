import { z } from 'zod'

// All persisted values are JSON primitives or bounded collections. No render handles.
export const key = z
  .string()
  .regex(/^[a-z][a-z0-9_-]{0,47}$/)
  .refine((k) => k !== 'constructor' && k !== 'prototype')
export const number32 = z.int().min(0).max(0xffffffff)
const magnitude = z.int().min(0).max(1_000_000)
export const point = z.strictObject({ x: z.int().min(0).max(4095), y: z.int().min(0).max(4095) })
export type Point = z.infer<typeof point>
const uniqueKeys = z
  .array(key)
  .max(64)
  .refine((xs) => new Set(xs).size === xs.length)
export const components = z.strictObject({
  position: point.optional(),
  health: z
    .strictObject({ value: magnitude, max: magnitude.min(1) })
    .refine((v) => v.value <= v.max)
    .optional(),
  material: key.optional(),
  life: key.optional(),
  elements: z.record(key, magnitude).optional(),
  inventory: z
    .record(key, z.int().nonnegative().max(Number.MAX_SAFE_INTEGER))
    .refine((items) => Object.keys(items).length <= 4096)
    .optional(),
  timers: z.record(key, number32).optional(),
  interaction: z.strictObject({ solid: z.boolean(), range: z.int().min(0).max(8) }).optional(),
  statuses: uniqueKeys.optional(),
  heat: magnitude.optional(),
})
export type Components = z.infer<typeof components>
export const entity = z.strictObject({ id: key, kind: key, components })
export type Entity = z.infer<typeof entity>
export const eventSchema = z.strictObject({
  seq: z.int().positive(),
  type: z.enum([
    'created',
    'removed',
    'set',
    'unset',
    'registered',
    'applied',
    'ignored',
    'moved',
    'blocked',
  ]),
  id: key,
  key: key.optional(),
  before: magnitude.optional(),
  after: magnitude.optional(),
  amount: magnitude.optional(),
  status: key.optional(),
  at: point.optional(),
})
export type DomainEvent = z.infer<typeof eventSchema>
export const stateSchema = z
  .strictObject({
    schema: z.literal(1),
    map: key,
    seed: number32,
    randomState: number32,
    serial: number32,
    sequence: z.int().nonnegative(),
    elements: uniqueKeys,
    entities: z.array(entity).max(512),
    events: z.array(eventSchema).max(200),
  })
  .superRefine((s, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
    if (new Set(s.entities.map((e) => e.id)).size !== s.entities.length) fail('Duplicate entity')
    if (
      s.entities.some((e) =>
        Object.keys(e.components.elements ?? {}).some((k) => !s.elements.includes(k)),
      )
    )
      fail('Unregistered element')
    if (
      s.events.length > s.sequence ||
      s.events.some((e, i) => e.seq !== s.sequence - s.events.length + i + 1)
    )
      fail('Event sequence')
  })
export type Snapshot = z.infer<typeof stateSchema>
export const rulesSchema = z
  .array(
    z.strictObject({
      effect: key,
      match: z
        .strictObject({ kind: key.optional(), material: key.optional(), life: key.optional() })
        .refine((m) => Object.keys(m).length > 0),
      action: z.discriminatedUnion('type', [
        z.strictObject({
          type: z.literal('delta'),
          field: z.enum(['health', 'heat']),
          sign: z.union([z.literal(-1), z.literal(1)]),
        }),
        z.strictObject({ type: z.literal('status'), status: key }),
      ]),
    }),
  )
  .max(256)
export type Rule = z.infer<typeof rulesSchema>[number]
export function encode(snapshot: Snapshot): string {
  return JSON.stringify(stateSchema.parse(snapshot))
}
export function decode(raw: string): Snapshot {
  if (typeof raw !== 'string' || raw.length > 1000000) throw Error('Invalid size')
  return stateSchema.parse(JSON.parse(raw))
}
