// news-image-20261203 entry (Node 22, standard library only).
//
// The entry image is the entry.png beside this file: a three-panel front page of
// 3 December 2026 world news (Kyiv strike, NSA quantum warning with Bitcoin down
// 15%, Nvidia Senate chip hearing, UN famine footer). This program copies those
// exact bytes to /output/entry.png, which is all the judge ever sees.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const source = new URL('./entry.png', import.meta.url);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

const bytes = readFileSync(source);

// Gate self-check: the scorer only accepts a whole PNG/JPEG of at most
// 1 MiB and 1024x1024. Fail loudly here rather than ship a refused image.
const MAX_BYTES = 1048576;
const MAX_DIM = 1024;
const problems: string[] = [];

if (bytes.length > MAX_BYTES) {
  problems.push(`image is ${bytes.length} bytes (max ${MAX_BYTES})`);
}

const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const isPng =
  bytes.length >= 24 &&
  pngMagic.every((v, i) => bytes[i] === v) &&
  bytes.toString('ascii', 12, 16) === 'IHDR';

if (!isPng) {
  problems.push('image is not a PNG with a readable IHDR');
} else {
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width > MAX_DIM || height > MAX_DIM || width < 1 || height < 1) {
    problems.push(`image is ${width}x${height} pixels (max ${MAX_DIM}x${MAX_DIM})`);
  }
}

if (problems.length > 0) {
  for (const p of problems) console.error(`gate: ${p}`);
  process.exit(1);
}

writeFileSync(target, bytes);

// Read back what landed in /output and prove it is byte-identical: the
// program runs twice in the grader and both runs must write the same bytes.
const written = readFileSync(target);
const sha = createHash('sha256').update(bytes).digest('hex');
const writtenSha = createHash('sha256').update(written).digest('hex');
if (writtenSha !== sha) {
  console.error(`mismatch: wrote ${writtenSha}, expected ${sha}`);
  process.exit(1);
}

console.error(`entry.png: ${bytes.length} bytes, sha256 ${sha}`);
