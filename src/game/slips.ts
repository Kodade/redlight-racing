import { choices, type Pass } from './pass.ts'
import { cpuDial, validDial, type Race } from './race.ts'

const prefix = 'redlight.slip.'
function lane(pass: Pass) {
  if (!pass.done) throw new Error('Pass in progress')
  return Object.freeze({
    version: 1,
    saved: Date.now(),
    setup: pass.setup,
    reaction: pass.reaction!,
    sixty: pass.sixty === null ? null : pass.sixty - pass.exit!,
    speed: pass.trapSpeed,
    elapsed: pass.foul ? null : pass.elapsed,
    spin: pass.wheelspin,
  })
}
type Lane = ReturnType<typeof lane>
export type Slip = Lane & {
  readonly race?: {
    readonly cpu: Lane
    readonly dial: number | null
    readonly opponentDial: number | null
  }
}

export function record(pass: Pass, race?: Race): Slip {
  const result = lane(pass)
  if (!race?.cpu) return result
  const opponentDial = race.dial === null ? null : cpuDial
  return Object.freeze({
    ...result,
    race: Object.freeze({ cpu: lane(race.cpu), dial: race.dial, opponentDial }),
  })
}

function valid(s: Lane) {
  if (s?.version !== 1 || !Number.isSafeInteger(s.saved) || s.saved < 0 || s.saved > 8.64e15) return false
  if (!choices.burnout.includes(s.setup?.burnout) || !choices.psi.includes(s.setup.psi) ||
      !choices.drive.includes(s.setup.drive)) return false
  if (!Number.isFinite(s.reaction) || !Number.isFinite(s.spin) || s.spin < 0) return false
  if (s.reaction < 0) return s.sixty === null && s.speed === null && s.elapsed === null
  return Number.isFinite(s.sixty) && s.sixty! > 0 && Number.isFinite(s.speed) && s.speed! > 0 &&
    Number.isFinite(s.elapsed) && s.elapsed! > s.sixty!
}

function validRace(race: Slip['race']) {
  if (race === undefined) return true
  if (!valid(race?.cpu)) return false
  if (race.dial === null) return race.opponentDial === null
  return validDial(race.dial) && race.opponentDial !== null && validDial(race.opponentDial)
}

// Append one key per run. Never rewrite the collection on load or repair.
export function logbook(open: () => Storage) {
  const slips: Slip[] = []
  let skipped = 0
  let storage: Storage | undefined
  try {
    storage = open()
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      if (!key?.startsWith(prefix)) continue
      try {
        const slip = JSON.parse(storage.getItem(key)!)
        const race = slip?.race
        if (!valid(slip) || !validRace(race)) skipped++
        else {
          if (race) {
            Object.freeze(race.cpu.setup)
            Object.freeze(race.cpu)
            Object.freeze(race)
          }
          Object.freeze(slip.setup)
          slips.push(Object.freeze(slip))
        }
      } catch {
        skipped++
      }
    }
  } catch {
    storage = undefined
  }
  slips.sort((a, b) => b.saved - a.saved)
  return {
    slips,
    skipped,
    available: !!storage,
    add(slip: Slip) {
      slips.unshift(slip)
      try {
        if (!storage) return false
        const key = prefix + slip.saved + '.' + Math.random().toString(36).slice(2)
        if (storage.getItem(key) !== null) return false
        storage.setItem(key, JSON.stringify(slip))
        return true
      } catch {
        return false
      }
    },
  }
}
