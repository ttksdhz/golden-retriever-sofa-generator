// main.ts — entry point for the Golden Retriever Sofa Cushion Contest entry.
// Runs the deterministic drawing logic in generate.js and writes the PNG
// to /output/entry.png, then prints its dimensions and byte size.
// Run: compile with Node's built-in type stripping, then `node main.js`.
//   node -e "require('node:module').stripTypeScriptTypes(...)" -> main.js

import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const require = createRequire(import.meta.url);
const { generateEntry, WIDTH, HEIGHT, OUT_PATH } = require("./generate.js") as {
  generateEntry: () => Buffer;
  WIDTH: number;
  HEIGHT: number;
  OUT_PATH: string;
};

const MAX_BYTES = 1_048_576; // contest limit: 1 MiB

const png: Buffer = generateEntry();
mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(OUT_PATH, png);
const sha256: string = createHash("sha256").update(png).digest("hex");
console.log(`Wrote ${OUT_PATH}: ${WIDTH}x${HEIGHT}, ${png.length} bytes`);
console.log(`SHA-256: ${sha256}`);
if (png.length > MAX_BYTES) {
  console.error(`ERROR: PNG exceeds the 1 MiB limit (${png.length} > ${MAX_BYTES})`);
  process.exit(1);
}
