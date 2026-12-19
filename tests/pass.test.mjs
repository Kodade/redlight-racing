import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Pass } from '../src/game/pass.ts'

function replay(rate, release = 3) {
  const p = new Pass()
  p.brake = p.throttle = true
  let frame = 1
  function until(time) {
    while (frame / rate < time) p.advance(frame++ / rate)
    p.advance(time)
  }
  until(release)
  p.brake = false
  for (const offset of [2.15, 3.95, 6.95]) {
    until(release + offset)
    p.shift()
  }
  until(22)
  return p
}
test('identical timestamped controls at 30 and 144 Hz', () => {
  const p = replay(30)
  assert.deepEqual(p, replay(144))
  assert.equal(p.gear, 4)
  assert.equal(p.reaction.toFixed(3), '0.238')
  assert.equal((p.sixty - p.exit).toFixed(3), '1.853')
  assert.equal(p.elapsed.toFixed(3), '11.793')
  assert.equal((p.trapSpeed / 0.44704).toFixed(2), '118.46')
  for (const t of [p.exit, p.sixty, p.trapEntry, p.finishTime]) assert.ok(!Number.isInteger(t * 240))
})
test('late launch changes only reaction', () => {
  const p = replay(60),
    late = replay(60, 4)
  assert.ok(Math.abs(late.reaction - p.reaction - 1) < 1e-9)
  assert.ok(Math.abs(late.elapsed - p.elapsed) < 1e-9)
})
test('beam exit decides foul even for two releases before green', () => {
  const early = replay(30, 2.7)
  assert.ok(early.foul && early.reaction < 0)
  assert.equal(early.lamp, 4)
  assert.equal(early.sixty, null)
  assert.equal(early.finishTime, null)
  assert.ok(replay(30, 2.8).finishTime)
})
test('staging, amber sequence, rollout and throttle lift', () => {
  const p = new Pass()
  p.brake = true
  p.advance(0.25)
  assert.ok(p.preStage && !p.staged)
  p.brake = false
  p.advance(0.5)
  assert.ok(!p.preStage)
  p.brake = true
  p.advance(1)
  assert.ok(p.staged)
  for (let i = 0; i < 4; i++) {
    p.advance(2 + i * 0.5)
    assert.equal(p.lamp, i)
  }
  p.brake = false
  p.advance(4)
  assert.equal(p.exit, null)
  p.throttle = true
  p.advance(5)
  assert.ok(!p.staged && !p.preStage && p.speed > 0)
  const speed = p.speed
  p.throttle = false
  p.advance(6)
  assert.ok(p.speed < speed)
})

test('launch grip, shift lockout and gear limit', () => {
  const p = new Pass()
  p.brake = p.throttle = true
  p.advance(3)
  p.shift()
  assert.equal(p.gear, 1)
  p.brake = false
  p.advance(3.3)
  assert.equal(p.spin, true)
  p.shift()
  p.shift()
  assert.equal(p.gear, 2)
  for (let i = 1; i < 8; i++) {
    p.advance(3.3 + i * 0.2)
    p.shift()
  }
  assert.equal(p.gear, 5)
})

test('tree edges stay on their exact tick after waiting in the lane', () => {
  const p = new Pass()
  p.advance(13 / 240)
  p.brake = true
  for (let i = 0; i < 4; i++) {
    const edge = 13 + 360 + i * 120
    p.advance((edge - 1) / 240)
    assert.equal(p.lamp, i - 1)
    p.advance(edge / 240)
    assert.equal(p.lamp, i)
  }
})
