import { career, prize, price, balance, permitted } from './game/career.ts'
import { catalog, parts } from './game/parts.ts'
import { Race, judge, breakout, cpuDial, validDial, type Mode } from './game/race.ts'
import { engine, choices, stock, type Setup } from './game/pass.ts'
import { feetToMeters, finish } from './game/geometry.ts'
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

let race = new Race()
let pass = race.player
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
    if (race.dial !== null && pass.distance >= finish / 2 && pass.speed > 10)
      return shift ? 'SHIFT' : pass.throttle ? 'Stay in or lift?' : 'Coasting'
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

function board() {
  const { cpu, dial } = race
  if (!cpu) return
  const gap = (pass.distance - cpu.distance) / feetToMeters(1)
  el('gap').textContent = cpu.done ? 'CPU finished' : pass.done ? 'Waiting for CPU' :
    !pass.released && !cpu.released ? startOrder(dial) :
    Math.abs(gap) < 0.05 ? 'Even' : `${Math.abs(gap).toFixed(1)} ft ${gap > 0 ? 'ahead' : 'behind'}`
  if (pass.done) el('pace').textContent = ''
  if (dial === null || pass.done || pass.distance < finish / 2) return
  const estimate = (power: boolean) => {
    const et = race.project(power)
    return et === null ? '—' : seconds(et) + (et < dial ? '↓' : '')
  }
  el('pace').textContent = `Est. s · Gas ${estimate(true)} / Lift ${estimate(false)}`
}

function render() {
  draw?.(pass, reduced, race.cpu)
  board()
  const shift = pass.canShift && pass.rpm >= engine.shift
  el('tree').classList.toggle('downtrack', !!race.cpu && pass.exit !== null && race.cpu.exit !== null)
  rows.forEach((row, i) => {
    const active = (p: typeof pass) => i === 0 ? p.preStage : i === 1 ? p.staged : p.lamp === i - 2
    row.classList.toggle('lit', active(pass))
    row.classList.toggle('cpu', !!race.cpu && active(race.cpu))
  })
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
  if (running && !rearm) race.advance((performance.now() - origin) / 1000)
}
function frame() {
  if (!running) return
  advance()
  if (race.done) return stop()
  render()
  animation = requestAnimationFrame(frame)
}
async function stop() {
  if (!running) return
  advance()
  if (race.done) render()
  running = false
  cancelAnimationFrame(animation)
  audio?.update(0, false)
  inputs.clear()
  rearm ||= pass.brake && !pass.released
  pass.brake = pass.throttle = false
  el('resume').hidden = race.done
  el('heading').textContent = pass.foul ? 'FOUL' : race.done ? 'Clean pass' : 'Paused'
  el('reason').textContent = pass.foul
    ? 'You cleared the beam before green. Hold the brake longer.'
    : race.done
      ? ''
      : rearm
        ? 'Resume, then hold the brake to restart the clock. Reapply throttle.'
        : 'Resume and reapply the pedals.'
  el('slip').hidden = !race.done
  el('compare').hidden = el('saveStatus').hidden = !race.done
  if (race.done) {
    const slip = record(pass, race)
    const won = await driver.award(race)
    const saved = book.add(slip)
    if (!saved) temporary++
    el('saveStatus').textContent = saved ? 'Saved on this device' : 'Save failed · This session only'
    if (slip.race) {
      const { cpu, dial } = slip.race
      const { winner, reason } = judge(slip, cpu, dial)
      el('heading').textContent = winner
      el('reason').textContent = reason
      if (won) el('saveStatus').textContent = `+${prize} credits · ${balance(driver.state)} total · ` + el('saveStatus').textContent
      if (driver.warning) el('saveStatus').textContent += ' · ' + driver.warning
    }
    el('slip').innerHTML =
      (slip.race ? racePaper(slip) : paper('Right lane', reaction(slip), seconds(slip.sixty), mph(slip), seconds(slip.elapsed))) +
      `<footer>${slip.setup.burnout} · ${slip.setup.psi} psi · ${slip.setup.drive.toFixed(2)} drive<br>
        Wheelspin ${seconds(slip.spin)} s${slip.setup.parts?.length ? '<br>' + slip.setup.parts.join(' · ') : ''}</footer>`
  }
  modal.showModal()
  el(race.done ? 'again' : 'resume').focus()
}
function resume() {
  modal.close()
  lane.tabIndex = -1
  lane.focus()
  enableAudio()
  origin = performance.now() - race.time * 1000
  running = true
  frame()
}
function start(setup: Setup, mode: Mode = 'Solo', dial?: number) {
  el('home').hidden = true
  lane.hidden = false
  draw ??= strip(document.querySelector('canvas')!)
  race = new Race(setup, mode, dial)
  pass = race.player
  el('rival').hidden = el('board').hidden = !race.cpu
  el('pair').textContent = race.dial === null ? 'Heads-up · CPU vs You' :
    `CPU ${seconds(cpuDial)} · You ${seconds(race.dial)} s`
  el('pace').textContent = race.dial === null ? '' : '↓ Under dial · Lift off throttle'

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
el('again').onclick = () => start(pass.setup, race.mode, race.dial ?? undefined)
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
    origin = performance.now() - race.time * 1000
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

const driver = career(() => window.localStorage, navigator.locks)
const book = logbook(() => window.localStorage)
let temporary = 0
const garage = document.querySelector<HTMLDialogElement>('#garage')!
const first = document.querySelector<HTMLSelectElement>('#first')!
const second = document.querySelector<HTMLSelectElement>('#second')!
const seconds = (value: number | null) => value === null ? '—' : value.toFixed(3)
const reaction = (s: Slip) => (s.reaction < 0 ? '−' : '+') + seconds(Math.abs(s.reaction))
const mph = (s: Slip) => s.speed === null ? '—' : (s.speed / 0.44704).toFixed(2)
function racePaper(s: Slip) {
  const { cpu, dial, opponentDial } = s.race!
  const status = (lane: Slip, d: number | null) =>
    lane.reaction < 0 ? 'FOUL' : breakout(lane, d) ? 'Breakout' : 'Clean'
  const lines = [
    ['Result', status(cpu, opponentDial), status(s, dial)],
    ['RT · s', reaction(cpu), reaction(s)],
    ['60 ft · s', seconds(cpu.sixty), seconds(s.sixty)],
    ['Trap · mph', mph(cpu), mph(s)],
    ['ET · s', seconds(cpu.elapsed), seconds(s.elapsed)],
  ]
  if (dial !== null) lines.unshift(['Dial · s', seconds(opponentDial), seconds(dial)])
  return `<table><thead><tr><th>${dial === null ? 'Heads-up' : 'Bracket'}</th><th>CPU</th><th>You</th></tr></thead>
    <tbody>${lines.map(([name, a, b]) => `<tr><th>${name}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`
}

function startOrder(dial: number | null) {
  if (dial === null || dial === cpuDial) return 'Same green'
  return `${dial > cpuDial ? 'You' : 'CPU'} first · ${seconds(Math.abs(dial - cpuDial))} s`
}
const eventSelect = el('event') as HTMLSelectElement
const dialInput = el('dialIn') as HTMLInputElement
function eventInfo() {
  el('bracket').hidden = eventSelect.value !== 'Bracket'
  dialInput.setCustomValidity(validDial(dialInput.valueAsNumber) ? '' : 'Enter 10–20 s, up to 3 decimals')
  el('handicap').textContent = `CPU dial ${seconds(cpuDial)} s · ` +
    (dialInput.validity.valid ? startOrder(dialInput.valueAsNumber) : 'Enter 10–20 s, up to 3 decimals')
}
eventSelect.onchange = dialInput.oninput = eventInfo

let draft = stock
function tune(setup: Setup) {
  draft = setup
  const { owned, wins } = driver.state
  el('wallet').textContent = `${balance(driver.state)} credits · Wins ${wins} · Owned ${owned.length}/6 ${driver.warning}`
  document.querySelector('summary')!.textContent = 'Parts counter · ' + (setup.parts?.join(', ') || 'Stock')
  for (const part of parts) {
    const button = el(part) as HTMLButtonElement
    const fitted = setup.parts?.includes(part)
    button.disabled = !owned.includes(part) && balance(driver.state) < price
    button.textContent = owned.includes(part) ? fitted ? 'Remove' : 'Fit' : 'Buy · ' + price
    button.setAttribute('aria-label', button.textContent + ' ' + part)
  }
  for (const button of el('tuning').querySelectorAll('button')) {
    const key = button.dataset.key as keyof typeof choices
    button.setAttribute('aria-pressed', String(button.value === String(setup[key])))
  }
}
function group(key: keyof typeof choices, title: string, hint: string) {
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

async function commitSetup(change: Promise<boolean>) {
  garage.inert = true
  const ok = await change
  garage.inert = false
  if (!ok) {
    tune(driver.state.setup)
    if (book.slips.length) compare()
    el('wallet').textContent += ' · Garage refreshed. Check setup and retry.'
    garage.scrollTop = 0
  }
  return ok
}
for (const part of parts) {
  const row = document.createElement('div')
  row.innerHTML = `<div><strong>${part}</strong><p>${catalog[part]}</p></div><button id="${part}"></button>`
  el('parts').append(row)
  el(part).onclick = async () => {
    if (!driver.state.owned.includes(part)) {
      if (await commitSetup(driver.buy(part))) {
        tune(draft)
        if (book.slips.length) compare()
      }
    } else {
      const fitted = draft.parts ?? []
      const setup = { ...draft, parts: parts.filter(p => fitted.includes(p) !== (p === part)) }
      if (await commitSetup(driver.save(setup))) tune(setup)
    }
    el(part).focus()
  }
}
el('stock').onclick = async () => {
  if (await commitSetup(driver.save(stock))) tune(stock)
  el('stock').focus()
}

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
  const canLoad = permitted(a.setup, driver.state.owned)
  const load = el('load') as HTMLButtonElement
  load.disabled = !canLoad
  load.textContent = canLoad ? 'Use A setup' : 'Parts not owned'
  const upgrades = parts.filter(p => a.setup.parts?.includes(p) || b?.setup.parts?.includes(p))
  upgrades.forEach((p, i) => metrics.splice(3 + i, 0, [p, s => s.setup.parts?.includes(p) ? 'Fitted' : 'Stock']))
  if (a.race || b?.race) metrics.push(
    ['Event', s => !s.race ? 'Solo' : s.race.dial === null ? 'Heads-up' : 'Bracket'],
    ['Result', s => s.race ? judge(s, s.race.cpu, s.race.dial, s.race.opponentDial ?? undefined).winner : '—'],
    ['Dial · s', s => seconds(s.race?.dial ?? null)],
    ['CPU dial', s => seconds(s.race?.opponentDial ?? null)],
    ['CPU ET · s', s => seconds(s.race?.cpu.elapsed ?? null)],
  )
  const title = (s: Slip) => s.reaction < 0 ? 'FOUL' : breakout(s, s.race?.dial ?? null) ? 'Under' : 'Clean'
  el('results').innerHTML = `<table><thead><tr><th>Right lane</th><th>A · ${title(a)}</th>
    <th>${b ? 'B · ' + title(b) : ''}</th></tr></thead><tbody>` +
    metrics.map(([name, format], i) =>
      `<tr class="${b && i < 3 + upgrades.length && format(a) !== format(b) ? 'changed' : ''}">
        <th>${name}</th><td>${format(a)}</td><td>${b ? format(b) : '—'}</td></tr>`
    ).join('') + '</tbody></table>'
}
function openGarage(setup: Setup, mode: Mode = 'Solo', dial: number | null = null) {
  el('shop').removeAttribute('open')
  eventSelect.value = mode
  dialInput.value = dial === null ? dialInput.defaultValue : seconds(dial)
  eventInfo()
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
  const setup = book.slips[first.selectedIndex].setup
  if (!permitted(setup, driver.state.owned)) return
  tune(setup)
  garage.querySelector('summary')!.focus()
  garage.scrollTop = 0
}
el('tune').onclick = () => openGarage(driver.state.setup)
el('night').onclick = () => openGarage(driver.state.setup, 'Heads-up')
el('compare').onclick = () => openGarage(pass.setup, race.mode, race.dial)
el('back').onclick = () => garage.close()
el('stage').onclick = async () => {
  if (eventSelect.value === 'Bracket' && !dialInput.reportValidity()) return
  if (!await commitSetup(driver.save(draft)) || !garage.open) return
  garage.close()
  start(draft, eventSelect.value as Mode, dialInput.valueAsNumber)
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workers = navigator.serviceWorker
  const status = el('offline')
  function checkBuild() {
    const worker = workers.controller
    status.textContent = ''
    if (!worker) return
    const channel = new MessageChannel()
    // Older workers may not answer. A controller change starts a fresh check.
    const timeout = setTimeout(() => {
      if (workers.controller === worker) status.textContent = 'Offline cache unavailable'
    }, 5000)
    channel.port1.onmessage = event => {
      if (workers.controller !== worker || event.data !== document.documentElement.dataset.build) return
      clearTimeout(timeout)
      status.textContent = 'Ready for offline play'
    }
    worker.postMessage('build', [channel.port2])
  }
  workers.addEventListener('controllerchange', checkBuild)
  checkBuild()
  workers.register('/sw.js', { updateViaCache: 'none' }).then(registration => {
    const installing = registration.installing
    installing?.addEventListener('statechange', () => {
      if (installing.state === 'redundant' && !workers.controller) status.textContent = 'Offline cache unavailable'
    })
  }).catch(() => {
    if (!workers.controller) status.textContent = 'Offline cache unavailable'
  })
}
