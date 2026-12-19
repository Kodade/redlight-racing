// Run against a fresh local preview tab as described in docs/features/timed-pass.
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { socket, send, read, until, key, press } from './chrome.mjs'

try {
  await send('Emulation.setTouchEmulationEnabled', { enabled: false })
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
