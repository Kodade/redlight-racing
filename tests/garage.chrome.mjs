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
  await read('document.body.style.filter = "grayscale(1)"')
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
  await click('enter')
  await click('sound')
  if (await read('motion.ariaPressed === "false"')) await click('motion')
  const points = await read(`['brake','throttle','shift'].map((name,id)=>{
    const r = document.getElementById(name).getBoundingClientRect()
    return {x:r.x+r.width/2,y:r.y+r.height/2,id}
  })`)
  const touch = (type, ...ids) => send('Input.dispatchTouchEvent', {
    type, touchPoints: ids.map(i => points[i]),
  })
  async function run(mode, psi) {
    if (mobile) await touch('touchStart', 0, 1)
    else {
      await key('Space')
      await key('ArrowUp')
    }
    await until(mode === 'foul' ? 'cue.textContent.startsWith("3 ·")' : 'cue.textContent.startsWith("GO")')
    if (mode === 'late') await wait(1000)
    if (mobile) await touch('touchEnd', 0)
    else await key('Space', 'keyUp')
    if (mode !== 'foul') {
      await until('grip.classList.contains("spin")')
      await shot('spin')
      for (let gear = 1; gear <= 3; gear++) {
        await until(`gear.textContent === "${gear}" && cue.textContent === "SHIFT"`)
        if (mobile) {
          await touch('touchStart', 2)
          await touch('touchEnd', 2)
        } else await press('ShiftLeft')
      }
    }
    await until('modal.open')
    if (mobile) await touch('touchEnd')
    else await key('ArrowUp', 'keyUp')
    assert.equal(await read('heading.innerText'), mode === 'foul' ? 'FOUL' : 'Clean pass')
    assert.ok(await read(`slip.innerText.includes("${psi} psi")`))
    console.log(width, mode, await read('slip.innerText'))
    await shot(mode)
  }
  await run('clean', 24)
  await click('again')
  await run('late', 24)
  await click('compare')
  await read(`document.querySelector('button[value="18"]').click()`)
  await shot('garage')
  await click('stage')
  await run('soft', 18)
  await click('again')
  await run('foul', 18)
  await reload()
  await click('tune')
  await read('results.scrollIntoView()')
  assert.ok(await read('first.options.length >= 3 && results.innerText.includes("FOUL")'))
  await read('first.selectedIndex=1; second.selectedIndex=2; first.dispatchEvent(new Event("change"))')
  assert.equal(await read('results.querySelectorAll(".changed").length'), 1)
  assert.equal(await read('garage.scrollWidth <= garage.clientWidth'), true)
  await shot('compare')
  await click('load')
  assert.equal(await read('document.querySelector("[data-key=psi][aria-pressed=true]").value'), '18')
}
try {
  await check(1280, 720, false)
  await check(360, 800, true)
} finally {
  socket.close()
}
