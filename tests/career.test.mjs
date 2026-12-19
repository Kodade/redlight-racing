import { test } from 'node:test'
import assert from 'node:assert/strict'
import { career, balance } from '../src/game/career.ts'
import { Race } from '../src/game/race.ts'
import { stock } from '../src/game/pass.ts'

function finish(mode = 'Heads-up', release = 3, dial = 11.65) {
  const race = new Race({ ...stock, psi: 18 }, mode, dial)
  race.player.brake = race.player.throttle = true
  race.advance(release)
  race.player.brake = false
  for (const offset of [2.15, 3.95, 6.95]) {
    race.advance(release + offset)
    race.player.shift()
  }
  race.advance(30)
  return race
}
const locks = { request: async (_, fn) => fn() }
function store(raw = null) {
  return {
    getItem: () => raw,
    setItem: (_, data) => { raw = data },
  }
}
const setup = { ...stock, drive: 4.1, parts: ['Heads'] }
test('only finished event wins pay once, purchases and fitting survive reload', async () => {
  const storage = store()
  const driver = career(() => storage, locks)
  for (const race of [new Race(stock, 'Heads-up'), finish('Solo'), finish('Heads-up', 2),
    finish('Heads-up', 4), finish('Bracket', 3, 12)]) assert.equal(await driver.award(race), false)
  assert.equal(await driver.buy('Heads'), false)
  assert.equal(await driver.save(setup), false)
  const race = finish()
  assert.deepEqual(await Promise.all([driver.award(race), driver.award(race)]), [true, false])
  assert.equal(balance(driver.state), 100)
  assert.ok(await driver.buy('Heads'))
  assert.ok(await driver.save(setup))
  assert.equal(await driver.buy('Cams'), false)
  assert.ok(await driver.award(finish('Bracket')))
  assert.equal(await driver.buy('Heads'), false)
  const next = career(() => storage, locks)
  assert.deepEqual(next.state.setup, setup)
  assert.equal(balance(next.state), 100)
  assert.ok(await next.save(stock))
  assert.deepEqual(career(() => storage, locks).state.owned, ['Heads'])
})
test('stale garage cannot overwrite a purchase, wins merge across tabs', async () => {
  const storage = store()
  const a = career(() => storage, locks)
  const b = career(() => storage, locks)
  await a.award(finish())
  await b.award(finish())
  assert.equal(await a.buy('Heads'), false)
  assert.equal(a.state.wins, 2)
  assert.ok(await a.buy('Heads'))
  assert.equal(await b.save(stock), false)
  assert.deepEqual(b.state.owned, ['Heads'])
})
test('preserve invalid bytes and fall back to a playable session on blocked or full storage', async () => {
  const base = { version: 1, wins: 1, owned: [], setup: stock }
  for (const raw of ['{', 'null', ...[{ version: 0 }, { version: 2 }, { setup }, { wins: -1 },
    { owned: ['Cams', 'Cams'] }, { owned: ['unknown'] }, { wins: 0, owned: ['Heads'] },
    { setup: { ...stock, parts: 'Cams' } }].map(change => JSON.stringify({ ...base, ...change }))]) {
    const storage = store(raw)
    const driver = career(() => storage, locks)
    assert.ok(driver.warning)
    assert.deepEqual(driver.state.setup, stock)
    await driver.award(finish())
    await driver.buy('Heads')
    assert.equal(storage.getItem(), raw)
  }
  const fail = () => { throw Error('blocked') }
  const full = { ...store(), setItem: fail }
  for (const open of [fail, () => full]) {
    const driver = career(open, locks)
    assert.ok(await driver.award(finish()))
    assert.ok(driver.warning)
    assert.ok(await driver.buy('Heads'))
    assert.ok(await driver.save(setup))
    assert.deepEqual(driver.state.setup, setup)
  }
})
