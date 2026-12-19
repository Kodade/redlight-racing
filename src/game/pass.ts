import { feetToMeters, finish, split } from './geometry.ts'

export const engine = { idle: 950, shift: 6100, redline: 6800, gears: [3.2, 2.05, 1.45, 1.08, 0.84] }
const hz = 240
const rollout = 0.24
const trap = feetToMeters(66)
const torque = (rpm: number) => 485 - 0.000015 * (rpm - 4300) ** 2

export class Pass {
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
    const left = (this.greenTick - this.ticks) / hz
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
  private step() {
    this.ticks++
    if (!this.released) {
      this.rpm = Math.max(engine.idle, Math.min(4200, this.rpm + (this.throttle ? 4400 : -6000) / hz))
      if (this.brake) {
        if (++this.held === hz / 2) this.greenTick = this.ticks + hz * 2.5
        return
      }
      this.held = 0
      if (this.green === null) return
      this.released = true
    }
    const ratio = engine.gears[this.gear - 1] * 3.73
    const coupled = (((this.speed * ratio) / 0.335) * 30) / Math.PI
    const clutch = this.throttle && this.gear === 1 ? Math.max(1800, this.rpm - 2200 / hz) : engine.idle
    this.rpm = Math.min(engine.redline, Math.max(coupled, clutch))
    const powered = this.throttle && this.ticks >= this.cutUntil && coupled < engine.redline
    const force = powered ? (torque(this.rpm) * ratio * 0.9) / 0.335 : 0
    const grip = 12600
    this.spin = force > grip
    const drag = 195 + 0.42 * this.speed ** 2
    const acceleration = (Math.min(grip, force) - drag) / 1460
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
