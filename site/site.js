// Interactive islands of the landing page, built with Voodoo.js.
// This file is inlined by scripts/build-site.mjs right after the envyak source,
// so `env`, `port`, `str` and friends below are the real library.
/* global V, env, port, bool, url, oneOf, str, list, num, date, json, email, EnvError */

const T = JSON.parse(document.getElementById('i18n').textContent);
const fmt = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* private mode or storage disabled: the choice lasts for this page only */
    }
  },
};

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------------------------------------------------------------- .env parsing
/** A small .env reader for the playground: KEY=value, quotes, export, comments. */
const parseDotenv = (text) => {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][\w.]*)\s*=\s*(.*)?$/.exec(line);
    if (!m) continue;
    let value = (m[2] || '').trim();
    const q = value[0];
    if ((q === '"' || q === "'" || q === '`') && value.lastIndexOf(q) > 0) {
      value = value.slice(1, value.lastIndexOf(q));
      if (q === '"') value = value.replace(/\\n/g, '\n').replace(/\\"/g, '"');
    } else value = value.replace(/\s+#.*$/, '');
    out[m[1]] = value;
  }
  return out;
};

const highlightEnv = (text) =>
  text
    .split('\n')
    .map((line) => {
      if (/^\s*#/.test(line)) return `<span class="tk-c">${escapeHtml(line)}</span>`;
      const m = /^(\s*(?:export\s+)?)([A-Za-z_][\w.]*)(\s*=)(.*)$/.exec(line);
      if (!m) return escapeHtml(line);
      return `${escapeHtml(m[1])}<span class="tk-p">${m[2]}</span><span class="tk-o">${escapeHtml(m[3])}</span><span class="tk-s">${escapeHtml(m[4])}</span>`;
    })
    .join('\n');

// --------------------------------------------------------------- the schema
const SCHEMA = {
  PORT: port({ default: 3000 }),
  DEBUG: bool({ default: false }),
  DATABASE_URL: url({ protocols: ['postgres', 'postgresql'], description: 'Postgres connection string' }),
  NODE_ENV: oneOf(['development', 'production', 'test']),
  API_KEY: str({ secret: true, minLength: 16 }),
  TAGS: list(str(), { optional: true }),
  RATIO: num({ min: 0, max: 1, default: 0.5 }),
  START: date({ devDefault: new Date('2024-01-01T00:00:00Z') }),
  CONFIG: json({ optional: true }),
  ADMIN_EMAIL: email({ example: 'ops@example.com' }),
};

const TYPES = {
  PORT: 'number',
  DEBUG: 'boolean',
  DATABASE_URL: 'string',
  NODE_ENV: '"development" | "production" | "test"',
  API_KEY: 'string',
  TAGS: 'readonly string[] | undefined',
  RATIO: 'number',
  START: 'Date',
  CONFIG: 'unknown',
  ADMIN_EMAIL: 'string',
};

const PRESETS = {
  valid: `# Sample .env for the schema below
PORT=8080
DEBUG=yes
DATABASE_URL=postgres://app:pw@localhost:5432/shop
NODE_ENV=development
API_KEY=sk_live_4f9c2a7b81d3e6f0
TAGS=web, api, worker
RATIO=0.25
START=2024-05-01T09:30:00Z
CONFIG={"retries":3,"regions":["eu","us"]}
ADMIN_EMAIL=ops@example.com`,
  missing: `# Half configured: defaults fill some gaps
NODE_ENV=development
PORT=
DEBUG=on
ADMIN_EMAIL=ops@example.com`,
  invalid: `# Every value here is wrong
PORT=70000
DEBUG=maybe
DATABASE_URL=mysql://root@db/shop
NODE_ENV=staging
API_KEY=sk_short
RATIO=1.5
START=2024-02-30
CONFIG={retries: 3}
ADMIN_EMAIL=ops@localhost`,
  prod: `# Production: devDefault no longer applies
NODE_ENV=production
PORT=443
DATABASE_URL=postgresql://app@db.internal/shop
API_KEY=sk_live_4f9c2a7b81d3e6f0
ADMIN_EMAIL=ops@example.com`,
};

const show = (value) => {
  if (value === undefined) return 'undefined';
  if (value instanceof Date) return `Date(${value.toISOString()})`;
  return JSON.stringify(value);
};

const highlightReport = (message) =>
  escapeHtml(message)
    .split('\n')
    .map((line, i) => {
      if (i === 0) return `<span class="tk-k">${line}</span>`;
      const fix = /^(\s+)(fix:)(.*)$/.exec(line);
      if (fix) return `${fix[1]}<span class="tk-c">${fix[2]}${fix[3]}</span>`;
      const row = /^(\s+)([A-Z_][A-Z0-9_]*)(\s+)(.*)$/.exec(line);
      if (!row) return line;
      const rest = row[4]
        .replace(/(got )(&quot;.*&quot;)$/, '$1<span class="tk-s">$2</span>')
        .replace(/(got a secret value \(hidden\))$/, '<span class="tk-n">$1</span>');
      return `${row[1]}<span class="tk-p">${row[2]}</span>${row[3]}${rest}`;
    })
    .join('\n');

const playground = () => ({
  src: PRESETS.valid,
  preset: 'valid',
  tab: 0,
  left: 0,
  picked: -1,
  presets: [
    { id: 'valid', label: T.presetValid },
    { id: 'missing', label: T.presetMissing },
    { id: 'invalid', label: T.presetInvalid },
    { id: 'prod', label: T.presetProd },
  ],
  tabs: [T.tabResult, T.tabError, T.tabType],
  get outcome() {
    const source = parseDotenv(this.src);
    try {
      return { ok: true, value: env(SCHEMA, { source }), source };
    } catch (error) {
      if (!(error instanceof EnvError)) throw error;
      return { ok: false, error, source };
    }
  },
  get ok() {
    return this.outcome.ok;
  },
  get status() {
    const o = this.outcome;
    return o.ok ? fmt(T.statusOk, { n: Object.keys(o.value).length }) : fmt(o.error.issues.length === 1 ? T.statusErrOne : T.statusErr, { n: o.error.issues.length });
  },
  get problems() {
    const o = this.outcome;
    return o.ok ? 0 : o.error.issues.length;
  },
  get rows() {
    const o = this.outcome;
    if (!o.ok) return [];
    const masked = o.value.toJSON();
    const production = o.source.NODE_ENV === 'production';
    return Object.keys(SCHEMA).map((key) => {
      const given = o.source[key] != null && o.source[key] !== '';
      const opts = SCHEMA[key].options;
      let from = '';
      if (!given)
        from = opts.devDefault !== undefined && !production ? T.fromDevDefault : opts.default !== undefined ? T.fromDefault : T.fromOptional;
      const secret = !!opts.secret && o.value[key] !== undefined;
      return { key, value: secret ? masked[key] : show(masked[key]), type: TYPES[key], from, secret };
    });
  },
  get report() {
    const o = this.outcome;
    return o.ok ? escapeHtml(T.errorNone) : highlightReport(o.error.message);
  },
  get highlighted() {
    // A trailing newline keeps the overlay as tall as the textarea.
    return highlightEnv(this.src) + '\n';
  },
  get lineNumbers() {
    return Array.from({ length: this.src.split('\n').length }, (_, i) => i + 1).join('\n');
  },
  // The trail map: one checkpoint per variable, colored by its issue.
  get checkpoints() {
    const o = this.outcome;
    const issues = o.ok ? {} : Object.fromEntries(o.error.issues.map((i) => [i.key, i]));
    return Object.keys(SCHEMA).map((key, i) => {
      const issue = issues[key];
      const state = issue ? issue.reason : 'ok';
      const [x, y] = T.trail[i % T.trail.length];
      const label = state === 'ok' ? T.cpOk : state === 'missing' ? T.cpMissing : T.cpInvalid;
      const given = o.source[key] != null && o.source[key] !== '';
      const note = issue ? key + ' ' + issue.message + (issue.hint ? '. ' + issue.hint[0].toUpperCase() + issue.hint.slice(1) : '') : given ? fmt(T.cpNoteOk, { type: TYPES[key] }) : T.cpNoteDefault;
      const color = state === 'ok' ? 'pine' : state === 'missing' ? 'ochre' : 'rust';
      return { key, state, label, note, color, x, y };
    });
  },
  get checkpoint() {
    const all = this.checkpoints;
    // With nothing picked, show the first problem on the route, or the last flag.
    const i = this.picked >= 0 ? this.picked : Math.max(0, all.findIndex((c) => c.state !== 'ok'));
    return all[i] || { key: '', label: '', note: T.cpPick, color: 'pine' };
  },
  load(id) {
    this.preset = id;
    this.src = PRESETS[id];
  },
  presetKey(event, index) {
    const next = rovingIndex(event, index, this.presets.length);
    if (next === null) return;
    event.preventDefault();
    this.load(this.presets[next].id);
    focusSibling(event.currentTarget, next);
  },
  select(i) {
    this.tab = i;
  },
  leftKey(event, index) {
    const next = rovingIndex(event, index, 2);
    if (next === null) return;
    event.preventDefault();
    this.left = next;
    focusSibling(event.currentTarget, next);
  },
  tabKey(event, index) {
    const next = rovingIndex(event, index, this.tabs.length);
    if (next === null) return;
    event.preventDefault();
    this.tab = next;
    focusSibling(event.currentTarget, next);
  },
  edited() {
    this.preset = '';
  },
});

/** Arrow keys, Home and End for tablists and radio groups. */
const rovingIndex = (event, index, length) => {
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (index + 1) % length;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (index - 1 + length) % length;
    case 'Home':
      return 0;
    case 'End':
      return length - 1;
    default:
      return null;
  }
};
/** Runs after Voodoo has flushed the DOM update caused by a state change. */
const later = (fn) => setTimeout(fn, 16);
const focusSibling = (el, index) => {
  const parent = el.parentElement;
  later(() => parent.querySelectorAll('[role="tab"], [role="radio"]')[index]?.focus());
};

// ------------------------------------------------------------------ tabs
const tabs = (count) => ({
  tab: 0,
  select(i) {
    this.tab = i;
  },
  key(event, index) {
    const next = rovingIndex(event, index, count);
    if (next === null) return;
    event.preventDefault();
    this.tab = next;
    focusSibling(event.currentTarget, next);
  },
});

// ------------------------------------------------------------------ copy
const copier = (text) => ({
  done: false,
  async copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    this.done = true;
    setTimeout(() => (this.done = false), 1600);
  },
});

// ------------------------------------------------------------------ theme switch
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const theme = () => ({
  dark: document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : systemDark.matches,
  toggle() {
    this.dark = !this.dark;
    const value = this.dark ? 'dark' : 'light';
    const root = document.documentElement;
    root.dataset.theme = value;
    // An explicit scheme keeps forced dark modes (Opera GX) away from the page.
    const scheme = 'only ' + value;
    root.style.colorScheme = scheme;
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', scheme);
    store.set('envyak-theme', value);
  },
});

// ------------------------------------------------------------------ language listbox
const LANGS = JSON.parse(document.getElementById('langs').textContent);
const languages = () => ({
  open: false,
  active: Math.max(0, LANGS.findIndex((l) => l.current)),
  langs: LANGS,
  toggle() {
    this.open ? this.close() : this.show();
  },
  show() {
    this.open = true;
    this.active = Math.max(0, LANGS.findIndex((l) => l.current));
    later(() => document.getElementById('lang-list')?.focus());
  },
  close(refocus = true) {
    this.open = false;
    if (refocus) later(() => document.getElementById('lang-button')?.focus());
  },
  choose(i) {
    const lang = LANGS[i];
    store.set('envyak-lang', lang.code);
    if (lang.current) return this.close();
    location.href = lang.href;
  },
  buttonKey(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.show();
    } else if (event.key === 'Escape' && this.open) this.close();
  },
  listKey(event) {
    const n = LANGS.length;
    if (event.key === 'ArrowDown') this.active = (this.active + 1) % n;
    else if (event.key === 'ArrowUp') this.active = (this.active - 1 + n) % n;
    else if (event.key === 'Home') this.active = 0;
    else if (event.key === 'End') this.active = n - 1;
    else if (event.key === 'Enter' || event.key === ' ') this.choose(this.active);
    else if (event.key === 'Escape') this.close();
    else if (event.key === 'Tab') this.close(false);
    else return;
    event.preventDefault();
  },
  blur(event) {
    if (!event.currentTarget.parentElement.contains(event.relatedTarget)) this.close(false);
  },
});

// ------------------------------------------------------------------ FAQ disclosure
const faq = () => ({
  open: -1,
  toggle(i) {
    this.open = this.open === i ? -1 : i;
  },
});

Object.assign(V.config.globals || (V.config.globals = {}), { playground, tabs, copier, theme, languages, faq });
V.start();

// ------------------------------------------------------------------ editor glue
// Keeps the highlight layer and line numbers scrolled with the textarea.
document.addEventListener(
  'scroll',
  (event) => {
    const area = event.target;
    if (!(area instanceof HTMLTextAreaElement) || !area.classList.contains('editor-input')) return;
    const shell = area.closest('.editor');
    shell.querySelector('.editor-hl').scrollTop = area.scrollTop;
    shell.querySelector('.editor-hl').scrollLeft = area.scrollLeft;
    shell.querySelector('.editor-gutter').scrollTop = area.scrollTop;
  },
  true,
);
// Tab inserts two spaces; Escape then Tab leaves the editor (focus is never trapped).
let escaped = false;
document.addEventListener('keydown', (event) => {
  const area = event.target;
  if (!(area instanceof HTMLTextAreaElement) || !area.classList.contains('editor-input')) return;
  if (event.key === 'Escape') {
    escaped = true;
    return;
  }
  if (event.key === 'Tab' && !escaped && !event.shiftKey) {
    event.preventDefault();
    document.execCommand('insertText', false, '  ');
  }
  if (event.key !== 'Shift') escaped = false;
});

// ------------------------------------------------------------------ scroll reveal
const revealed = document.querySelectorAll('[data-reveal]');
if (reduceMotion || !('IntersectionObserver' in window)) revealed.forEach((el) => el.classList.add('is-in'));
else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  revealed.forEach((el) => io.observe(el));
}

// ------------------------------------------------------------------ header, parallax, counters
const topbar = document.getElementById('topbar');
const onScroll = () => topbar?.classList.toggle('scrolled', scrollY > 12);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Ridges drift at their own depth on scroll and follow the pointer a little.
const layers = [...document.querySelectorAll('[data-depth]')];
const hero = document.querySelector('.yk-hero');
const finePointer = matchMedia('(pointer: fine)').matches;
if (layers.length && hero && !reduceMotion) {
  let px = 0;
  let queued = false;
  const paint = () => {
    queued = false;
    const y = Math.min(scrollY, hero.offsetHeight);
    for (const el of layers) {
      const d = Number(el.dataset.depth);
      el.style.setProperty('--ly', (y * d * 0.6).toFixed(1) + 'px');
      el.style.setProperty('--lx', (px * d * 60).toFixed(1) + 'px');
    }
  };
  const queue = () => {
    if (!queued) (queued = true), later(paint);
  };
  addEventListener('scroll', queue, { passive: true });
  if (finePointer)
    hero.addEventListener(
      'pointermove',
      (event) => {
        px = event.clientX / innerWidth - 0.5;
        queue();
      },
      { passive: true },
    );
  paint();
}

// The altimeter: a yak climbs the rail as you scroll, and passed camps light up.
const altimeter = document.getElementById('altimeter');
if (altimeter) {
  const camps = [...altimeter.querySelectorAll('a[data-camp]')].map((a) => [a, document.getElementById(a.dataset.camp)]);
  const climb = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    altimeter.style.setProperty('--climb', max > 0 ? Math.min(1, scrollY / max).toFixed(3) : '0');
    let current = null;
    for (const [a, section] of camps) {
      const passed = section && section.getBoundingClientRect().top < innerHeight * 0.4;
      a.classList.toggle('passed', !!passed);
      if (passed) current = a;
    }
    for (const [a] of camps) a === current ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current');
  };
  addEventListener('scroll', climb, { passive: true });
  addEventListener('resize', climb, { passive: true });
  climb();
}

// Numbers count up once when they scroll into view.
const counters = document.querySelectorAll('[data-count]');
const countUp = (el) => {
  const target = Number(el.dataset.count);
  const decimals = Number(el.dataset.decimals || 0);
  if (reduceMotion || !target) return;
  const start = performance.now();
  const step = () => {
    const p = Math.min(1, (performance.now() - start) / 1200);
    el.textContent = (target * (1 - (1 - p) ** 3)).toFixed(decimals);
    if (p < 1) setTimeout(step, 16);
  };
  step();
};
if ('IntersectionObserver' in window) {
  const co = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        countUp(entry.target);
        co.unobserve(entry.target);
      }
  });
  counters.forEach((el) => co.observe(el));
}
