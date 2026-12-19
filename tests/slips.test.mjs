import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Race, cpuDial } from '../src/game/race.ts'
import { Pass, stock } from '../src/game/pass.ts'
import { record, logbook } from '../src/game/slips.ts'

function run(release, setup = stock) {
  const pass = new Pass(setup)
  pass.brake = pass.throttle = true
  pass.advance(release)
  pass.brake = false
  pass.advance(40)
  return record(pass)
}
function memory() {
  const data = new Map()
  return {
    data,
    get length() { return data.size },
    key: i => [...data.keys()][i],
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  }
}

test('setup and results survive reload including fouls and missing beams', () => {
  assert.throws(() => record(new Pass()))
  const store = memory()
  const book = logbook(() => store)
  assert.equal(book.slips.length, 0)
  const setup = { ...stock, psi: 18 }
  const clean = run(3, setup)
  setup.psi = 30
  const foul = run(2, setup)
  assert.equal(clean.setup.psi, 18)
  assert.ok(clean.elapsed > clean.sixty && clean.speed > 0)
  assert.ok(foul.reaction < 0 && foul.spin > 0)
  assert.deepEqual([foul.elapsed, foul.sixty, foul.speed], [null, null, null])
  for (const slip of [clean, foul]) assert.ok(book.add(slip))
  const loaded = logbook(() => store)
  assert.equal(loaded.slips.length, 2)
  for (const slip of loaded.slips) {
    assert.deepEqual(slip, slip.reaction < 0 ? foul : clean)
    assert.ok(Object.isFrozen(slip) && Object.isFrozen(slip.setup))
  }
})

test('skip invalid and unsupported records without modifying their bytes', () => {
  const store = memory()
  const clean = run(3)
  const bad = ['{', 'null', ...[{ version: 0 }, { version: 2 }, { setup: {} },
    { speed: null }, { reaction: -1 }, { spin: -2 }].map(d => JSON.stringify({ ...clean, ...d }))]
  bad.forEach((value, i) => store.setItem('redlight.slip.' + i, value))
  const book = logbook(() => store)
  assert.equal(book.skipped, bad.length)
  assert.ok(book.add(clean))
  assert.deepEqual(logbook(() => store).slips, [clean])
  bad.forEach((value, i) => assert.equal(store.getItem('redlight.slip.' + i), value))
})

test('blocked storage and quota failure keep slips in memory', () => {
  const fail = () => { throw new Error('blocked') }
  for (const open of [fail, () => ({ ...memory(), setItem: fail })]) {
    const book = logbook(open)
    const slip = run(3)
    assert.equal(book.add(slip), false)
    assert.deepEqual(book.slips, [slip])
  }
})

test('race and original version 1 records coexist, malformed opponent data stays untouched', () => {
  const store = memory()
  const book = logbook(() => store)
  const solo = run(3)
  book.add(solo)
  const race = new Race(stock, 'Bracket', 12)
  race.player.brake = race.player.throttle = true
  race.advance(3)
  race.player.brake = false
  race.advance(40)
  const slip = record(race.player, race)
  book.add(slip)
  const bad = JSON.stringify({ ...slip, race: { ...slip.race, opponentDial: 99 } })
  store.setItem('redlight.slip.bad', bad)
  const loaded = logbook(() => store)
  assert.equal(loaded.skipped, 1)
  assert.equal(store.getItem('redlight.slip.bad'), bad)
  assert.deepEqual(loaded.slips.find(s => !s.race), solo)
  const saved = loaded.slips.find(s => s.race)
  assert.deepEqual(saved, slip)
  assert.equal(saved.race.opponentDial, cpuDial)
  assert.ok(Object.isFrozen(saved.race.cpu.setup) && Object.isFrozen(saved.race))
})

test('fitted parts are immutable on new and restored slips, invalid parts stay untouched', () => {
  const storage = memory()
  const parts = ['Cams']
  const slip = run(3, { ...stock, parts })
  parts.pop()
  assert.deepEqual(slip.setup.parts, ['Cams'])
  assert.ok(Object.isFrozen(slip.setup.parts))
  logbook(() => storage).add(slip)
  const raw = JSON.stringify({ ...slip, setup: { ...stock, parts: ['Other'] } })
  storage.setItem('redlight.slip.invalid', raw)
  const loaded = logbook(() => storage)
  assert.equal(loaded.skipped, 1)
  assert.equal(storage.getItem('redlight.slip.invalid'), raw)
  assert.ok(Object.isFrozen(loaded.slips[0].setup.parts))
  assert.deepEqual(loaded.slips[0], slip)
})
