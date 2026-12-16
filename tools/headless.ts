import assert from 'node:assert/strict'
import { Session } from '../packages/simulation/index.ts'
assert.equal(typeof globalThis.window, 'undefined')
const game = Session.start(0)
const path = game.route({ x: 8, y: 6 })
assert.ok(path)
for (const step of path) assert.ok(game.step(step))
assert.ok(game.inReach('echo'))
assert.equal(game.apply('echo', 'physical', 12).after, 72)
const resumed = Session.restore(game.serialize())
assert.equal(game.spawn('tree'), resumed.spawn('tree'))
assert.equal(game.serialize(), resumed.serialize())
console.log('Genesis • headless OK', resumed.player, resumed.world.sequence)
