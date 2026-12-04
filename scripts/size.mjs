// Reports minified + gzipped size of the ESM entry, whole and tree shaken.
// Minifies with `bun build --minify` when Bun is on the PATH (no dev
// dependency); otherwise falls back to stripping comments and indentation,
// which overestimates the size.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../src/index.js', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'envyak-size-'));

const entries = {
  'whole entry (every export)': `export * from ${JSON.stringify(entry)};`,
  'env + port + str + bool + url': `export { env, port, str, bool, url } from ${JSON.stringify(entry)};`,
};

const crude = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/^\s+/gm, '')
    .replace(/\n+/g, '\n');

let tool = 'bun build --minify';
try {
  for (const [name, code] of Object.entries(entries)) {
    const input = join(dir, 'in.mjs');
    const output = join(dir, 'out.mjs');
    writeFileSync(input, code);
    let min;
    try {
      execSync(`bun build --minify --format=esm "${input}" --outfile "${output}"`, { stdio: 'ignore' });
      min = readFileSync(output);
    } catch {
      tool = 'comment stripping (Bun not found, overestimates)';
      min = Buffer.from(crude(readFileSync(entry, 'utf8')));
    }
    const gz = gzipSync(min, { level: 9 }).length;
    const br = brotliCompressSync(min).length;
    console.log(`${name}: ${min.length} B min, ${gz} B min+gzip, ${br} B min+brotli`);
  }
  console.log(`minifier: ${tool}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
