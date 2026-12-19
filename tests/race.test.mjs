import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Race, cpuDial, judge } from '../src/game/race.ts'
import { hz } from '../src/game/pass.ts'
import { record } from '../src/game/slips.ts'

const clean = (elapsed, reaction = 0.25) => ({ elapsed, reaction })
const red = reaction => ({ elapsed: null, reaction })
const win = (you, cpu, dial = null) => judge(you, cpu, dial).winner

test('heads-up includes reaction, bracket includes both green offsets, exact dials are clean', () => {
  assert.equal(win(clean(12), clean(12)), 'Tie')
  assert.equal(win(clean(11.9, .5), clean(12)), 'CPU wins')
  assert.equal(win(clean(12.4), clean(cpuDial), 12.4), 'Tie')
  assert.equal(win(clean(12.4), clean(11.8), 12.4), 'You win')
  assert.equal(win(clean(11.5), clean(11.8), 11.4), 'CPU wins')
  assert.equal(win(clean(12.399999), clean(14), 12.4), 'CPU wins')
  assert.equal(win(clean(14), clean(11.78), 12.4), 'You win')
})

test('double breakouts compare only distance under dial', () => {
  assert.equal(win(clean(12.3), clean(11.69), 12.4), 'Tie')
  assert.equal(win(clean(12.31, 1), clean(11.69), 12.4), 'You win')
  assert.equal(win(clean(12.2), clean(11.69, 1), 12.4), 'CPU wins')
})

test('red loses even against breakout, double red uses least negative reaction', () => {
  assert.equal(win(red(-.1), clean(11), 12), 'CPU wins')
  assert.equal(win(clean(11), red(-.1), 12), 'You win')
  assert.equal(win(red(-.1), red(-.2), 12), 'You win')
  assert.equal(win(red(-.2), red(-.1)), 'CPU wins')
  assert.equal(win(red(-.1), red(-.1)), 'Tie')
})

function run(rate, dial, lift = false, decision = 9) {
  const race = new Race(undefined, dial ? 'Bracket' : 'Heads-up', dial)
  const p = race.player
  function to(t) {
    for (let frame = Math.floor(race.time * rate) + 1; frame / rate < t; frame++) race.advance(frame / rate)
    race.advance(t)
  }
  p.brake = p.throttle = true
  to(3)
  assert.equal(race.cpu.lamp, dial > cpuDial + 0.5 ? 1 : dial > cpuDial ? 2 : 3)
  assert.equal(p.lamp, dial && dial < cpuDial ? 2 : 3)
  const stagger = (dial ?? cpuDial) - cpuDial
  assert.ok(Math.abs(race.cpu.green - p.green - stagger) < 1e-9)
  const release = p.green
  to(release)
  p.brake = false
  for (const shift of [2.15, 3.95, 6.95]) {
    to(release + shift)
    p.shift()
  }
  to(release + decision)
  const forecast = race.project(!lift)
  p.throttle = !lift
  to(30)
  assert.ok(race.done)
  assert.equal(forecast, p.elapsed)
  const slip = record(p, race)
  const { winner } = judge(slip, slip.race.cpu, slip.race.dial)
  assert.equal(winner, p.finishTime < race.cpu.finishTime && (!dial || p.elapsed >= dial) ? 'You win' : 'CPU wins')
  return race
}

test('both lanes replay identically at 30 and 144 Hz, lift changes ET only', () => {
  for (const dial of [null, cpuDial, 11.4, 12.4]) {
    const gas = run(30, dial)
    assert.deepEqual(gas, run(144, dial))
    const lift = run(30, dial, true)
    assert.equal(gas.player.reaction, lift.player.reaction)
    assert.ok(lift.player.elapsed > gas.player.elapsed)
    assert.deepEqual(lift.cpu, gas.cpu)
  }
})

test('a late lift converts a breakout into a win, an early lift gives up the stripe', () => {
  function result(lift, decision) {
    const race = run(60, 11.85, lift, decision)
    return judge(record(race.player), record(race.cpu), race.dial)
  }
  assert.equal(result(false, 10.5).reason, 'Your breakout')
  assert.equal(result(true, 10.5).winner, 'You win')
  assert.deepEqual(result(true, 9), { winner: 'CPU wins', reason: 'First across the stripe' })
})

test('reject invalid dials, stage together after aborted staging, finish CPU on foul', () => {
  for (const dial of [NaN, Infinity, 9, 21, 11.1234])
    assert.throws(() => new Race(undefined, 'Bracket', dial))
  const race = new Race(undefined, 'Bracket', 12.4)
  const p = race.player
  p.brake = p.throttle = true
  race.advance(.3)
  p.brake = false
  race.advance(1)
  assert.equal(race.cpu.green, null)
  p.brake = true
  race.advance(2.1)
  p.brake = false
  race.advance(2.5)
  assert.ok(p.foul && race.done && race.cpu.finishTime)
  assert.equal(record(p, race).elapsed, null)
})

test('every bracket dial lights both trees on the first tick at or after each edge', () => {
  const cpuMs = Math.round(cpuDial * 1000)
  for (let ms = 10000; ms <= 20000; ms++) {
    const race = new Race(undefined, 'Bracket', ms / 1000)
    race.player.brake = true
    race.advance(0.5)
    for (const lane of [race.player, race.cpu]) {
      const delayMs = Math.max(0, lane === race.player ? cpuMs - ms : ms - cpuMs)
      assert.ok(Math.abs(lane.green - (3000 + delayMs) / 1000) < 1e-9)
      for (let lamp = 0; lamp <= 3; lamp++) {
        const edge = Math.ceil((1500 + delayMs + lamp * 500) * hz / 1000)
        lane.advance((edge - 1) / hz)
        assert.equal(lane.lamp, lamp - 1, `early lamp ${lamp} at ${ms} ms`)
        lane.step()
        assert.equal(lane.lamp, lamp, `late lamp ${lamp} at ${ms} ms`)
      }
    }
  }
})
