#!/bin/sh
# يبني simulator/index.html من نواة الخاتم. المتطلب: pip install ziglang
set -e
cd "$(dirname "$0")"
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
"${PYTHON:-python3}" -m ziglang c++ -target wasm32-freestanding -Oz -fno-exceptions -fno-rtti -nostdlib \
  -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all wasm.cpp -o "$t/ring.wasm"
node - "$t/ring.wasm" <<'J'
const fs = require('fs');
const names = [...fs.readFileSync('../firmware/bitmaps.h', 'utf8').matchAll(/name_\d+\}\},  \/\/ (.+)/g)].map(m => m[1]);
fs.writeFileSync('index.html', fs.readFileSync('template.html', 'utf8')
  .replace('/*NAMES*/', () => JSON.stringify(names))
  .replace('/*WASM*/', () => fs.readFileSync(process.argv[2]).toString('base64')));
J
