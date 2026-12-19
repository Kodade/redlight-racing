// Run against a fresh local preview tab as described in docs/features/timed-pass.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'

const tabs = await (await fetch(`http://127.0.0.1:${process.env.CHROME_PORT ?? 49177}/json/list`)).json()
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
  for (let i = 0; i < 240; i++) {
    if (await read(expression)) return
    await wait(50)
  }
  assert.fail(expression)
}
const codes = { Tab: 9, Enter: 13, Escape: 27, Space: 32, ArrowUp: 38, ShiftLeft: 16 }
const key = (code, type = 'keyDown') => send('Input.dispatchKeyEvent', {
  type, code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode: codes[code],
  text: type === 'keyUp' ? '' : ({ Enter: '\r', Space: ' ' }[code] ?? ''),
})
async function press(code) {
  await key(code)
  await key(code, 'keyUp')
}

export { socket, send, read, until, key, press }
