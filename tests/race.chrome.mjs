import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { socket, send, read, until, key, press } from './chrome.mjs'

async function click(id) {
  await read(`document.getElementById('${id}').click()`)
  if (id === 'stage') await until('!garage.open && !lane.hidden')
}
async function reload() {
  await send('Page.reload', {})
  await wait(600)
  await until('document.readyState === "complete" && !home.hidden')
}
async function check(width, height, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 3 })
  await reload()
  async function shot(name) {
    if (!process.env.EVIDENCE) return
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${process.env.EVIDENCE}/${width}-${name}.png`, data, 'base64')
  }
  await click('night')
  await read(`document.querySelector('[data-key=psi][value="24"]').click()`)
  await click('stage')
  await click('sound')
  if (await read('motion.ariaPressed === "false"')) await click('motion')
  const points = await read(`['brake','throttle','shift'].map((name,id)=>{
    const r = document.getElementById(name).getBoundingClientRect()
    return {x:r.x+r.width/2,y:r.y+r.height/2,id}
  })`)
  const touch = (type, ...ids) => send('Input.dispatchTouchEvent', {
    type, touchPoints: ids.map(i => points[i]),
  })
  const hold = async () => {
    if (mobile) await touch('touchStart', 0, 1)
    else {
      await key('Space')
      await key('ArrowUp')
    }
  }
  const release = () => mobile ? touch('touchEnd', 0) : key('Space', 'keyUp')
  const lift = () => mobile ? touch('touchEnd') : key('ArrowUp', 'keyUp')
  const runs = mobile ? ['Heads-up', 'Bracket'] : ['Heads-up', 'Bracket', 'Breakout']
  for (const mode of runs) {
    if (mode === 'Breakout') await click('again')
    if (mode === 'Bracket') {
      await click('compare')
      await read(`document.getElementById('event').value='Bracket'
        dialIn.value='${mobile ? 11.4 : 11.85}'
        dialIn.dispatchEvent(new Event('input'))`)
      await shot('setup')
      await click('stage')
    }
    await hold()
    await until('cue.textContent.startsWith("2 ·")')
    assert.ok(await read('document.querySelector(".cpu") !== null'))
    if (mobile && mode === 'Bracket')
      await until('document.querySelector(".row.cpu:not(.lit)") !== null')
    await shot(mode + '-tree')
    await until('cue.textContent.startsWith("GO")')
    await release()
    for (let gear = 1; gear <= 3; gear++) {
      await until(`gear.textContent === "${gear}" && cue.textContent === "SHIFT"`)
      if (mobile) {
        await touch('touchStart', 2)
        await touch('touchEnd', 2)
      } else await press('ShiftLeft')
    }
    if (mode === 'Bracket') {
      await until('pace.innerText.includes("Gas")')
      await shot('decision')
      await lift()
    }
    await until('modal.open')
    if (mode !== 'Bracket') await lift()
    if (mode === 'Breakout') assert.equal(await read('reason.textContent'), 'Your breakout')
    assert.ok(await read(`slip.innerText.includes("${mode}") && slip.innerText.includes("CPU")`))
    assert.equal(await read('modal.scrollWidth <= modal.clientWidth'), true)
    console.log(width, mode, await read('modal.innerText'))
    await shot(mode)
  }
  const settings = await read('pair.textContent')
  const activeDial = mobile ? '11.400' : '11.850'
  for (const cancel of ['Back', 'Escape']) {
    await click('compare')
    await read(`dialIn.value = '${cancel === 'Back' ? '1' : '12.345'}'
      dialIn.dispatchEvent(new Event('input'))`)
    if (cancel === 'Back') await click('back')
    else await press('Escape')
    await until('!garage.open && modal.open')
    await click('compare')
    assert.equal(await read('document.getElementById("event").value'), 'Bracket')
    assert.equal(await read('dialIn.value'), activeDial)
    assert.ok(await read('dialIn.validity.valid'))
    await shot('reopen-' + cancel)
    await click('back')
  }
  await click('again')
  assert.equal(await read('pair.textContent'), settings)
  if (mobile) {
    await hold()
    await until('gap.innerText.includes("behind")')
    await click('pause')
    await touch('touchEnd')
    await click('resume')
    await until('cue.textContent.includes("continue")')
    await shot('stagger')
    const state = '[gap.textContent,tree.innerHTML]'
    const frozen = await read(state)
    await wait(800)
    assert.deepEqual(await read(state), frozen)
    await hold()
    await until('cue.textContent.startsWith("GO")')
    await click('pause')
    await touch('touchEnd')
    await click('again')
  }
  await hold()
  await until('cue.textContent.startsWith("3 ·")')
  await release()
  await until('modal.open')
  await lift()
  assert.equal(await read('heading.textContent'), 'CPU wins')
  assert.ok(await read('slip.innerText.includes("FOUL")'))
  await shot('red')
  await click('leave')
  for (const [button, mode] of [['night', 'Heads-up'], ['tune', 'Solo']]) {
    await click(button)
    assert.equal(await read('document.getElementById("event").value'), mode)
    assert.equal(await read('dialIn.value'), '11.800')
    await click('back')
  }
  console.log(width, 'Back, Escape, retry and fresh defaults passed', activeDial)
  await reload()
  await click('tune')
  assert.ok(await read('results.innerText.includes("Bracket") && results.innerText.includes("FOUL")'))
  assert.equal(await read('garage.scrollWidth <= garage.clientWidth'), true)
  await read('results.scrollIntoView()')
  await shot('history')
}
try {
  await check(1280, 720, false)
  await check(360, 800, true)
} finally {
  socket.close()
}
