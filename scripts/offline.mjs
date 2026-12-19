import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const files = ['index.html', 'icons/controls.svg', 'icons/instruments.svg', 'icons/favicon.svg',
  'icons/icon-32.png', 'icons/icon-180.png', ...readdirSync('dist/assets').sort().map(name => 'assets/' + name)]
const worker = readFileSync('scripts/worker.js', 'utf8')
const hash = createHash('sha256').update(worker)
for (const path of files) hash.update(path).update(readFileSync('dist/' + path))
writeFileSync('dist/sw.js', `const version = '${hash.digest('hex')}'
const files = ${JSON.stringify(files)}
${worker}`)
