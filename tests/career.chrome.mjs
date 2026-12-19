// Use isolated loopback origins. Stop each production server before the offline race.
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { socket, send, read, until, key, press } from './chrome.mjs'

const network = offline => send('Network.emulateNetworkConditions', {
  offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1,
})
const click = id => read(`document.getElementById('${id}').click()`)
async function check(width, height, mobile) {
  const host = '127.0.0.1'
  const server = await preview({ preview: { host, port: 0, strictPort: true } })
  const url = `http://${host}:${server.httpServer.address().port}/`
  async function shot(name) {
    if (!process.env.EVIDENCE) return
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${process.env.EVIDENCE}/${width}-career-${name}.png`, data, 'base64')
  }
  async function drive() {
    await click('stage')
    await until('!garage.open && !lane.hidden')
    await click('sound')
    if (await read('motion.ariaPressed === "false"')) await click('motion')
    const points = await read(`[brake, throttle, shift].map((button,id) => {
      const r = button.getBoundingClientRect()
      return { x:r.x+r.width/2, y:r.y+r.height/2, id }
    })`)
    const touch = (type, ...ids) => send('Input.dispatchTouchEvent', {
      type, touchPoints: ids.map(id => points[id]),
    })
    if (mobile) await touch('touchStart', 0, 1)
    else {
      await key('Space')
      await key('ArrowUp')
    }
    await until('cue.textContent.startsWith("GO")')
    if (mobile) await touch('touchEnd', 0)
    else await key('Space', 'keyUp')
    for (let gear = 1; gear <= 3; gear++) {
      await until(`gear.textContent === "${gear}" && cue.textContent === "SHIFT"`)
      if (mobile) {
        await touch('touchStart', 2)
        await touch('touchEnd', 2)
      } else await press('ShiftLeft')
    }
    await until('modal.open')
    if (mobile) await touch('touchEnd')
    else await key('ArrowUp', 'keyUp')
    console.log(width, await read('modal.innerText'))
    assert.ok(await read('modal.scrollWidth <= modal.clientWidth'))
  }
  try {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 3 })
    await send('Page.navigate', { url })
    await until(`location.href === "${url}" && navigator.serviceWorker.controller && offline.textContent.includes("Ready")`)
    await click('night')
    assert.ok(await read('wallet.textContent.startsWith("0 credits") && Cams.disabled'))
    await read(`document.querySelector('[data-key=psi][value="18"]').click()`)
    await shot('garage')
    await drive()
    assert.equal(await read('heading.textContent'), 'You win')
    await shot('win')
    await click('compare')
    await read('shop.open = true')
    await click('Cams')
    await until('Cams.textContent === "Fit" && Heads.disabled')
    await click('Cams')
    await until('Cams.textContent === "Remove"')
    await server.close()
    await network(true)
    await send('Network.setCacheDisabled', { cacheDisabled: true })
    await send('Page.reload', {})
    await until('document.readyState === "complete" && !home.hidden && !navigator.onLine')
    assert.ok(await read('performance.getEntriesByType("navigation")[0].workerStart > 0 && sample.innerText.length > 0'))
    await click('night')
    await read('shop.open = true')
    assert.ok(await read('Cams.textContent === "Remove" && Heads.disabled && first.length === 1'))
    assert.ok(await read('garage.scrollWidth <= garage.clientWidth && wallet.textContent.startsWith("0 credits")'))
    await shot('offline')
    await read('shop.open = false')
    await drive()
    assert.ok(await read('slip.innerText.includes("Cams") && slip.innerText.includes("18 psi")'))
    await shot('second')
    await click('compare')
    assert.ok(await read('first.length === 2 && results.innerText.includes("Cams")'))
    await read('shop.open = true')
    await click('stock')
    await until('Cams.textContent === "Fit"')

    // Replay the purchase from another tab while this garage has the Cams slip selected.
    const saved = await read('localStorage["redlight.career"]')
    await read(`localStorage["redlight.career"] = JSON.stringify({ ...JSON.parse(localStorage["redlight.career"]), owned: [] })`)
    await send('Page.reload', {})
    await until('document.readyState === "complete" && !home.hidden')
    await click('night')
    await read('shop.open = true')
    assert.ok(await read('load.disabled && load.textContent === "Parts not owned" && !Heads.disabled'))
    await read(`localStorage["redlight.career"] = ${JSON.stringify(saved)}`)
    await click('Heads')
    await until('wallet.textContent.includes("Garage refreshed")')
    assert.equal(await read('localStorage["redlight.career"]'), saved)
    assert.ok(await read('garage.open && shop.open && !load.disabled && load.textContent === "Use A setup"'))
    await click('load')
    assert.equal(await read('Cams.textContent'), 'Remove')
    console.log(width, 'Stale purchase preserved career and enabled Cams slip in place')
  } finally {
    if (server.httpServer.listening) await server.close()
    await network(false)
    await send('Network.setCacheDisabled', { cacheDisabled: false })
    await send('Page.navigate', { url: 'http://127.0.0.1:49176/' })
  }
}
try {
  await check(1280, 720, false)
  await check(360, 800, true)
} finally {
  socket.close()
}
