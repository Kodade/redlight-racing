// Pass the first build's dist directory. Serve the second from dist on the same origin.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import { once } from 'node:events'
import { extname } from 'node:path'
import { socket, send, read, until } from './chrome.mjs'

const prior = process.argv[2]
const script = dir => readFileSync(dir + '/index.html', 'utf8').match(/src="(\/assets\/[^"]+\.js)"/)[1]
const a = script(prior)
const b = script('dist')
assert.notEqual(a, b)
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css',
  '.png': 'image/png', '.svg': 'image/svg+xml' }
const network = offline => send('Network.emulateNetworkConditions', {
  offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1,
})
const ready = 'offline.textContent === "Ready for offline play"'
const loaded = path => `document.querySelector('script[src="${path}"]') && window.sample?.innerText.length > 0`

async function upgrade(fault) {
  let updating = false
  let injected = false
  const server = createServer((req, res) => {
    const path = req.url === '/' ? '/index.html' : req.url
    let dir = updating ? 'dist' : prior
    if (updating && fault === 'stale' && req.url === '/index.html') {
      injected = true
      dir = prior
    }
    if (updating && fault === 'missing' && path === '/icons/icon-180.png') {
      injected = true
      return res.writeHead(404).end()
    }
    if (!/^\/(assets\/|icons\/)?[\w.-]+$/.test(path) || !types[extname(path)]) return res.writeHead(404).end()
    try {
      const bytes = readFileSync(dir + path)
      res.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-store' }).end(bytes)
    } catch {
      res.writeHead(404).end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = `http://127.0.0.1:${server.address().port}/`
  try {
    await send('Page.navigate', { url })
    await until(`location.href === "${url}" && ${loaded(a)} && navigator.serviceWorker.controller && ${ready}`)
    updating = true
    await send('Page.reload', {})
    await until(loaded(b))
    if (fault) {
      for (let i = 0; !injected && i < 100; i++) await wait(50)
      await read('navigator.serviceWorker.getRegistration().then(r => window.registration = r)')
      await until('window.registration && !registration.installing && !registration.waiting && offline.textContent')
    } else await until(ready)
    assert.equal(await read(ready), !fault)
    assert.equal(injected, !!fault)
    await new Promise(resolve => server.close(resolve))
    await network(true)
    await read('window.beforeReload = true')
    await send('Page.reload', {})
    await until(`!window.beforeReload && !navigator.onLine && ${loaded(fault ? a : b)} && ${ready}`)
    await read(`(async () => {
      const keys = (await caches.keys()).filter(key => key.startsWith('redlight.shell.'))
      if (keys.length !== 1 || keys[0] !== 'redlight.shell.' + document.documentElement.dataset.build) return
      const files = await (await caches.open(keys[0])).keys()
      const responses = await Promise.all(files.map(file => fetch(file.url)))
      window.completeShell = responses.length === 9 && responses.every(response => response.ok)
    })()`)
    await until('window.completeShell')
    console.log(fault || 'success', 'offline reload', fault ? a : b)
  } finally {
    if (server.listening) server.close()
    await network(false)
    await send('Page.navigate', { url: 'http://127.0.0.1:49176/' })
  }
}

try {
  await send('Network.setCacheDisabled', { cacheDisabled: true })
  for (const fault of ['stale', 'missing', null]) await upgrade(fault)
} finally {
  await send('Network.setCacheDisabled', { cacheDisabled: false })
  socket.close()
}
