// Run against a fresh local preview tab as described in docs/features/timed-pass.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'

const tabs = await (await fetch('http://127.0.0.1:49177/json/list')).json()
const tab = tabs.find(t => t.url === 'http://127.0.0.1:49176/')
assert.ok(tab, 'Open the preview in the test Chrome profile')
const socket = new WebSocket(tab.webSocketDebuggerUrl)
await once(socket, 'open')
let id = 0
async function send(method, params) {
  socket.send(JSON.stringify({ id: ++id, method, params }))
  for (;;) {
    const [event] = await once(socket, 'message', { signal: AbortSignal.timeout(5000) })
    const reply = JSON.parse(event.data)
    if (reply.id !== id) continue
    assert.ifError(reply.error)
    return reply.result
  }
}
async function read(expression) {
  const reply = await send('Runtime.evaluate', { expression, returnByValue: true })
  assert.ifError(reply.exceptionDetails)
  return reply.result.value
}
async function until(expression) {
  for (let i = 0; i < 100; i++) {
    if (await read(expression)) return
    await wait(50)
  }
  assert.fail(expression)
}
const codes = { Tab: 9, Enter: 13, Escape: 27, Space: 32, ArrowUp: 38 }
const key = (code, type = 'keyDown') => send('Input.dispatchKeyEvent', {
  type, code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode: codes[code],
  text: type === 'keyUp' ? '' : ({ Enter: '\r', Space: ' ' }[code] ?? ''),
})
async function press(code) {
  await key(code)
  await key(code, 'keyUp')
}

try {
  await send('Page.reload', {})
  await wait(500)
  await until('document.readyState === "complete"')
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false })
  await read('document.getElementById("enter").click()')
  for (const activation of ['Space', 'Enter']) {
    for (const setting of ['sound', 'motion']) {
      await press('Tab')
      await press('Tab')
      if (setting === 'motion') await press('Tab')
      assert.equal(await read('document.activeElement.id'), setting)
      const state = setting === 'sound' ? 'sound.textContent' : 'motion.ariaPressed'
      const before = await read(state)
      await press(activation)
      assert.notEqual(await read(state), before)
      assert.equal(await read('document.activeElement.id'), 'lane')
    }
  }
  await press('Tab')
  await press('Tab')
  await press('Enter')
  assert.equal(await read('sound.textContent'), 'Unmute')
  for (const pause of ['Escape', 'blur']) {
    await key('Space')
    await until('cue.textContent.startsWith("Staged")')
    for (let i = 0; i < 2; i++) {
      if (pause === 'Escape') await press('Escape')
      else await read('window.dispatchEvent(new Event("blur"))')
      if (!i) await key('Space', 'keyUp')
      assert.equal(await read('document.activeElement.id'), 'resume')
      await press('Enter')
    }
    const lamps = '[...document.querySelectorAll(".row.lit")].map(row => row.textContent)'
    const staged = await read(lamps)
    await key('ArrowUp')
    await wait(1800)
    assert.deepEqual(await read(lamps), staged)
    assert.equal(await read('cue.textContent'), 'Hold brake to continue')
    await key('Space')
    await until('cue.textContent.startsWith("3 ·")')
    assert.equal(await read('sound.textContent'), 'Unmute')
    assert.equal(await read('document.getElementById("clock").textContent'), '0.000 s')
    await key('Space', 'keyUp')
    await until('document.querySelector("dialog").open')
    await key('ArrowUp', 'keyUp')
    assert.equal(await read('heading.textContent'), 'FOUL')
    assert.equal(await read('document.getElementById("clock").textContent'), '— s')
    assert.equal(await read('slip.querySelector("dd:last-child").textContent'), '— s')
    console.log(pause, await read('slip.innerText'))
    await press('Enter')
  }
} finally {
  socket.close()
}
