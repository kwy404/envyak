// Parses the same 8 variable environment with envyak, hand written checks and,
// when they are installed, envalid, @t3-oss/env-core (with zod) and znv.
//
// The alternatives are not dev dependencies. Install them in any folder and
// point ENVYAK_BENCH_MODULES at its node_modules:
//
//   npm i envalid @t3-oss/env-core znv zod     (in a scratch folder)
//   ENVYAK_BENCH_MODULES=/path/to/scratch/node_modules node bench/run.mjs
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { env, port, bool, url, oneOf, str, list, num, int } from '../src/index.js';

const source = {
  PORT: '8080',
  DEBUG: 'true',
  DATABASE_URL: 'postgres://user:pw@db:5432/app',
  NODE_ENV: 'production',
  API_KEY: 'sk_live_0123456789abcdef',
  TAGS: 'web,api,worker',
  RATIO: '0.25',
  WORKERS: '4',
};

const cases = {
  envyak: () => {
    const schema = {
      PORT: port({ default: 3000 }),
      DEBUG: bool({ default: false }),
      DATABASE_URL: url(),
      NODE_ENV: oneOf(['development', 'production', 'test']),
      API_KEY: str({ secret: true }),
      TAGS: list(str()),
      RATIO: num({ min: 0, max: 1 }),
      WORKERS: int({ min: 1 }),
    };
    return () => env(schema, { source });
  },
  'hand written': () => () => {
    const n = Number(source.PORT);
    if (!Number.isInteger(n) || n < 1 || n > 65535) throw new Error('PORT');
    new URL(source.DATABASE_URL);
    const r = Number(source.RATIO);
    if (!(r >= 0 && r <= 1)) throw new Error('RATIO');
    return Object.freeze({
      PORT: n,
      DEBUG: source.DEBUG === 'true',
      DATABASE_URL: source.DATABASE_URL,
      NODE_ENV: source.NODE_ENV,
      API_KEY: source.API_KEY,
      TAGS: source.TAGS.split(',').map((s) => s.trim()),
      RATIO: r,
      WORKERS: parseInt(source.WORKERS, 10),
    });
  },
};

const dir = process.env.ENVYAK_BENCH_MODULES;
const versions = {};
if (dir) {
  const { createRequire } = await import('node:module');
  const req = createRequire(join(dir, 'noop.js'));
  const imp = async (name) => {
    const resolved = req.resolve(name);
    versions[name] = req(join(dir, name.split('/').slice(0, name.startsWith('@') ? 2 : 1).join('/'), 'package.json')).version;
    return import(pathToFileURL(resolved).href);
  };
  try {
    const envalid = await imp('envalid');
    cases[`envalid ${versions.envalid}`] = () => {
      const spec = {
        PORT: envalid.port({ default: 3000 }),
        DEBUG: envalid.bool({ default: false }),
        DATABASE_URL: envalid.url(),
        NODE_ENV: envalid.str({ choices: ['development', 'production', 'test'] }),
        API_KEY: envalid.str(),
        TAGS: envalid.makeValidator((s) => s.split(',').map((x) => x.trim()))(),
        RATIO: envalid.num(),
        WORKERS: envalid.num(),
      };
      return () => envalid.cleanEnv(source, spec);
    };
  } catch {}
  try {
    const { z } = await imp('zod');
    const { createEnv } = await imp('@t3-oss/env-core');
    const { parseEnv, port: zport } = await imp('znv');
    const zodShape = () => ({
      PORT: z.coerce.number().int().min(1).max(65535).default(3000),
      DEBUG: z.enum(['true', 'false']).transform((v) => v === 'true').default(false),
      DATABASE_URL: z.string().url(),
      NODE_ENV: z.enum(['development', 'production', 'test']),
      API_KEY: z.string(),
      TAGS: z.string().transform((s) => s.split(',').map((x) => x.trim())),
      RATIO: z.coerce.number().min(0).max(1),
      WORKERS: z.coerce.number().int().min(1),
    });
    cases[`@t3-oss/env-core ${versions['@t3-oss/env-core']} + zod ${versions.zod}`] = () => {
      const server = zodShape();
      return () => createEnv({ server, runtimeEnv: source, emptyStringAsUndefined: true });
    };
    cases[`znv ${versions.znv} + zod ${versions.zod}`] = () => {
      const shape = {
        PORT: zport().default(3000),
        DEBUG: z.boolean().default(false),
        DATABASE_URL: z.string().url(),
        NODE_ENV: z.enum(['development', 'production', 'test']),
        API_KEY: z.string(),
        TAGS: z.array(z.string()),
        RATIO: z.number().min(0).max(1),
        WORKERS: z.number().int().min(1),
      };
      const withList = { ...source, TAGS: JSON.stringify(source.TAGS.split(',')) };
      return () => parseEnv(withList, shape);
    };
  } catch {}
}

const time = (fn, ms) => {
  let n = 0;
  const end = performance.now() + ms;
  while (performance.now() < end) {
    for (let i = 0; i < 200; i++) fn();
    n += 200;
  }
  return n;
};

const RUNS = 5;
const rows = [];
for (const [name, setup] of Object.entries(cases)) {
  const fn = setup();
  fn();
  time(fn, 300); // warmup
  const rates = [];
  for (let r = 0; r < RUNS; r++) rates.push(time(fn, 500) * 2);
  rates.sort((a, b) => a - b);
  rows.push([name, rates[RUNS >> 1]]);
}

const base = rows[0][1];
console.log(`Node ${process.version}, ${process.platform} ${process.arch}, median of ${RUNS} runs of 500 ms\n`);
console.log('| library | parses per second | vs envyak |');
console.log('| --- | ---: | ---: |');
for (const [name, rate] of rows)
  console.log(`| ${name} | ${Math.round(rate).toLocaleString('en-US')} | ${(rate / base).toFixed(2)}x |`);
if (!dir) console.log('\nSet ENVYAK_BENCH_MODULES to compare with envalid, @t3-oss/env-core and znv.');
