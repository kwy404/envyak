/**
 * envyak: typed environment variables with zero dependencies.
 *
 * A schema maps variable names to validators. `env(schema)` reads every
 * variable, collects every problem, and either returns a frozen object of
 * parsed values or throws one `EnvError` that lists all of them.
 *
 * @module envyak
 */

const MASK = '[secret]';

/**
 * @typedef {object} Issue
 * @property {string} key Variable name.
 * @property {'missing' | 'invalid'} reason Why it failed.
 * @property {string} message What was expected (never contains a secret value).
 * @property {string} hint How to fix it.
 * @property {boolean} secret Whether the variable is marked secret.
 * @property {string} [received] The raw value, only for variables not marked secret.
 */

/** Error thrown by `env()` with every missing or invalid variable. */
export class EnvError extends Error {
  /** @param {Issue[]} issues */
  constructor(issues) {
    const width = Math.max(0, ...issues.map((i) => i.key.length));
    const n = issues.length;
    super(
      `${n} environment variable${n === 1 ? ' is' : 's are'} missing or invalid:\n` +
        issues
          .map(
            (i) =>
              `\n  ${i.key.padEnd(width)}  ${i.message}${
                i.received !== undefined
                  ? `, got ${JSON.stringify(i.received)}`
                  : i.secret && i.reason === 'invalid'
                    ? ', got a secret value (hidden)'
                    : ''
              }\n  ${' '.repeat(width)}  fix: ${i.hint}`,
          )
          .join(''),
    );
    this.name = 'EnvError';
    /** @type {Issue[]} */
    this.issues = issues;
  }
}

/** Rejects a value from inside a validator. */
const fail = (expect) => {
  throw new Error('expected ' + expect);
};

const range = (what, min, max, unit = '') =>
  what +
  (min !== undefined && max !== undefined
    ? ` from ${min} to ${max}${unit}`
    : min !== undefined
      ? ` of at least ${min}${unit}`
      : max !== undefined
        ? ` of at most ${max}${unit}`
        : '');

/**
 * Builds a validator. `parse` receives a non-empty string and returns the
 * typed value or throws an Error.
 */
const make = (type, expect, example, parse, options = {}) =>
  Object.freeze({ type, expect, example, parse, options });

const NUM = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
const INT = /^[+-]?\d+$/;

const numeric = (type, what, re, options = {}, min = options.min, max = options.max, example = min ?? max ?? 42) => {
  const expect = range(what, min, max);
  return make(
    type,
    expect,
    String(example),
    (raw) => {
      const v = raw.trim();
      const n = Number(v);
      if (!re.test(v) || !Number.isFinite(n) || (type !== 'num' && !Number.isSafeInteger(n))) fail(expect);
      if (n < min || n > max) fail(expect);
      return n;
    },
    options,
  );
};

/** Any non-empty string, kept as written. Options: `minLength`, `maxLength`, `pattern`. */
export const str = (options = {}) => {
  const { minLength: lo, maxLength: hi, pattern } = options;
  const expect = range('a string', lo, hi, ' characters') + (pattern ? ` matching ${pattern}` : '');
  return make(
    'str',
    expect,
    undefined,
    (raw) => {
      if (raw.length < lo || raw.length > hi) fail(expect);
      if (pattern) {
        pattern.lastIndex = 0;
        if (!pattern.test(raw)) fail(expect);
      }
      return raw;
    },
    options,
  );
};

/** A finite decimal number (no hex, no Infinity). Options: `min`, `max`. */
export const num = (options) => numeric('num', 'a number', NUM, options);

/** A safe integer in base 10. Options: `min`, `max`. */
export const int = (options) => numeric('int', 'an integer', INT, options);

/** An integer from 1 to 65535. */
export const port = (options) => numeric('port', 'a port number', INT, options, 1, 65535, 3000);

const BOOL = { __proto__: null, true: true, false: false, 1: true, 0: false, yes: true, no: false, on: true, off: false };
const BOOL_EXPECT = 'true, false, 1, 0, yes, no, on or off';

/** true, false, 1, 0, yes, no, on or off, case insensitive. Nothing else. */
export const bool = (options) =>
  make(
    'bool',
    BOOL_EXPECT,
    'true',
    (raw) => {
      const v = BOOL[raw.trim().toLowerCase()];
      return v === undefined ? fail(BOOL_EXPECT) : v;
    },
    options,
  );

/** An absolute URL accepted by the WHATWG URL parser. Option: `protocols`. */
export const url = (options = {}) => {
  const p = options.protocols;
  const expect = 'an absolute URL' + (p ? ` using ${p.join(' or ')}` : '');
  return make(
    'url',
    expect,
    `${p ? p[0] : 'https'}://example.com`,
    (raw) => {
      const v = raw.trim();
      let u;
      try {
        u = new URL(v);
      } catch {
        fail(expect);
      }
      if (p && !p.includes(u.protocol.slice(0, -1))) fail(expect);
      return v;
    },
    options,
  );
};

/** One `@`, no spaces, a dot in the domain, at most 254 characters. */
export const email = (options) =>
  make(
    'email',
    'an email address',
    'team@example.com',
    (raw) => {
      const v = raw.trim();
      return v.length < 255 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(v) ? v : fail('an email address');
    },
    options,
  );

/** One of the given strings, compared exactly after trimming. */
export const oneOf = (choices, options) => {
  const expect = 'one of ' + choices.join(', ');
  return make(
    'oneOf',
    expect,
    choices[0],
    (raw) => {
      const v = raw.trim();
      return choices.includes(v) ? v : fail(expect);
    },
    options,
  );
};

const freeze = (v) => {
  if (v && typeof v === 'object') {
    Object.freeze(v);
    Object.values(v).forEach(freeze);
  }
  return v;
};

/**
 * A separated list. Items are trimmed, empty items are skipped and each item
 * goes through `item`. Option: `separator` (string or RegExp, default `,`).
 */
export const list = (item, options = {}) => {
  const sep = options.separator ?? ',';
  return make(
    'list',
    `a list separated by "${sep}"`,
    item.example && [item.example, item.example].join(typeof sep === 'string' ? sep : ','),
    (raw) =>
      Object.freeze(
        raw
          .split(sep)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s, i) => {
            try {
              return item.parse(s);
            } catch (e) {
              throw new Error(`item ${i + 1}: ${e.message}`);
            }
          }),
      ),
    options,
  );
};

/** Any JSON text. The parsed value is deep frozen. */
export const json = (options) =>
  make(
    'json',
    'valid JSON',
    '{"key":"value"}',
    (raw) => {
      try {
        return freeze(JSON.parse(raw));
      } catch {
        fail('valid JSON');
      }
    },
    options,
  );

const DATE = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?(Z|[+-]\d\d:\d\d)?)?$/;
const DATE_EXPECT = 'an ISO 8601 date such as 2024-05-01 or 2024-05-01T12:00:00Z';

/**
 * An ISO 8601 date (`YYYY-MM-DD`, UTC midnight) or date time
 * (`YYYY-MM-DDTHH:mm[:ss[.sss]][Z|+HH:mm]`, local time when there is no offset).
 */
export const date = (options) =>
  make(
    'date',
    DATE_EXPECT,
    '2024-05-01',
    (raw) => {
      const m = DATE.exec(raw.trim()) || fail(DATE_EXPECT);
      const [y, mo, d, h, mi, s] = m.slice(1, 7).map((x) => +(x || 0));
      const ms = +(m[7] || '').padEnd(3, '0');
      const z = m[8];
      // Day 0 of the next month is the last day of this one; the year is
      // shifted into the 400 year cycle so Date.UTC never sees 0 to 99.
      const days = new Date(Date.UTC(2000 + (y % 400), mo, 0)).getUTCDate();
      const oh = z && z !== 'Z' ? +z.slice(1, 3) : 0;
      const om = z && z !== 'Z' ? +z.slice(4) : 0;
      if (mo < 1 || mo > 12 || d < 1 || d > days || h > 23 || mi > 59 || s > 59 || oh > 23 || om > 59)
        fail(DATE_EXPECT);
      const out = new Date(0);
      if (m[4] && !z) {
        // A date time without an offset is local time, as in ECMAScript.
        out.setFullYear(y, mo - 1, d);
        out.setHours(h, mi, s, ms);
      } else {
        out.setUTCFullYear(y, mo - 1, d);
        out.setUTCHours(h, mi, s, ms);
        out.setTime(out.getTime() - (z && z[0] === '-' ? -1 : 1) * (oh * 60 + om) * 6e4);
      }
      return out;
    },
    options,
  );

/** Your own parser: return the value, or throw an Error whose message says what was expected. */
export const custom = (fn, options) => make('custom', 'a valid value', undefined, (raw) => fn(raw), options);

const defaultSource = () => {
  const g = globalThis;
  if (g.process && g.process.env) return g.process.env;
  try {
    return g.Deno.env.toObject();
  } catch {
    return {};
  }
};

const fix = (key, spec) => {
  const o = spec.options;
  const example = o.example ?? spec.example;
  return (
    `set ${key}` +
    (o.description ? ` (${o.description})` : '') +
    (example === undefined ? ` to ${spec.expect}` : `, for example ${key}=${example}`)
  );
};

const SECRETS = Symbol('secrets');

const masked = (out) => {
  const copy = { ...out };
  for (const key of out[SECRETS]) if (copy[key] !== undefined) copy[key] = MASK;
  return copy;
};

// Shared by every result: the helpers are not own properties, so Object.keys
// and spreading see only the variables. They are writable (but not
// enumerable) so a variable with the same name can still be set and shadows
// its helper.
const method = (value) => ({ value, writable: true });
const PROTO = Object.defineProperties(
  {},
  {
    toString: method(function () {
      return JSON.stringify(masked(this));
    }),
    toJSON: method(function () {
      return masked(this);
    }),
    [Symbol.for('nodejs.util.inspect.custom')]: method(function () {
      return masked(this);
    }),
    [Symbol.for('Deno.customInspect')]: method(function (inspect, opts) {
      return inspect(masked(this), opts);
    }),
  },
);

/** Per schema prototype that records the secret keys, so a result costs no extra allocation. */
const protos = new WeakMap();
const protoFor = (schema, secrets) => {
  let proto = protos.get(schema);
  if (!proto || proto[SECRETS].join() !== secrets.join()) {
    proto = Object.freeze(Object.create(PROTO, { [SECRETS]: { value: secrets } }));
    protos.set(schema, proto);
  }
  return proto;
};

/**
 * Reads, validates and parses every variable in `schema`.
 *
 * @param {Record<string, ReturnType<typeof make>>} schema
 * @param {{ source?: Record<string, unknown> }} [options]
 * @returns {Readonly<Record<string, unknown>>}
 * @throws {EnvError} when any variable is missing or invalid.
 */
export function env(schema, options = {}) {
  const source = options.source || defaultSource();
  const production = source.NODE_ENV === 'production';
  const keys = Object.keys(schema);
  const out = Object.create(
    protoFor(
      schema,
      keys.filter((key) => schema[key].options.secret),
    ),
  );
  const issues = [];
  for (const key of keys) {
    const spec = schema[key];
    const o = spec.options;
    const raw = source[key];
    if (raw == null || raw === '') {
      if (o.devDefault !== undefined && !production) out[key] = o.devDefault;
      else if (o.default !== undefined) out[key] = o.default;
      else if (o.optional) out[key] = undefined;
      else issues.push({ key, reason: 'missing', message: 'is missing', hint: fix(key, spec), secret: !!o.secret });
    } else {
      const text = typeof raw === 'object' || typeof raw === 'function' || typeof raw === 'symbol' ? null : String(raw);
      try {
        if (text === null) throw new Error(`expected a string, got ${typeof raw}`);
        out[key] = spec.parse(text);
      } catch (e) {
        let message = String((e && e.message) || e);
        if (o.secret && text !== null && message.includes(text)) message = 'expected ' + spec.expect;
        const issue = { key, reason: 'invalid', message, hint: fix(key, spec), secret: !!o.secret };
        if (!o.secret && text !== null) issue.received = text;
        issues.push(issue);
      }
    }
  }
  if (issues.length) throw new EnvError(issues);
  return Object.freeze(out);
}
