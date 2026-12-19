import { Pass, engine, hz, stock, type Setup } from './pass.ts'
import { finish } from './geometry.ts'

export const cpuDial = 11.79
export type Mode = 'Solo' | 'Heads-up' | 'Bracket'
export function validDial(value: number) {
  return Number.isFinite(value) && value >= 10 && value <= 20 && Number(value.toFixed(3)) === value
}

type Lane = { reaction: number, elapsed: number | null }
export function breakout(lane: Lane, dial: number | null) {
  return dial !== null && lane.elapsed !== null && lane.elapsed < dial
}

// Ignore floating point noise only. The slip rounds after adjudication.
export function judge(you: Lane, cpu: Lane, dial: number | null, opponentDial = cpuDial) {
  const result = (margin: number, reason: string) => ({
    winner: Math.abs(margin) < 1e-9 ? 'Tie' : margin > 0 ? 'You win' : 'CPU wins',
    reason,
  })
  if (you.reaction < 0 && cpu.reaction < 0)
    return result(you.reaction - cpu.reaction, 'Both red · closest to green')
  if (you.reaction < 0 || cpu.reaction < 0)
    return result(you.reaction < 0 ? -1 : 1, you.reaction < 0 ? 'Your red light' : 'CPU red light')
  if (dial !== null) {
    const a = breakout(you, dial), b = breakout(cpu, opponentDial)
    if (a && b) return result((you.elapsed! - dial) - (cpu.elapsed! - opponentDial), 'Both under · closest to dial')
    if (a || b) return result(a ? -1 : 1, a ? 'Your breakout' : 'CPU breakout')
  }
  // Both greens share a common offset minus the lane dial.
  const gap = cpu.reaction + cpu.elapsed! - you.reaction - you.elapsed! + (dial === null ? 0 : dial - opponentDial)
  return result(gap, Math.abs(gap) < 1e-9 ? 'Dead heat' : 'First across the stripe')
}

export class Race {
  readonly player: Pass
  readonly cpu?: Pass
  readonly dial: number | null
  readonly mode: Mode
  constructor(setup: Setup = stock, mode: Mode = 'Solo', dial = 11.8) {
    this.mode = mode
    if (mode === 'Bracket' && !validDial(dial)) throw new RangeError('Invalid dial')
    this.dial = mode === 'Bracket' ? dial : null
    const lead = (this.dial ?? cpuDial) - cpuDial
    this.player = new Pass(setup, Math.max(0, -lead))
    if (mode !== 'Solo') this.cpu = new Pass(stock, Math.max(0, lead))
  }
  get time() {
    return Math.max(this.player.time, this.cpu?.time ?? 0)
  }
  get done() {
    return this.player.done && (!this.cpu || this.cpu.done)
  }
  advance(seconds: number) {
    const { player, cpu } = this
    player.advance(seconds)
    if (!cpu) return
    // Complete the opponent immediately on a red so retry stays instant.
    const target = player.foul ? Infinity : Math.floor(seconds * hz + 1e-8)
    while (!cpu.done && cpu.ticks < target) {
      cpu.brake = cpu.green === null ? player.brake : cpu.time + 1e-9 < cpu.green + 0.05
      cpu.throttle = true
      if (cpu.rpm >= engine.shift) cpu.shift()
      cpu.step()
    }
  }
  // Project from current speed and gear. Compare holding power against coasting.
  project(throttle: boolean) {
    const copy = Object.assign(new Pass(this.player.setup), this.player)
    copy.throttle = throttle
    copy.advance(copy.time + 15)
    return copy.distance >= finish ? copy.elapsed : null
  }
}
