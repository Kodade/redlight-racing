import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const files = ['index.html', 'icons/controls.svg', 'icons/instruments.svg', 'icons/favicon.svg',
  'icons/icon-32.png', 'icons/icon-180.png', ...readdirSync('dist/assets').sort().map(name => 'assets/' + name)]
const worker = readFileSync('scripts/worker.js', 'utf8')
const hash = createHash('sha256').update(worker)
for (const path of files) hash.update(path).update(readFileSync('dist/' + path))
const version = hash.digest('hex')
// Stamp the page before computing integrity for the final HTML bytes.
const html = readFileSync('dist/index.html', 'utf8')
writeFileSync('dist/index.html', html.replace('<html ', `<html data-build="${version}" `))
const integrity = files.map(path =>
  'sha256-' + createHash('sha256').update(readFileSync('dist/' + path)).digest('base64'))
writeFileSync('dist/sw.js', `const version = '${version}'
const files = ${JSON.stringify(files)}
const integrity = ${JSON.stringify(integrity)}
${worker}`)
