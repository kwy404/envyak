// Builds the landing page in four languages from site/template.html, the
// strings in site/i18n/*.json, the glyphfox icons in site/icons.json and the
// real library source, which is inlined so the playground never drifts from
// the published code.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as art from '../site/art.mjs';
import { env, port, url, str } from '../src/index.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const write = (path, text) => {
  mkdirSync(new URL(path.replace(/[^/]*$/, ''), root), { recursive: true });
  writeFileSync(new URL(path, root), text);
};

const SITE = 'https://kwy404.github.io/envyak/';
const LANGS = [
  { code: 'en', dir: '', html: 'en', og: 'en_US', short: 'EN' },
  { code: 'pt', dir: 'pt/', html: 'pt-BR', og: 'pt_BR', short: 'PT' },
  { code: 'es', dir: 'es/', html: 'es', og: 'es_ES', short: 'ES' },
  { code: 'ja', dir: 'ja/', html: 'ja', og: 'ja_JP', short: 'JA' },
];
const strings = Object.fromEntries(LANGS.map((l) => [l.code, JSON.parse(read(`site/i18n/${l.code}.json`))]));
const icons = JSON.parse(read('site/icons.json'));
const data = JSON.parse(read('site/data.json'));
const pkg = JSON.parse(read('package.json'));
const template = read('site/template.html');

// Every language must have every key of the English file.
for (const { code } of LANGS)
  for (const key of Object.keys(strings.en))
    if (!(key in strings[code])) throw new Error(`site/i18n/${code}.json is missing "${key}"`);

// Text rules for everything we publish: no em or en dashes, no emoji.
const FORBIDDEN = /[\u2013\u2014\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
for (const { code } of LANGS)
  for (const [key, value] of Object.entries(strings[code]))
    if (FORBIDDEN.test(value)) throw new Error(`site/i18n/${code}.json "${key}" has a dash or emoji`);

// ------------------------------------------------------------ highlighter
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const KEYWORDS = new Set(
  'import export from const let var function return if else new try catch throw await async default type typeof readonly as of in for while class extends interface'.split(' '),
);
const LITERALS = new Set(['true', 'false', 'null', 'undefined']);
const TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|(\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)(?=\s*:(?!:))|([A-Za-z_$][\w$]*)/g;

/** Highlights JavaScript, TypeScript and shell snippets into spans. */
const highlight = (code, lang = 'js') => {
  let out = '';
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    out += esc(code.slice(last, m.index));
    last = m.index + m[0].length;
    const [all, comment, string, number, call, prop, word] = m;
    if (comment && (lang !== 'js' || !comment.startsWith('#'))) out += `<span class="tk-c">${esc(all)}</span>`;
    else if (comment) out += esc(all);
    else if (string) out += `<span class="tk-s">${esc(all)}</span>`;
    else if (number) out += `<span class="tk-n">${all}</span>`;
    else if (call) out += KEYWORDS.has(call) ? `<span class="tk-k">${call}</span>` : `<span class="tk-f">${call}</span>`;
    else if (prop) out += KEYWORDS.has(prop) ? `<span class="tk-k">${prop}</span>` : `<span class="tk-p">${prop}</span>`;
    else if (KEYWORDS.has(word)) out += `<span class="tk-k">${word}</span>`;
    else if (LITERALS.has(word)) out += `<span class="tk-n">${word}</span>`;
    else out += esc(word);
  }
  return out + esc(code.slice(last));
};
/** A code window body: line number gutter plus the highlighted code. */
const gutter = (text) => `<pre class="win-gutter" aria-hidden="true">${text.split('\n').map((_, i) => i + 1).join('\n')}</pre>`;
const codeBlock = (code, lang) => {
  const text = code.trim();
  return `<div class="win-body">${gutter(text)}<pre class="code" tabindex="0"><code>${highlight(text, lang)}</code></pre></div>`;
};

// The error report shown on the page is produced by the real library at build time.
const realError = (() => {
  try {
    env(
      { DATABASE_URL: url(), PORT: port({ default: 3000 }), API_KEY: str({ secret: true, minLength: 32 }) },
      { source: { PORT: '70000', API_KEY: 'sk_live_short' } },
    );
  } catch (error) {
    return `${error.name}: ${error.message}`;
  }
  throw new Error('expected the sample schema to fail');
})();
const highlightReport = (text) =>
  text
    .split('\n')
    .map((line) => {
      const fix = /^(\s+)(fix: .*)$/.exec(line);
      if (fix) return `${fix[1]}<span class="tk-fix">${esc(fix[2])}</span>`;
      const row = /^(\s+)([A-Z_][A-Z0-9_]*)(\s+)(.*)$/.exec(line);
      if (row) return `${row[1]}<span class="tk-key">${row[2]}</span>${row[3]}${esc(row[4]).replace(/(got .*)$/, '<span class="tk-bad">$1</span>')}`;
      return line ? `<span class="tk-n">${esc(line)}</span>` : '';
    })
    .join('\n');
const reportBlock = (text) => `<div class="win-body">${gutter(text)}<pre class="code" tabindex="0"><code>${highlightReport(text)}</code></pre></div>`;
const miniText = realError.split('\n').filter((l) => !/^\s+fix:/.test(l)).join('\n').replace(/^EnvError: /, '');

const CODE = {
  how2: `import { env, port, url, str } from 'envyak';

export const config = env({
  PORT: port({ default: 3000 }),
  DATABASE_URL: url(),
  API_KEY: str({ secret: true }),
});`,
  how3: `import { config } from './config.js';

server.listen(config.PORT);
// config.PORT is a number, typed as number`,
  hero: `import { env, port, str, url } from 'envyak';

export const config = env({
  PORT: port({ default: 3000 }),
  DATABASE_URL: url(),
  API_KEY: str({ secret: true }),
});`,
  schema: `const config = env({
  PORT: port({ default: 3000 }),
  DEBUG: bool({ default: false }),
  DATABASE_URL: url({
    protocols: ['postgres', 'postgresql'],
    description: 'Postgres connection string',
  }),
  NODE_ENV: oneOf(['development', 'production', 'test']),
  API_KEY: str({ secret: true, minLength: 16 }),
  TAGS: list(str(), { optional: true }),
  RATIO: num({ min: 0, max: 1, default: 0.5 }),
  START: date({ devDefault: new Date('2024-01-01T00:00:00Z') }),
  CONFIG: json({ optional: true }),
  ADMIN_EMAIL: email({ example: 'ops@example.com' }),
}, { source: parsedDotenv });`,
  inferred: `// typeof config, inferred with no annotations
type Config = {
  readonly PORT: number;
  readonly DEBUG: boolean;
  readonly DATABASE_URL: string;
  readonly NODE_ENV: 'development' | 'production' | 'test';
  readonly API_KEY: string;
  readonly TAGS: readonly string[] | undefined;
  readonly RATIO: number;
  readonly START: Date;
  readonly CONFIG: unknown;
  readonly ADMIN_EMAIL: string;
};`,
  quick: `import { env, port, bool, url, oneOf, str } from 'envyak';

export const config = env({
  PORT: port({ default: 3000 }),
  DEBUG: bool({ default: false }),
  DATABASE_URL: url(),
  NODE_ENV: oneOf(['development', 'production', 'test']),
  API_KEY: str({ secret: true }),
});

config.PORT;     // number
config.NODE_ENV; // 'development' | 'production' | 'test'
String(config);  // {"PORT":3000,...,"API_KEY":"[secret]"}`,
  error: `EnvError: 3 environment variables are missing or invalid:

  DATABASE_URL  is missing
                fix: set DATABASE_URL, for example DATABASE_URL=https://example.com
  PORT          expected a port number from 1 to 65535, got "70000"
                fix: set PORT, for example PORT=3000
  API_KEY       expected a string of at least 32 characters, got a secret value (hidden)
                fix: set API_KEY to a string of at least 32 characters`,
  node: `// node --env-file=.env server.js
import { env, port, url, str, bool } from 'envyak';

export const config = env({
  PORT: port({ default: 3000 }),
  DATABASE_URL: url({ protocols: ['postgres', 'postgresql'] }),
  SESSION_SECRET: str({ secret: true, minLength: 32 }),
  DEBUG: bool({ devDefault: true, default: false }),
});

// CommonJS works too: const { env, port } = require('envyak');`,
  bun: `// Bun reads .env on its own
import { env, port, oneOf } from 'envyak';

const config = env({
  PORT: port({ default: 3000 }),
  LOG_LEVEL: oneOf(['debug', 'info', 'warn'], { default: 'info' }),
});

Bun.serve({ port: config.PORT, fetch: () => new Response('ok') });`,
  deno: `// deno run --allow-env --env-file server.ts
import { env, port, url } from 'npm:envyak';

const config = env({
  PORT: port({ default: 8000 }),
  UPSTREAM: url({ protocols: ['https'] }),
});

Deno.serve({ port: config.PORT }, () => fetch(config.UPSTREAM));`,
  workers: `// Workers have no process.env: pass the bindings as the source
import { env, url, str } from 'envyak';

export default {
  async fetch(request, bindings) {
    const config = env(
      { API_URL: url(), API_TOKEN: str({ secret: true }) },
      { source: bindings },
    );
    return fetch(config.API_URL, {
      headers: { authorization: 'Bearer ' + config.API_TOKEN },
    });
  },
};`,
  vite: `// Client code: Vite exposes VITE_ variables on import.meta.env
import { env, url, bool } from 'envyak';

export const config = env(
  {
    VITE_API_URL: url(),
    VITE_SHOW_BETA: bool({ default: false }),
  },
  { source: import.meta.env },
);`,
};


// ------------------------------------------------------------ charts and tables
const n = (x, code) => Math.round(x).toLocaleString({ pt: 'pt-BR', es: 'es-ES', ja: 'ja-JP' }[code] || 'en-US');
const benchPeaks = (t, code) => {
  // Elevation profile: taller peak, more parses per second.
  const max = Math.max(...data.bench.map((b) => b.rate));
  const cls = (b) => (b.me ? ' me' : '') + (b.base ? ' base' : '');
  const peaks = data.bench
    .map(
      (b, i) => `<div class="yk-peak${cls(b)}" role="listitem" style="--h:${(b.rate / max).toFixed(3)};--n:${i}" aria-label="${esc(b.name)}: ${n(b.rate, code)} ${esc(t.benchUnit)}">
  <span class="yk-peak-flag" aria-hidden="true">${n(b.rate, code)}/s</span><span class="yk-peak-shape" aria-hidden="true"></span>
</div>`,
    )
    .join('\n');
  const names = data.bench.map((b) => `<span><b>${esc(b.name)}</b>${esc(b.version)}</span>`).join('');
  return `<div class="yk-peaks" role="list">${peaks}</div><div class="yk-peak-names" aria-hidden="true">${names}</div>`;
};
const kb = (bytes) => (bytes / 1000).toFixed(1);
const sizeBars = () => {
  // Pack weight: one rope per library.
  const max = Math.max(...data.size.map((b) => b.bytes));
  // A square root scale keeps the small libraries visible next to 90 kB.
  return `<div class="yk-packs" role="list">${data.size
    .map(
      (b) => `<div class="bar${b.me ? ' me' : ''}" role="listitem">
  <div class="bar-label">${esc(b.name)}</div>
  <div class="bar-track" aria-label="${esc(b.name)}: ${kb(b.bytes)} kB"><div class="bar-fill" style="--w:${Math.max(0.04, Math.sqrt(b.bytes / max)).toFixed(3)}"></div><span class="bar-value">${kb(b.bytes)} kB</span></div>
</div>`,
    )
    .join('\n')}</div>`;
};
const compareTable = (t) => {
  const y = `<span class="mark yes"><i>${icons.check}</i>${t.cmpYes}</span>`;
  const no = `<span class="mark no"><i>${icons.x}</i>${t.cmpNo}</span>`;
  const rows = [
    [t.cmpDeps, t.cmpNone, t.cmpNone, t.cmpValidator, t.cmpZod],
    [t.cmpAll, y, y, y, y],
    [t.cmpSecret, y, no, no, no],
    [t.cmpInfer, y, y, y, y],
    [t.cmpThrow, t.cmpThrowsAll, t.cmpExits, t.cmpLogsThrows, t.cmpThrowsList],
    [t.cmpExtra, t.cmpExtraEnvyak, t.cmpExtraEnvalid, t.cmpExtraT3, t.cmpExtraZnv],
  ];
  return `<div class="table-wrap"><table class="table-yak wide">
<thead><tr><th scope="col"><span class="sr-only">${esc(t.compareTitle)}</span></th><th scope="col" class="me">envyak</th><th scope="col">envalid 9</th><th scope="col">t3 env-core</th><th scope="col">znv</th></tr></thead>
<tbody>${rows.map(([h, ...cells]) => `<tr><th scope="row">${h}</th>${cells.map((c, i) => `<td${i === 0 ? ' class="me"' : ''}>${c}</td>`).join('')}</tr>`).join('\n')}</tbody>
</table></div>`;
};
const faqItems = (t) =>
  [1, 2, 3, 4, 5, 6]
    .map(
      (i) => `<div class="faq-item">
  <h3><button type="button" class="faq-q" id="faq-q-${i}" aria-controls="faq-a-${i}" :aria-expanded="open === ${i} ? 'true' : 'false'" aria-expanded="false" @click="toggle(${i})"><span>${t[`faq${i}Q`]}</span><span class="plus" aria-hidden="true">${icons['chevron-down']}</span></button></h3>
  <div class="faq-a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}" v-show="open === ${i}" style="display:none">${t[`faq${i}A`]}</div>
</div>`,
    )
    .join('\n');

// ------------------------------------------------------------ the inlined script
const lib = read('src/index.js').replace(/^export (const|function|class) /gm, '$1 ');
if (/^\s*export\b/m.test(lib)) throw new Error('unexpected export left in src/index.js');
const script = `// envyak ${pkg.version} (src/index.js, inlined at build time)\n${lib}\n${read('site/site.js')}`.replace(/<\/script/gi, '<\\/script');

const jsonForScript = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

// ------------------------------------------------------------ pages
const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? vars[k] : all));
const sizeKb = kb(data.sizeWhole);

// Theme tokens: [name, light, dark]. Each becomes a color-mix driven by
// Monsoon's --mode, so data-theme and prefers-color-scheme both switch it.
const THEME = [
  // ground, ink and signal colors (see site/DESIGN.md)
  ['background', '#f4efe4', '#0a1220'],
  ['foreground', '#1d2629', '#eef2f6'],
  ['muted-foreground', '#57605f', '#a5b2c4'],
  ['paper', '#fbf8f1', '#111c30'],
  ['paper-2', '#f4efe4', '#0a1220'],
  ['band', '#ebe3d2', '#0d1729'],
  ['glass', 'rgb(251 248 241 / .7)', 'rgb(255 255 255 / .05)'],
  ['chip', 'rgb(29 38 41 / .07)', 'rgb(255 255 255 / .08)'],
  ['line', 'rgb(29 38 41 / .12)', 'rgb(238 242 246 / .1)'],
  ['line-strong', 'rgb(29 38 41 / .3)', 'rgb(238 242 246 / .24)'],
  ['popover', '#fbf8f1', '#14203a'],
  ['shadow', 'rgb(60 40 15 / .35)', 'rgb(0 0 0 / .7)'],
  ['case-shadow', 'rgb(29 38 41 / .14)', 'rgb(0 0 0 / .45)'],
  ['ochre', '#c8742b', '#ffab4c'],
  ['rust', '#b23a24', '#ff7a4d'],
  ['glacier', '#2f7fa3', '#8fd3ee'],
  ['pine', '#2f5d4a', '#7fc8a0'],
  ['ring', '#b23a24', '#ffab4c'],
  ['ink', '#1d2629', '#eef2f6'],
  ['ink-fg', '#f4efe4', '#0a1220'],
  // sky and ridges, far to near
  ['sky-1', '#9fcbe4', '#060c1a'],
  ['sky-2', '#f3e3c6', '#1a2747'],
  ['r1', '#b9d3e3', '#23345a'],
  ['r2', '#8fb2c6', '#1b2a4a'],
  ['r3', '#5f8a83', '#142039'],
  ['r4', '#3d5f4f', '#0d172b'],
  ['snowcap', '#ffffff', '#c9d6ec'],
  ['pines', '#2a4a3d', '#09111f'],
  ['trail', '#f1d7a8', '#ffab4c'],
  ['hero-fg', '#1d2629', '#eef2f6'],
  ['hero-muted', '#2f3b3c', '#b9c4d6'],
  ['post-line', 'rgb(244 239 228 / .55)', 'rgb(238 242 246 / .3)'],
  // textures
  ['topo-ink', 'rgb(120 90 40 / .09)', 'rgb(143 211 238 / .07)'],
  ['topo-line', 'rgb(120 90 40 / .22)', 'rgb(143 211 238 / .16)'],
  ['rope-1', '#8fb2c6', '#2c4170'],
  ['rope-2', '#5f8a83', '#4a6aa0'],
  ['foot-bg', '#1d2629', '#060c18'],
  ['foot-fg', '#f4efe4', '#eef2f6'],
  ['foot-muted', '#b8b2a4', '#8d9ab0'],
  ['foot-topo', 'rgb(244 239 228 / .08)', 'rgb(143 211 238 / .07)'],
  // map cases (code)
  ['win', '#fbf8f1', '#0d1729'],
  ['win-bar', '#efe7d6', '#111d33'],
  ['win-fg', '#26302f', '#dfe6ef'],
  ['win-muted', '#7c7f76', '#7d8ba3'],
  ['tk-k', '#9c2f52', '#ff9fb4'],
  ['tk-s', '#2f6b4f', '#9be0b6'],
  ['tk-n', '#a4561a', '#ffc27a'],
  ['tk-p', '#1f6a8c', '#8fd3ee'],
  ['tk-f', '#6a3f8f', '#cdb2ff'],
  ['ok-fg', '#2f6b4f', '#7fc8a0'],
  ['err-fg', '#b23a24', '#ff8a6a'],
  ['hl-1', '#b23a24', '#ffab4c'],
  ['hl-2', '#a4561a', '#ff7a4d'],
  ['hl-3', '#6a3f8f', '#cdb2ff'],
  // the yak
  ['art-hide-1', '#bf8152', '#8f5c3c'],
  ['art-hide-2', '#935a36', '#6a4029'],
  ['art-hide-3', '#6c3e24', '#472819'],
  ['art-hide-far', '#5a331e', '#341d12'],
  ['art-hide-hi', '#efc59c', '#b88a66'],
  ['art-hoof', '#3a2a22', '#1d140f'],
  ['art-horn-1', '#e6d2a8', '#c9b48b'],
  ['art-horn-2', '#fff8e8', '#efe2c4'],
  ['art-crate-1', '#f0b25e', '#e0973c'],
  ['art-crate-2', '#c8742b', '#a85a20'],
  ['art-crate-top', 'rgb(255 243 210 / .6)', 'rgb(255 240 201 / .25)'],
  ['art-crate-line', '#9c5a1e', '#7a4514'],
  ['art-crate-edge', '#6e3d12', '#5a320c'],
  ['art-tag', '#fffaf0', '#efe2c4'],
  ['art-rope', '#7b5a3a', '#c9a77a'],
  ['art-blanket-1', '#b23a24', '#c4472c'],
  ['art-blanket-2', '#2f7fa3', '#2a6c8c'],
  ['art-stripe', '#fff4d6', '#f5e6c8'],
  ['art-muzzle', '#dcab84', '#a37552'],
  ['art-nostril', '#5a3420', '#2e1a10'],
];
const themeVars = THEME.map(([name, light, dark]) => `  --${name}: color-mix(in oklab, ${dark} calc(var(--mode) * 100%), ${light});`).join('\n');
const topoUrl = 'data:image/svg+xml,' + encodeURIComponent(art.topoTexture()).replace(/'/g, '%27');
const link = (href, label) => `<a href="${href}">${label}</a>`;

for (const lang of LANGS) {
  const t = Object.fromEntries(
    Object.entries(strings[lang.code]).map(([k, v]) => [
      k,
      fill(v, {
        size: sizeKb,
        machine: data.machine,
        monsoon: link('https://github.com/kwy404/monsoon', 'Monsoon'),
        voodoo: link('https://github.com/kwy404/Voodoo.js', 'Voodoo.js'),
        glyphfox: link('https://github.com/kwy404/glyphfox', 'glyphfox'),
        author: link('https://github.com/kwy404', 'Alexandre Kohler'),
      }),
    ]),
  );
  const base = lang.dir ? '../' : '';
  const canonical = SITE + lang.dir;
  const alternates = [
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${l.html}" href="${SITE + l.dir}">`),
    `<link rel="alternate" hreflang="x-default" href="${SITE}">`,
  ].join('\n');
  const langs = LANGS.map((l) => ({ code: l.code, name: strings[l.code].langName, href: base + l.dir || './', current: l.code === lang.code }));
  const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: lang.html,
    mainEntity: [1, 2, 3, 4, 5, 6].map((i) => ({
      '@type': 'Question',
      name: plain(t[`faq${i}Q`]),
      acceptedAnswer: { '@type': 'Answer', text: plain(t[`faq${i}A`]) },
    })),
  };
  const jsonld = jsonForScript([{
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: 'envyak',
    description: t.metaDescription,
    codeRepository: 'https://github.com/kwy404/envyak',
    programmingLanguage: ['JavaScript', 'TypeScript'],
    runtimePlatform: ['Node.js', 'Bun', 'Deno'],
    license: 'https://opensource.org/licenses/MIT',
    version: pkg.version,
    url: canonical,
    inLanguage: lang.html,
    author: { '@type': 'Person', name: 'Alexandre Kohler', url: 'https://github.com/kwy404' },
    image: `${SITE}og.png`,
  }, faqLd]);
  const runtimeStrings = {};
  for (const k of ['presetValid', 'presetMissing', 'presetInvalid', 'presetProd', 'tabResult', 'tabError', 'tabType', 'statusOk', 'statusErr', 'statusErrOne', 'errorNone', 'fromDefault', 'fromDevDefault', 'fromOptional', 'cpOk', 'cpMissing', 'cpInvalid', 'cpNoteOk', 'cpNoteDefault', 'cpPick'])
    runtimeStrings[k] = t[k];
  runtimeStrings.trail = art.TRAIL_POINTS;

  let html = template
    .replace(/\{\{t:(\w+)\}\}/g, (_, k) => {
      if (!(k in t)) throw new Error(`template uses unknown string ${k}`);
      return t[k];
    })
    .replace(/\{\{icon:([\w-]+)\}\}/g, (_, k) => {
      if (!icons[k]) throw new Error(`unknown icon ${k}`);
      return icons[k];
    })
    .replace(/\{\{code:(\w+)\}\}/g, (_, k) => {
      if (!CODE[k]) throw new Error(`unknown code ${k}`);
      return codeBlock(CODE[k], 'js');
    })
    .replace(/\{\{patch:(\w+)\}\}/g, (_, k) => {
      if (!['circle', 'shield', 'hex'].includes(k)) throw new Error(`unknown patch ${k}`);
      return art.patch(k);
    });
  const vars = {
    htmlLang: lang.html,
    canonical,
    alternates,
    siteUrl: SITE,
    ogLocale: lang.og,
    base,
    langPath: lang.dir || './',
    langShort: lang.short,
    isRoot: lang.code === 'en' ? 'true' : 'false',
    jsonld,
    themeVars,
    heroLayers: art.heroLayers(),
    yakFigure: art.yakFigure(t.yakAlt),
    trailMap: art.trailMap(),
    summitScene: art.summitScene(),
    topoUrl,
    sizeKb,
    testCount: String(data.tests),
    version: pkg.version,
    miniReport: reportBlock(miniText),
    miniReportFull: reportBlock(realError),
    benchPeaks: benchPeaks(t, lang.code),
    sizeBars: sizeBars(),
    compareTable: compareTable(t),
    faqItems: faqItems(t),
    STRINGS: jsonForScript(runtimeStrings),
    LANGS: jsonForScript(langs),
    SCRIPT: script,
  };
  html = html.replace(/\{\{(\w+)\}\}/g, (all, k) => {
    if (!(k in vars)) throw new Error(`template uses unknown variable ${k}`);
    return vars[k];
  });
  if (/\{\{/.test(html.replace(/<script type="module">[\s\S]*?<\/script>/, ''))) throw new Error('unfilled placeholder');
  write(`docs/${lang.dir}index.html`, html);
}

// 404, robots, sitemap, .nojekyll
const t = strings.en;
write(
  'docs/404.html',
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.notFoundTitle} | envyak</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/envyak/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800;900&family=Figtree:wght@400..700&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/monsooncss@0.2.0/dist/monsoon.min.css" crossorigin="anonymous">
<style>
:root { --seed: #c8742b; --paper: color-mix(in oklab, #0a1220 calc(var(--mode) * 100%), #f4efe4); --ink: color-mix(in oklab, #eef2f6 calc(var(--mode) * 100%), #1d2629); }
body { min-height: 100vh; display: grid; place-items: center; font-family: 'Figtree', ui-sans-serif, system-ui, sans-serif; background: linear-gradient(180deg, color-mix(in oklab, #060c1a calc(var(--mode) * 100%), #9fcbe4), var(--paper) 75%); color: var(--ink); }
main { text-align: center; padding: 2rem; max-width: 30rem; }
.code { font: 900 7rem/1 'Big Shoulders Display', 'Arial Narrow', sans-serif; letter-spacing: .02em; color: #b23a24; }
h1 { font-family: 'Big Shoulders Display', 'Arial Narrow', sans-serif; text-transform: uppercase; letter-spacing: .03em; }
svg { width: min(18rem, 80vw); height: auto; display: block; margin: 0 auto; }
a { display: inline-block; margin-top: 1.5rem; padding: .8rem 1.3rem; border: 2px solid #1f1206; border-radius: 4px; background: #c8742b; color: #1f1206; text-decoration: none; font: 800 1.1rem 'Big Shoulders Display', 'Arial Narrow', sans-serif; text-transform: uppercase; letter-spacing: .08em; }
a:focus-visible { outline: 2px solid #b23a24; outline-offset: 3px; }
:root { color-scheme: only light !important; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: only dark !important; } }
:root[data-theme="light"] { color-scheme: only light !important; }
</style>
</head>
<body class="bg-background text-foreground">
<main>
${art.lostYak()}
<p class="code">404</p>
<h1 class="text-2xl font-bold mt-2">${t.notFoundTitle}</h1>
<p class="text-muted-foreground mt-2">${t.notFoundBody}</p>
<a href="/envyak/">${t.notFoundHome}</a>
</main>
</body>
</html>
`,
);
write('docs/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
write(
  'docs/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map(
  (l) => `  <url>
    <loc>${SITE + l.dir}</loc>
    <lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>
${LANGS.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.html}" href="${SITE + a.dir}"/>`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}"/>
  </url>`,
).join('\n')}
</urlset>
`,
);
write('docs/.nojekyll', '');
console.log(`site: ${LANGS.map((l) => `docs/${l.dir}index.html`).join(', ')}, 404.html, robots.txt, sitemap.xml`);
