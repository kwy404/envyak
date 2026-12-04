// Builds the CommonJS entry from the ESM source: no bundler, the source is one
// file whose exports are all top level `export const`, `export function` or
// `export class` declarations.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const src = readFileSync(new URL('src/index.js', root), 'utf8');

const names = [];
const body = src.replace(/^export (const|function|class) (\w+)/gm, (_, kind, name) => {
  names.push(name);
  return `${kind} ${name}`;
});
if (/^\s*export\b/m.test(body)) throw new Error('build: unsupported export form left in src/index.js');

const cjs = `'use strict';\n${body}\nmodule.exports = { ${names.sort().join(', ')} };\n`;

mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/index.cjs', root), cjs);
writeFileSync(new URL('dist/index.d.cts', root), readFileSync(new URL('index.d.ts', root), 'utf8'));
console.log(`dist/index.cjs: ${names.length} exports (${names.sort().join(', ')})`);
