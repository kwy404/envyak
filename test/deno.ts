// Smoke test for Deno (run in CI with `deno test --allow-read --allow-env test/deno.ts`).
import { env, port, bool, str, EnvError } from '../src/index.js';

declare const Deno: {
  test(name: string, fn: () => void): void;
  env: { set(key: string, value: string): void; delete(key: string): void };
};

const eq = (a: unknown, b: unknown) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} !== ${JSON.stringify(b)}`);
};

Deno.test('explicit source', () => {
  const c = env({ PORT: port({ default: 3000 }), DEBUG: bool() }, { source: { DEBUG: 'on' } });
  eq({ ...c }, { PORT: 3000, DEBUG: true });
});

Deno.test('reads the process environment by default', () => {
  Deno.env.set('ENVYAK_DENO_PORT', '8081');
  try {
    eq(env({ ENVYAK_DENO_PORT: port() }).ENVYAK_DENO_PORT, 8081);
  } finally {
    Deno.env.delete('ENVYAK_DENO_PORT');
  }
});

Deno.test('secrets are masked and errors are collected', () => {
  const c = env({ KEY: str({ secret: true }) }, { source: { KEY: 'hunter2' } });
  eq(String(c), '{"KEY":"[secret]"}');
  try {
    env({ A: port(), B: port() }, { source: { A: 'x' } });
    throw new Error('did not throw');
  } catch (e) {
    if (!(e instanceof EnvError)) throw e;
    eq(e.issues.length, 2);
  }
});
