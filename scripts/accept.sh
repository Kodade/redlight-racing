#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."

npm run lint
npm test
npm run build
test -s dist/index.html
test -s dist/sw.js
test -s dist/icons/controls.svg
test -s dist/icons/instruments.svg
test -s dist/assets/green-light-*.png
cmp node_modules/three/LICENSE dist/three-LICENSE.txt
echo "accept: ok"
