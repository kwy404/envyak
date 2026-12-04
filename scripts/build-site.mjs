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
const benchBars = (t, code) => {
  const max = Math.max(...data.bench.map((b) => b.rate));
  return `<div class="bars" role="list">${data.bench
    .map(
      (b) => `<div class="bar${b.me ? ' me' : ''}${b.base ? ' base' : ''}" role="listitem">
  <div class="bar-label">${esc(b.name)}<small>${esc(b.version)}</small></div>
  <div class="bar-track" aria-label="${esc(b.name)}: ${n(b.rate, code)} ${esc(t.benchUnit)}"><div class="bar-fill" style="--w:${(b.rate / max).toFixed(3)}"></div><span class="bar-value">${n(b.rate, code)}/s</span></div>
</div>`,
    )
    .join('\n')}</div>`;
};
const kb = (bytes) => (bytes / 1000).toFixed(1);
const sizeBars = () => {
  const max = Math.max(...data.size.map((b) => b.bytes));
  // A square root scale keeps the small libraries visible next to 90 kB.
  return `<div class="bars" role="list">${data.size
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
const ART = { report: art.spotReport, vault: art.spotVault, types: art.spotTypes, runtimes: art.spotRuntimes, cta: art.ctaScene };

// Theme tokens: [name, light, dark]. Each becomes a color-mix driven by
// Monsoon's --mode, so data-theme and prefers-color-scheme both switch it.
const THEME = [
  ['background', '#fbf7ef', '#0a0f1e'],
  ['foreground', '#17203a', '#eef1fa'],
  ['muted-foreground', '#596178', '#a3abc2'],
  ['surface', '#ffffff', '#111833'],
  ['card', 'rgb(255 255 255 / .78)', 'rgb(22 30 58 / .62)'],
  ['card-solid', '#ffffff', '#111833'],
  ['card-hi', 'rgb(255 255 255 / .9)', 'rgb(255 255 255 / .06)'],
  ['glass', 'rgb(255 255 255 / .62)', 'rgb(255 255 255 / .05)'],
  ['chip', 'rgb(23 32 58 / .06)', 'rgb(255 255 255 / .07)'],
  ['line', 'rgb(23 32 58 / .1)', 'rgb(255 255 255 / .09)'],
  ['line-strong', 'rgb(23 32 58 / .2)', 'rgb(255 255 255 / .18)'],
  ['popover', 'rgb(255 255 255 / .94)', 'rgb(18 26 51 / .94)'],
  ['shadow', 'rgb(90 60 20 / .38)', 'rgb(0 0 0 / .75)'],
  ['band', '#f4ecdd', '#0e1429'],
  ['dot', 'rgb(23 32 58 / .12)', 'rgb(255 255 255 / .08)'],
  ['eyebrow', '#8f4d0c', '#f4c56a'],
  ['amber', '#f4a52c', '#f4b740'],
  ['ember', '#d4521c', '#ff8a52'],
  ['ring', '#c2410c', '#f4b740'],
  ['primary', '#c2410c', '#f4b740'],
  ['ink', '#17203a', '#f5e6c8'],
  ['ink-fg', '#fbf7ef', '#17203a'],
  ['win', '#fffdf8', '#0c1327'],
  ['win-bar', '#f6efe2', '#111a33'],
  ['win-line', 'rgb(23 32 58 / .1)', 'rgb(255 255 255 / .08)'],
  ['win-fg', '#26304a', '#dce1f2'],
  ['win-muted', '#7d8294', '#7a84a3'],
  ['tk-k', '#b4317a', '#ff8ac2'],
  ['tk-s', '#1d7a4f', '#8be0b0'],
  ['tk-n', '#a8500a', '#ffc76b'],
  ['tk-p', '#2756c5', '#94b8ff'],
  ['tk-f', '#7a3ae6', '#c9adff'],
  ['ok-fg', '#12744b', '#5fe3a6'],
  ['err-fg', '#b42330', '#ff8f94'],
  ['hl-1', '#d9480f', '#ffd27a'],
  ['hl-2', '#b8550b', '#ff9a5a'],
  ['hl-3', '#7c3aed', '#c4a6ff'],
  ['au-1', '#ffc978', '#c77a12'],
  ['au-2', '#b8d0ff', '#5b3fd6'],
  ['au-3', '#ffcfdc', '#0b8f8a'],
  ['au-4', '#bff0e0', '#c2410c'],
  ['beam', 'rgb(255 196 110 / .55)', 'rgb(244 183 64 / .3)'],
  ['bar-1', '#b4c3ea', '#34457e'],
  ['bar-2', '#7f95d4', '#5a70c4'],
  ['cta-bg', '#fde7bf', '#121a36'],
  ['cta-fg', '#2a1703', '#f5e6c8'],
  ['art-halo', 'rgb(255 210 130 / .85)', 'rgb(244 183 64 / .3)'],
  ['art-mtn-far-1', '#c3d2f2', '#2c3766'],
  ['art-mtn-far-2', '#eaf0fc', '#141b38'],
  ['art-mtn-near-1', '#a9c79a', '#25335a'],
  ['art-mtn-near-2', '#e3edd2', '#0f1630'],
  ['art-snow', '#ffffff', '#e3e9ff'],
  ['art-hide-1', '#bf8152', '#94603d'],
  ['art-hide-2', '#935a36', '#6e432a'],
  ['art-hide-3', '#6c3e24', '#4a2a1a'],
  ['art-hide-far', '#5a331e', '#371f13'],
  ['art-hide-hi', '#efc59c', '#c49470'],
  ['art-hoof', '#3a2a22', '#1d140f'],
  ['art-horn-1', '#e6d2a8', '#cdb88f'],
  ['art-horn-2', '#fff8e8', '#f5e6c8'],
  ['art-crate-1', '#ffd27a', '#f4b740'],
  ['art-crate-2', '#e9982c', '#c8841d'],
  ['art-crate-top', 'rgb(255 243 210 / .6)', 'rgb(255 240 201 / .28)'],
  ['art-crate-line', '#b8741e', '#8f5a12'],
  ['art-crate-edge', '#86500f', '#6b420c'],
  ['art-tag', '#fffaf0', '#f5e6c8'],
  ['art-rope', '#7b5a3a', '#c9a77a'],
  ['art-blanket-1', '#2563eb', '#4f46e5'],
  ['art-blanket-2', '#14b8a6', '#0ea5a0'],
  ['art-stripe', '#fff4d6', '#f5e6c8'],
  ['art-muzzle', '#dcab84', '#a37552'],
  ['art-nostril', '#5a3420', '#2e1a10'],
  ['art-shadow', 'rgb(90 60 20 / .35)', 'rgb(0 0 0 / .55)'],
  ['art-sun', '#ffb347', '#f4b740'],
  ['art-spark', '#f08c00', '#ffe2a0'],
  ['art-vault-1', '#2b3a67', '#1d274e'],
  ['art-vault-2', '#3e5089', '#2c3b6b'],
];
const themeVars = THEME.map(([name, light, dark]) => `  --${name}: color-mix(in oklab, ${dark} calc(var(--mode) * 100%), ${light});`).join('\n');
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
  for (const k of ['presetValid', 'presetMissing', 'presetInvalid', 'presetProd', 'tabResult', 'tabError', 'tabType', 'statusOk', 'statusErr', 'statusErrOne', 'errorNone', 'fromDefault', 'fromDevDefault', 'fromOptional'])
    runtimeStrings[k] = t[k];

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
    .replace(/\{\{art:(\w+)\}\}/g, (_, k) => {
      if (!ART[k]) throw new Error(`unknown art ${k}`);
      return ART[k]();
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
    heroArt: art.heroYak(),
    sizeKb,
    testCount: String(data.tests),
    version: pkg.version,
    miniReport: reportBlock(miniText),
    miniReportFull: reportBlock(realError),
    benchBars: benchBars(t, lang.code),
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
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/monsooncss@0.2.0/dist/monsoon.min.css" crossorigin="anonymous">
<style>
:root { --seed: #c98a2e; }
body { min-height: 100vh; display: grid; place-items: center; font-family: ui-sans-serif, system-ui, sans-serif; background: radial-gradient(circle at 30% 20%, color-mix(in oklab, #f4b740 25%, transparent), transparent 55%), var(--background); }
main { text-align: center; padding: 2rem; max-width: 30rem; }
.code { font: 800 6rem/1 ui-sans-serif, system-ui, sans-serif; letter-spacing: -0.05em; }
svg { width: min(18rem, 80vw); height: auto; display: block; margin: 0 auto; }
a { display: inline-block; margin-top: 1.5rem; padding: .75rem 1.2rem; border-radius: 12px; background: #172036; color: #f5e6c8; text-decoration: none; font-weight: 600; }
a:focus-visible { outline: 2px solid #f4b740; outline-offset: 3px; }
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
