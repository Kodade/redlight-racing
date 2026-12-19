import { parts } from '../src/game/parts.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Pass, stock, choices, engine, hz } from '../src/game/pass.ts'

function replay(rate, release = 3, setup) {
  const p = new Pass(setup)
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

test('every garage setting repeats at both render rates and changes the drivetrain', () => {
  const base = replay(30)
  for (const [key, options] of Object.entries(choices)) {
    for (const value of options) {
      const setup = { ...stock, [key]: value }
      const p = replay(30, 3, setup)
      assert.deepEqual(p, replay(144, 3, setup))
      assert.ok(p.done && !p.foul && p.wheelspin > 0)
      if (value !== stock[key]) assert.notEqual(p.elapsed, base.elapsed)
      if (key === 'burnout' && value !== 'Warm') assert.ok(p.elapsed > base.elapsed)
    }
  }
  const soft = replay(30, 3, { ...stock, psi: 18 })
  const hard = replay(30, 3, { ...stock, psi: 30 })
  assert.ok(soft.sixty - soft.exit < hard.sixty - hard.exit)
  assert.ok(soft.trapSpeed < hard.trapSpeed && soft.wheelspin < hard.wheelspin)
  const tall = replay(30, 3, { ...stock, drive: 3.31 })
  assert.ok(tall.wheelspin < base.wheelspin && tall.elapsed > base.elapsed)
})

test('one fitted part at a time repeats at 30 and 144 Hz', () => {
  const base = replay(30)
  for (const part of parts) {
    const setup = { ...stock, parts: [part] }
    const pass = replay(30, 3, setup)
    assert.deepEqual(pass, replay(144, 3, setup))
    assert.ok(pass.done && !pass.foul)
    assert.ok(Math.abs(pass.elapsed - base.elapsed) > 0.001)
    console.log(part, (pass.sixty - pass.exit).toFixed(3), pass.wheelspin.toFixed(3),
      (pass.trapSpeed / 0.44704).toFixed(2), pass.elapsed.toFixed(3))
  }
})

// Probe one powered tick away from the grip limit to expose both sides of each tune.
test('every upgrade has a measurable cost as well as a gain', () => {
  function pull(part, gear, rpm) {
    const p = new Pass(part ? { ...stock, parts: [part] } : stock)
    p.throttle = p.released = true
    p.gear = gear
    p.speed = rpm * Math.PI * 0.335 / (30 * engine.gears[gear - 1] * stock.drive)
    p.rpm = rpm
    const start = p.speed
    p.step()
    return (p.speed - start) * hz
  }
  for (const part of parts) {
    const deltas = [[1, 4200], [2, 4300], [3, 4300], [3, 5900]].map(([gear, rpm]) =>
      pull(part, gear, rpm) - pull(null, gear, rpm))
    assert.ok(Math.min(...deltas) < -0.05 && Math.max(...deltas) > 0.05, part)
  }
})
