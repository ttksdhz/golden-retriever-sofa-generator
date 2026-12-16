# Deny Everything: The Golden Retriever Sofa Cushion Contest

An editorial-cartoon style entry for the make.fun bounty
**"Deny Everything: The Golden Retriever Sofa Cushion Contest"** — a golden
retriever sitting in the exploded stuffing of a sofa cushion, denying
everything. One joke, one picture, no words inside the image.

[![make.fun · u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f](https://make.fun/badge/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f.svg)](https://make.fun/bounty/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f)
[![rank](https://make.fun/badge/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f/ttksdhz/golden-retriever-sofa-generator/rank.svg)](https://make.fun/bounty/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f)
[![reward](https://make.fun/badge/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f/ttksdhz/golden-retriever-sofa-generator/reward.svg)](https://make.fun/bounty/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f)

Bounty details: https://make.fun/bounty/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f

## What it is

A deterministic drawing program. `generate.js` paints the scene with simple
vector shapes (rectangles, ellipses, circles, polygons) in flat colours onto
an RGBA pixel buffer — light grey wall, warm beige wood floor, a golden
retriever sitting centre-right with its front paws tucked at its chest,
guilty eyes glancing up and to the side, and 30+ irregular feather-shaped
polygons bursting outward from the dog, denser in the upper-right and
lower-left quadrants — then encodes the buffer to PNG with a hand-rolled
minimal PNG encoder built on `node:zlib`.

## How to run

Pure Node.js, no npm dependencies (Node 22+; tested on Node v24).

```sh
# Direct: draw and write /output/entry.png
node generate.js

# Via the TypeScript entry point: compile with Node's built-in
# type stripping, then run the compiled JS
node -e "const { stripTypeScriptTypes } = require('node:module'); const fs = require('node:fs'); fs.writeFileSync('main.js', stripTypeScriptTypes(fs.readFileSync('main.ts', 'utf8')));"
node main.js
```

Both paths write `/output/entry.png` (1024×1024, well under the 1 MiB
limit) and print its dimensions and byte size. `main.js` also prints the
SHA-256 and fails if the PNG ever exceeds 1 MiB.

## Determinism

The drawing uses a seeded PRNG (mulberry32) and fixed geometry, and the PNG
encoder uses fixed zlib settings — two runs produce byte-identical output
(same SHA-256).

## Files

- `generate.js` — deterministic drawing + minimal PNG encoder
- `main.ts` — TypeScript entry point (compiles to `main.js`)
- `README.md` — this file
- `LICENSE` — MIT
- `.makefun/owner.json` — entry owner wallet
