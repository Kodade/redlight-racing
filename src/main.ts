import { Pass, engine, choices, stock, type Setup } from './game/pass.ts'
import { feetToMeters } from './game/geometry.ts'
import { logbook, record, type Slip } from './game/slips.ts'
import { strip } from './strip.ts'
import { motor } from './sound.ts'

const el = (id: string) => document.getElementById(id)!
const lane = el('lane')
const modal = document.querySelector('dialog')!
const rows = [...document.querySelectorAll('.row')]
const icon = (id: string, file = 'controls') =>
  `<svg width="24" height="24" aria-hidden="true"><use href="/icons/${file}.svg#${id}"/></svg>`
for (const button of document.querySelectorAll<HTMLElement>('[data-icon]')) {
  const name = button.dataset.icon!
  button.insertAdjacentHTML(
    'afterbegin',
    icon(name, ['shift', 'grip'].includes(name) ? 'instruments' : 'controls'),
  )
}
function paper(label: string, rt: string, split: string, speed: string, et: string) {
  return (
    `<small>${icon('slip', 'instruments')} ${label}</small><dl>` +
    [
      ['Reaction', rt, 's'],
      ['60 ft', split, 's'],
      ['Trap', speed, 'mph'],
      ['¼ mile', et, 's'],
    ]
      .map(([name, value, unit]) => `<dt>${name}</dt><dd>${value} ${unit}</dd>`)
      .join('') +
    '</dl>'
  )
}
el('sample').innerHTML = paper('Sample slip', '+0.042', '1.852', '118.02', '12.014')
const angle = (rpm: number) => 180 * (rpm / engine.redline - 1)
for (let i = 0; i * 200 <= engine.redline; i++) {
  const rpm = i * 200
  el('gauge').innerHTML +=
    `<path transform="rotate(${angle(rpm)} 100 100)" d="M${i % 5 ? 185 : 177} 100H196" stroke="${rpm >= engine.shift ? '#ff7267' : '#fff0d6'}" stroke-width="4"/>`
}
el('gauge').innerHTML += '<path id="needle" d="M100 95L193 100L100 105Z" fill="#ff392f"/>'

let pass = new Pass()
let origin = 0
let running = false
let animation = 0
let rearm = false
let draw: ReturnType<typeof strip> | undefined
let audio: ReturnType<typeof motor> | undefined
let muted = false
let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
function settings() {
  el('sound').innerHTML = icon(muted ? 'muted' : 'sound') + (muted ? 'Unmute' : 'Mute')
  el('motion').setAttribute('aria-pressed', String(reduced))
  if (muted) audio?.update(0, false)
}
settings()
function enableAudio() {
  if (!muted && window.AudioContext) {
    audio ??= motor()
    void audio.start()
  }
}
el('sound').onclick = () => {
  muted = !muted
  settings()
  lane.focus()
  enableAudio()
}
el('motion').onclick = () => {
  reduced = !reduced
  settings()
  lane.focus()
}

function guidance(shift: boolean) {
  if (rearm) return 'Hold brake to continue'
  if (pass.foul) return 'FOUL'
  if (pass.done) return 'Finish'
  if (pass.released) {
    if (!pass.throttle) return 'Hold throttle'
    if (shift) return 'SHIFT'
    if (pass.exit === null) return pass.lamp === 3 ? 'GO' : 'Rolling…'
    return 'Full throttle'
  }
  if (!pass.brake) return 'Hold brake to stage'
  if (!pass.staged) return 'Staging…'
  if (pass.lamp === 3) return 'GO · Release brake'
  if (pass.lamp >= 0) return `${3 - pass.lamp} · Hold brake`
  return 'Staged · Build revs'
}

function render() {
  draw?.(pass, reduced)
  const shift = pass.canShift && pass.rpm >= engine.shift
  rows.forEach((row, i) =>
    row.classList.toggle('lit', i === 0 ? pass.preStage : i === 1 ? pass.staged : pass.lamp === i - 2),
  )
  const message = guidance(shift)
  if (el('cue').textContent !== message) el('cue').textContent = message
  el('cue').className = pass.foul ? 'foul' : shift ? 'amber' : message.startsWith('GO') ? 'go' : ''
  el('shift').classList.toggle('amber', shift)
  el('brake').classList.toggle('pressed', pass.brake)
  el('throttle').classList.toggle('pressed', pass.throttle)
  el('grip').classList.toggle('spin', pass.spin)
  el('grip').lastChild!.textContent = pass.spin ? 'Spin' : 'Grip'
  el('gear').textContent = String(pass.gear)
  el('rpm').textContent = String(Math.round(pass.rpm))
  el('needle').setAttribute('transform', `rotate(${angle(pass.rpm)} 100 100)`)
  el('distance').textContent =
    Math.min(1320, Math.max(0, Math.floor(pass.distance / feetToMeters(1)))) + ' FT'
  el('clock').textContent = pass.foul ? '— s' : (pass.elapsed ?? 0).toFixed(3) + ' s'
  if (!muted) audio?.update(pass.rpm, pass.spin)
}

function advance() {
  if (running && !rearm) pass.advance((performance.now() - origin) / 1000)
}
function frame() {
  if (!running) return
  advance()
  if (pass.done) return stop()
  render()
  animation = requestAnimationFrame(frame)
}
function stop() {
  if (!running) return
  advance()
  if (pass.done) render()
  running = false
  cancelAnimationFrame(animation)
  audio?.update(0, false)
  inputs.clear()
  rearm ||= pass.brake && !pass.released
  pass.brake = pass.throttle = false
  el('resume').hidden = pass.done
  el('heading').textContent = pass.foul ? 'FOUL' : pass.done ? 'Clean pass' : 'Paused'
  el('reason').textContent = pass.foul
    ? 'You cleared the beam before green. Hold the brake longer.'
    : pass.done
      ? ''
      : rearm
        ? 'Resume, then hold the brake to restart the clock. Reapply throttle.'
        : 'Resume and reapply the pedals.'
  el('slip').hidden = !pass.done
  el('compare').hidden = el('saveStatus').hidden = !pass.done
  if (pass.done) {
    const slip = record(pass)
    const saved = book.add(slip)
    if (!saved) temporary++
    el('saveStatus').textContent = saved ? 'Saved on this device' : 'Save failed · This session only'
    el('slip').innerHTML =
      paper('Right lane', reaction(slip), seconds(slip.sixty), mph(slip), seconds(slip.elapsed)) +
      `<footer>${slip.setup.burnout} · ${slip.setup.psi} psi · ${slip.setup.drive.toFixed(2)} drive<br>
        Wheelspin ${seconds(slip.spin)} s</footer>`
  }
  modal.showModal()
  el(pass.done ? 'again' : 'resume').focus()
}
function resume() {
  modal.close()
  lane.tabIndex = -1
  lane.focus()
  enableAudio()
  origin = performance.now() - pass.time * 1000
  running = true
  frame()
}
function start(setup: Setup) {
  el('home').hidden = true
  lane.hidden = false
  draw ??= strip(document.querySelector('canvas')!)
  pass = new Pass(setup)
  rearm = false
  resume()
}
function leave() {
  running = false
  cancelAnimationFrame(animation)
  inputs.clear()
  audio?.update(0, false)
  modal.close()
  lane.hidden = true
  el('home').hidden = false
  el('enter').focus()
}
el('enter').onclick = () => start(stock)
el('again').onclick = () => start(pass.setup)
el('resume').onclick = resume
el('exit').onclick = el('leave').onclick = leave
el('pause').onclick = stop
modal.oncancel = (e) => e.preventDefault()
window.onblur = stop
document.onvisibilitychange = () => {
  if (document.hidden) stop()
}

const inputs = new Map<string, string>()
function control(source: string, action?: string) {
  if (!running) return
  advance()
  if (action === 'shift') {
    pass.shift()
    return
  }
  if (action) inputs.set(source, action)
  else inputs.delete(source)
  const held = [...inputs.values()]
  pass.brake = held.includes('brake') && !pass.released
  pass.throttle = held.includes('throttle')
  if (rearm && pass.brake) {
    origin = performance.now() - pass.time * 1000
    rearm = false
  }
}
const keys: Record<string, string> = {
  Space: 'brake',
  ArrowUp: 'throttle',
  ShiftLeft: 'shift',
  ShiftRight: 'shift',
}
window.onkeydown = (e) => {
  if (!running) return
  if (e.code === 'Escape') {
    stop()
    return
  }
  if (!keys[e.code] || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return
  e.preventDefault()
  if (!e.repeat) control(e.code, keys[e.code])
}
window.onkeyup = (e) => {
  if (inputs.has(e.code)) control(e.code)
}
for (const button of document.querySelectorAll<HTMLElement>('.pedals button')) {
  button.oncontextmenu = (e) => e.preventDefault()
  button.onpointerdown = (e) => {
    if (e.button !== 0) return
    lane.focus()
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    control(String(e.pointerId), button.id)
  }
  button.onpointerup = (e) => control(String(e.pointerId))
  button.onpointercancel = stop
  button.onlostpointercapture = (e) => {
    if (inputs.has(String(e.pointerId))) stop()
  }
  button.onblur = () => {
    if (inputs.get('Enter') === button.id || inputs.get('Space') === button.id) stop()
  }
  button.onkeydown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) control(e.code, button.id)
    }
  }
}

const book = logbook(() => window.localStorage)
let temporary = 0
const garage = document.querySelector<HTMLDialogElement>('#garage')!
const first = document.querySelector<HTMLSelectElement>('#first')!
const second = document.querySelector<HTMLSelectElement>('#second')!
const seconds = (value: number | null) => value === null ? '—' : value.toFixed(3)
const reaction = (s: Slip) => (s.reaction < 0 ? '−' : '+') + seconds(Math.abs(s.reaction))
const mph = (s: Slip) => s.speed === null ? '—' : (s.speed / 0.44704).toFixed(2)
let draft = stock
function tune(setup: Setup) {
  draft = setup
  for (const button of el('tuning').querySelectorAll('button')) {
    const key = button.dataset.key as keyof Setup
    button.setAttribute('aria-pressed', String(button.value === String(setup[key])))
  }
}
function group(key: keyof Setup, title: string, hint: string) {
  const field = document.createElement('fieldset')
  field.innerHTML = `<legend>${title}</legend><p>${hint}</p>`
  for (const value of choices[key]) {
    const button = document.createElement('button')
    button.dataset.key = key
    button.value = String(value)
    button.textContent = key === 'drive' ? Number(value).toFixed(2) : String(value)
    button.onclick = () => tune({ ...draft, [key]: value })
    field.append(button)
  }
  el('tuning').append(field)
}
group('burnout', 'Burnout', 'Warm for grip. Cold or overheated tires slide.')
group('psi', 'Tire pressure · psi', 'Lower for bite, higher for less rolling drag.')
group('drive', 'Final drive', 'Higher ratios pull harder and shift sooner.')

function compare() {
  const a = book.slips[first.selectedIndex]
  const b = book.slips[second.selectedIndex]
  const metrics: [string, (s: Slip) => string][] = [
    ['Burnout', s => s.setup.burnout],
    ['Tires · psi', s => String(s.setup.psi)],
    ['Drive', s => s.setup.drive.toFixed(2)],
    ['Spin · s', s => seconds(s.spin)],
    ['RT · s', reaction],
    ['60 ft · s', s => seconds(s.sixty)],
    ['Trap · mph', mph],
    ['¼ mi · s', s => seconds(s.elapsed)],
  ]
  const title = (s: Slip) => s.reaction < 0 ? 'FOUL' : 'Clean'
  el('results').innerHTML = `<table><thead><tr><th>Right lane</th><th>A · ${title(a)}</th>
    <th>${b ? 'B · ' + title(b) : ''}</th></tr></thead><tbody>` +
    metrics.map(([name, format], i) =>
      `<tr class="${b && i < 3 && format(a) !== format(b) ? 'changed' : ''}">
        <th>${name}</th><td>${format(a)}</td><td>${b ? format(b) : '—'}</td></tr>`
    ).join('') + '</tbody></table>'
}
function openGarage(setup: Setup) {
  tune(setup)
  const { slips, available, skipped } = book
  el('historyStatus').textContent = [
    slips.length ? 'Newest first · Change one setting and repeat your launch.' : 'Finish a pass to see it here.',
    available ? '' : 'Storage unavailable.',
    temporary ? `${temporary} session only.` : '',
    skipped ? `${skipped} unreadable or incompatible. Kept intact.` : '',
  ].join(' ')
  el('results').hidden = el('comparison').hidden = !slips.length
  second.parentElement!.hidden = slips.length < 2
  for (const select of [first, second]) {
    select.replaceChildren()
    slips.forEach((s, i) => select.add(new Option(
      `#${slips.length - i} · ${s.reaction < 0 ? 'FOUL' : seconds(s.elapsed) + ' s'}`,
    )))
  }
  second.selectedIndex = slips.length > 1 ? 1 : -1
  if (slips.length) compare()
  garage.showModal()
  garage.scrollTop = 0
}
first.onchange = second.onchange = compare
el('load').onclick = () => {
  tune(book.slips[first.selectedIndex].setup)
  garage.querySelector('button')!.focus()
  garage.scrollTop = 0
}
el('tune').onclick = () => openGarage(stock)
el('compare').onclick = () => openGarage(pass.setup)
el('back').onclick = () => garage.close()
el('stage').onclick = () => {
  garage.close()
  start(draft)
}
