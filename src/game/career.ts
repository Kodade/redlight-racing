import { record } from './slips.ts'
import { stock, validSetup, type Setup } from './pass.ts'
import { parts, validParts, type Part } from './parts.ts'
import { judge, type Race } from './race.ts'

const key = 'redlight.career'
export const prize = 100
export const price = 100
type Career = { version: 1, wins: number, owned: Part[], setup: Setup }
export const balance = (c: Career) => c.wins * prize - c.owned.length * price
export const permitted = (setup: Setup, owned: Part[]) =>
  validSetup(setup) && (setup.parts ?? []).every(part => owned.includes(part))

function parse(raw: string | null): Career {
  if (raw === null) return { version: 1, wins: 0, owned: [], setup: stock }
  const c = JSON.parse(raw)
  if (c?.version !== 1 || !Number.isSafeInteger(c.wins) || !Number.isSafeInteger(c.wins * prize) ||
      !validParts(c.owned) || balance(c) < 0 || !permitted(c.setup, c.owned))
    throw new Error('Invalid career')
  return c
}

// Serialize read/modify/write across tabs. Never repair or overwrite a failed read.
export function career(open: () => Storage, locks?: LockManager) {
  let state = parse(null)
  let raw: string | null = null
  let warning = ''
  const paid = new WeakSet<Race>()
  try {
    raw = open().getItem(key)
    state = parse(raw)
    if (!locks) warning = 'Session only · Save locking unavailable.'
  } catch {
    warning = 'Session only · Cannot read career. Existing data kept.'
  }

  function change(update: (c: Career) => Career, win = false) {
    function apply() {
      if (!warning) {
        try {
          const latest = open().getItem(key)
          if (latest !== raw) {
            const next = parse(latest)
            if (next.wins < state.wins || state.owned.some(p => !next.owned.includes(p)))
              throw new Error('Career replaced')
            state = next
            raw = latest
            if (!win) return false
          }
        } catch {
          warning = 'Session only · Career changed or unavailable. Reload to check.'
        }
      }
      const next = update(state)
      if (next === state) return false
      state = next
      if (!warning) {
        try {
          const data = JSON.stringify(state)
          open().setItem(key, data)
          raw = data
        } catch {
          warning = 'Session only · Career save failed.'
        }
      }
      return true
    }
    if (warning) return Promise.resolve(apply())
    return locks!.request(key, apply).catch(() => {
      warning = 'Session only · Save locking unavailable.'
      return apply()
    })
  }

  return {
    get state() { return state },
    get warning() { return warning },
    async award(race: Race) {
      if (!race.done || !race.cpu || paid.has(race)) return false
      const slip = record(race.player, race)
      if (judge(slip, slip.race!.cpu, race.dial).winner !== 'You win') return false
      paid.add(race)
      return change(c => ({ ...c, wins: c.wins + 1 }), true)
    },
    buy(part: Part) {
      return change(c => !parts.includes(part) || c.owned.includes(part) || balance(c) < price
        ? c : { ...c, owned: [...c.owned, part] })
    },
    save(setup: Setup) {
      return change(c => permitted(setup, c.owned) ? { ...c, setup } : c)
    },
  }
}
