// Copies the glyphfox icons the site uses into site/icons.json, so the page
// inlines them at build time and makes no icon request at runtime.
// glyphfox is not a dev dependency (it is large); install it anywhere and run:
//   GLYPHFOX=/path/to/node_modules/glyphfox node scripts/icons.mjs
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const NAMES = [
  'copy', 'check', 'brand-github', 'package', 'sun', 'moon', 'globe', 'chevron-down', 'shield-check', 'lock',
  'zap', 'feather', 'layers', 'circle-alert', 'circle-x', 'circle-check', 'terminal', 'code', 'book', 'gauge',
  'list-checks', 'arrow-right', 'external-link', 'eye-off', 'type', 'cloud', 'key', 'server', 'braces',
  'sparkles', 'rocket', 'clock', 'calendar', 'link', 'mail', 'hash', 'toggle-right', 'function', 'file', 'x',
  'heart', 'refresh',
];

const dir = process.env.GLYPHFOX;
const g = dir ? await import(pathToFileURL(join(dir, 'dist', 'index.js')).href) : await import('glyphfox');
const out = {};
for (const name of NAMES) {
  let svg;
  try {
    svg = g.toSvg(name);
  } catch {
    console.warn('missing icon', name);
    continue;
  }
  out[name] = svg.replace(/ width="24" height="24"/, '').replace(/ class="[^"]*"/, ` class="gf"`);
}
writeFileSync(new URL('../site/icons.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`site/icons.json: ${Object.keys(out).length} icons from glyphfox`);
