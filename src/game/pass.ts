import { validParts, type Part } from './parts.ts'
import { feetToMeters, finish, split } from './geometry.ts'

export const engine = { idle: 950, shift: 6100, redline: 6800, gears: [3.2, 2.05, 1.45, 1.08, 0.84] }
export const hz = 240
const rollout = 0.24
const trap = feetToMeters(66)
const torque = (rpm: number) => 485 - 0.000015 * (rpm - 4300) ** 2

export const choices = {
  burnout: ['Skip', 'Warm', 'Hot'],
  psi: [18, 24, 30],
  drive: [3.31, 3.73, 4.1],
} as const
export type Setup = { readonly parts?: readonly Part[] } & { readonly [K in keyof typeof choices]: (typeof choices)[K][number] }
export const stock: Setup = Object.freeze({ burnout: 'Warm', psi: 24, drive: 3.73 })

export function validSetup(s: Setup) {
  return choices.burnout.includes(s?.burnout) && choices.psi.includes(s.psi) &&
    choices.drive.includes(s.drive) && (s.parts === undefined || validParts(s.parts))
}

export class Pass {
  readonly setup: Setup
  private readonly grip: number
  private readonly rolling: number
  private readonly mass: number
  private spinTicks = 0

  private readonly delay: number

  constructor(setup: Setup = stock, delay = 0) {
    this.delay = delay
    const { burnout, psi, drive, parts } = setup
    this.setup = Object.freeze({ burnout, psi, drive, ...(parts && { parts: Object.freeze([...parts]) }) })
    const suspension = parts?.includes('Suspension')
    const light = parts?.includes('Weight')
    this.mass = 1460 - (light ? 110 : 0) + (parts?.includes('Nitrous') ? 35 : 0)
    // Cold rubber slides, overheated rubber loses bite. Softer tires flex more.
    const heat = { Skip: -2100, Warm: 0, Hot: -900 }[setup.burnout]
    this.grip = 12600 + heat + (24 - setup.psi) * 150 + (suspension ? 1100 : 0) - (light ? 1300 : 0)
    this.rolling = 195 + (24 - setup.psi) * 16 + (suspension ? 155 : 0)
  }

  get wheelspin() {
    return this.spinTicks / hz
  }

  ticks = 0
  brake = false
  throttle = false
  held = 0
  private greenTick: number | null = null
  released = false
  distance = -rollout
  speed = 0
  rpm = engine.idle
  gear = 1
  spin = false
  exit: number | null = null
  sixty: number | null = null
  trapEntry: number | null = null
  finishTime: number | null = null
  private cutUntil = 0

  get time() {
    return this.ticks / hz
  }
  get green() {
    return this.greenTick === null ? null : this.greenTick / hz
  }
  get reaction() {
    return this.exit === null ? null : this.exit - this.green!
  }
  get foul() {
    return (this.reaction ?? 0) < 0
  }
  get done() {
    return this.foul || this.finishTime !== null
  }
  get elapsed() {
    return this.exit === null ? null : (this.finishTime ?? this.time) - this.exit
  }
  get trapSpeed() {
    return this.finishTime === null ? null : trap / (this.finishTime - this.trapEntry!)
  }
  get preStage() {
    return (this.held > 0 || this.released) && this.distance < -0.16
  }
  get staged() {
    return this.green !== null && this.exit === null
  }
  get lamp() {
    if (this.foul) return 4
    if (this.greenTick === null) return -1
    // Ignore tick rounding noise for lamps only. RT uses the fractional green.
    const left = Math.ceil(this.greenTick - this.ticks - 1e-8) / hz
    return left > 1.5 ? -1 : left > 1 ? 0 : left > 0.5 ? 1 : left > 0 ? 2 : 3
  }
  get canShift() {
    return this.exit !== null && this.gear < engine.gears.length && this.ticks >= this.cutUntil && !this.done
  }
  shift() {
    if (!this.canShift) return
    this.gear++
    this.cutUntil = this.ticks + 36
  }
  // Absolute active time avoids accumulating render-frame rounding errors.
  advance(seconds: number) {
    const target = Math.floor(seconds * hz + 1e-8)
    while (this.ticks < target && !this.done) this.step()
  }
  step() {
    if (this.done) return
    this.ticks++
    if (!this.released) {
      this.rpm = Math.max(engine.idle, Math.min(4200, this.rpm + (this.throttle ? 4400 : -6000) / hz))
      if (this.brake) {
        if (++this.held === hz / 2) this.greenTick = this.ticks + hz * (2.5 + this.delay)
        return
      }
      this.held = 0
      if (this.green === null) return
      this.released = true
    }
    const ratio = engine.gears[this.gear - 1] * this.setup.drive
    const coupled = (((this.speed * ratio) / 0.335) * 30) / Math.PI
    const clutch = this.throttle && this.gear === 1 ? Math.max(1800, this.rpm - 2200 / hz) : engine.idle
    this.rpm = Math.min(engine.redline, Math.max(coupled, clutch))
    const powered = this.throttle && this.ticks >= this.cutUntil && coupled < engine.redline
    const parts = this.setup.parts
    let output = torque(this.rpm)
    if (parts?.includes('Cams')) output += this.rpm >= 4800 ? 40 : -35
    if (parts?.includes('Heads')) output += this.rpm > 5600 ? -30 : 35
    if (parts?.includes('Induction')) output += this.gear >= 3 ? 55 : -40
    if (parts?.includes('Nitrous') && this.gear === 2) output += 115
    const force = powered ? (output * ratio * 0.9) / 0.335 : 0
    this.spin = force > this.grip
    if (this.spin) this.spinTicks++
    const drag = this.rolling + 0.42 * this.speed ** 2
    const acceleration = (Math.min(this.grip, force) - drag) / this.mass
    const previous = this.distance
    const speed = Math.max(0, this.speed + acceleration / hz)
    this.distance += (speed + this.speed) / 2 / hz
    this.speed = speed
    // Beam timestamps lie between the two sampled axle positions.
    const crossing = (beam: number) =>
      this.distance < beam ? null : (this.ticks - 1 + (beam - previous) / (this.distance - previous)) / hz
    this.exit ??= crossing(0)
    this.sixty ??= crossing(split)
    this.trapEntry ??= crossing(finish - trap)
    this.finishTime ??= crossing(finish)
  }
}
