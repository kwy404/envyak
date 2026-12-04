import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { createRequire } from 'node:module';
import * as esm from '../src/index.js';

const { env, EnvError, str, num, int, port, bool, url, email, oneOf, list, json, date, custom } = esm;

/** Runs env() and returns the EnvError it throws. */
const failing = (schema, source) => {
  try {
    env(schema, { source });
  } catch (e) {
    assert.ok(e instanceof EnvError);
    return e;
  }
  assert.fail('env() did not throw');
};

describe('env', () => {
  test('parses the full example schema', () => {
    const config = env(
      {
        PORT: port({ default: 3000 }),
        DEBUG: bool({ default: false }),
        DATABASE_URL: url(),
        NODE_ENV: oneOf(['development', 'production', 'test']),
        API_KEY: str({ secret: true }),
        TAGS: list(str()),
        RATIO: num({ min: 0, max: 1 }),
        START: date(),
        CONFIG: json(),
      },
      {
        source: {
          DATABASE_URL: 'postgres://localhost/app',
          NODE_ENV: 'production',
          API_KEY: 'sk_live_123',
          TAGS: 'web, api',
          RATIO: '0.25',
          START: '2024-05-01',
          CONFIG: '{"retries":3}',
          UNRELATED: 'ignored',
        },
      },
    );
    assert.deepEqual({ ...config }, {
      PORT: 3000,
      DEBUG: false,
      DATABASE_URL: 'postgres://localhost/app',
      NODE_ENV: 'production',
      API_KEY: 'sk_live_123',
      TAGS: ['web', 'api'],
      RATIO: 0.25,
      START: new Date('2024-05-01'),
      CONFIG: { retries: 3 },
    });
  });

  test('the result is frozen and has only the schema keys', () => {
    const config = env({ A: str(), B: int({ optional: true }) }, { source: { A: 'x', C: 'y' } });
    assert.ok(Object.isFrozen(config));
    assert.deepEqual(Object.keys(config), ['A', 'B']);
    assert.equal(config.B, undefined);
    assert.throws(() => {
      'use strict';
      config.A = 'changed';
    }, TypeError);
  });

  test('a value that is set wins over default and devDefault', () => {
    const c = env({ P: port({ default: 1, devDefault: 2 }) }, { source: { P: '8080' } });
    assert.equal(c.P, 8080);
  });

  test('an empty string counts as missing', () => {
    assert.equal(env({ P: port({ default: 3000 }) }, { source: { P: '' } }).P, 3000);
    assert.equal(failing({ P: port() }, { P: '' }).issues[0].reason, 'missing');
    assert.equal(env({ S: str({ default: '' }) }, { source: { S: '' } }).S, '');
  });

  test('null and undefined count as missing', () => {
    assert.equal(env({ A: int({ default: 1 }), B: int({ default: 2 }) }, { source: { A: null, B: undefined } }).B, 2);
  });

  test('default is not parsed, it is used as given', () => {
    const fallback = ['a'];
    assert.equal(env({ L: list(str(), { default: fallback }) }, { source: {} }).L, fallback);
  });

  describe('devDefault', () => {
    const schema = { SECRET: str({ devDefault: 'dev-secret' }) };
    test('applies when NODE_ENV is missing, development or test', () => {
      for (const NODE_ENV of [undefined, 'development', 'test', 'staging'])
        assert.equal(env(schema, { source: { NODE_ENV } }).SECRET, 'dev-secret');
    });
    test('makes the variable required in production', () => {
      const e = failing(schema, { NODE_ENV: 'production' });
      assert.equal(e.issues[0].key, 'SECRET');
      assert.equal(e.issues[0].reason, 'missing');
    });
    test('devDefault wins outside production, default applies in production', () => {
      const s = { A: int({ default: 1, devDefault: 2 }) };
      assert.equal(env(s, { source: {} }).A, 2);
      assert.equal(env(s, { source: { NODE_ENV: 'production' } }).A, 1);
    });
    test('NODE_ENV is compared exactly', () => {
      assert.equal(env(schema, { source: { NODE_ENV: 'Production' } }).SECRET, 'dev-secret');
    });
  });

  test('optional gives undefined, optional with a default gives the default', () => {
    const c = env({ A: str({ optional: true }), B: str({ optional: true, default: 'b' }) }, { source: {} });
    assert.equal(c.A, undefined);
    assert.equal(c.B, 'b');
    assert.ok('A' in c);
  });

  test('optional values are still validated when present', () => {
    assert.equal(failing({ A: int({ optional: true }) }, { A: 'x' }).issues[0].reason, 'invalid');
  });

  test('non string sources: numbers and booleans are stringified, objects are rejected', () => {
    const c = env({ P: port(), D: bool(), B: num() }, { source: { P: 8080, D: true, B: 10n } });
    assert.deepEqual({ ...c }, { P: 8080, D: true, B: 10 });
    const e = failing({ O: str(), F: str(), S: str() }, { O: { binding: true }, F: () => 1, S: Symbol('s') });
    assert.deepEqual(
      e.issues.map((i) => i.message),
      ['expected a string, got object', 'expected a string, got function', 'expected a string, got symbol'],
    );
    assert.ok(e.issues.every((i) => i.received === undefined));
    assert.doesNotMatch(e.message, /got a secret/);
  });

  test('a schema key named like a helper method keeps its value', () => {
    const c = env({ toString: str(), toJSON: str() }, { source: { toString: 'a', toJSON: 'b' } });
    assert.equal(c.toString, 'a');
    assert.equal(c.toJSON, 'b');
  });
});

describe('EnvError', () => {
  const schema = {
    DATABASE_URL: url({ description: 'Postgres connection string', example: 'postgres://localhost/app' }),
    PORT: port(),
    API_KEY: str({ secret: true, minLength: 20 }),
    MODE: oneOf(['a', 'b']),
    OK: bool(),
    HOSTS: list(url()),
    TOKEN: str({ secret: true }),
    CHECK: custom(() => {
      throw new Error('expected a token of 32 hex characters');
    }),
  };
  const e = failing(schema, { PORT: '70000', API_KEY: 'sk_live_tooshort', MODE: 'c', OK: 'true', HOSTS: 'http://a,nope', CHECK: 'x' });

  test('collects every problem in schema order', () => {
    assert.deepEqual(
      e.issues.map((i) => [i.key, i.reason]),
      [
        ['DATABASE_URL', 'missing'],
        ['PORT', 'invalid'],
        ['API_KEY', 'invalid'],
        ['MODE', 'invalid'],
        ['HOSTS', 'invalid'],
        ['TOKEN', 'missing'],
        ['CHECK', 'invalid'],
      ],
    );
  });

  test('is a real Error with a name and a stack', () => {
    assert.ok(e instanceof Error);
    assert.equal(e.name, 'EnvError');
    assert.match(String(e.stack), /EnvError/);
  });

  test('issues carry message, hint, secret and received', () => {
    assert.deepEqual(e.issues[0], {
      key: 'DATABASE_URL',
      reason: 'missing',
      message: 'is missing',
      hint: 'set DATABASE_URL (Postgres connection string), for example DATABASE_URL=postgres://localhost/app',
      secret: false,
    });
    assert.deepEqual(e.issues[1], {
      key: 'PORT',
      reason: 'invalid',
      message: 'expected a port number from 1 to 65535',
      hint: 'set PORT, for example PORT=3000',
      secret: false,
      received: '70000',
    });
    assert.deepEqual(e.issues[2], {
      key: 'API_KEY',
      reason: 'invalid',
      message: 'expected a string of at least 20 characters',
      hint: 'set API_KEY to a string of at least 20 characters',
      secret: true,
    });
  });

  test('the message lists every issue with a fix line', () => {
    assert.equal(
      e.message,
      [
        '7 environment variables are missing or invalid:',
        '',
        '  DATABASE_URL  is missing',
        '                fix: set DATABASE_URL (Postgres connection string), for example DATABASE_URL=postgres://localhost/app',
        '  PORT          expected a port number from 1 to 65535, got "70000"',
        '                fix: set PORT, for example PORT=3000',
        '  API_KEY       expected a string of at least 20 characters, got a secret value (hidden)',
        '                fix: set API_KEY to a string of at least 20 characters',
        '  MODE          expected one of a, b, got "c"',
        '                fix: set MODE, for example MODE=a',
        '  HOSTS         item 2: expected an absolute URL, got "http://a,nope"',
        '                fix: set HOSTS, for example HOSTS=https://example.com,https://example.com',
        '  TOKEN         is missing',
        '                fix: set TOKEN to a string',
        '  CHECK         expected a token of 32 hex characters, got "x"',
        '                fix: set CHECK to a valid value',
      ].join('\n'),
    );
  });

  test('one issue uses the singular', () => {
    assert.match(failing({ A: str() }, {}).message, /^1 environment variable is missing or invalid:/);
  });

  test('received values are JSON quoted so control characters stay visible', () => {
    assert.match(failing({ P: port() }, { P: '80\n"x"' }).message, /got "80\\n\\"x\\""/);
  });

  test('can be built directly, even with no issues', () => {
    const empty = new EnvError([]);
    assert.equal(empty.message, '0 environment variables are missing or invalid:\n');
    assert.deepEqual(empty.issues, []);
  });
});

describe('secrets never leak', () => {
  const VALUE = 'sk_live_51HxyzSECRETVALUE';
  const all = [str({ secret: true, maxLength: 5 }), int({ secret: true }), bool({ secret: true }), url({ secret: true }), email({ secret: true }),
    oneOf(['a'], { secret: true }), list(int(), { secret: true }), json({ secret: true }), date({ secret: true }), num({ secret: true })];

  for (const spec of all)
    test(`${spec.type}: the raw value is absent from the error, its message and its issues`, () => {
      const e = failing({ KEY: spec }, { KEY: VALUE });
      assert.doesNotMatch(e.message, /SECRETVALUE/);
      assert.doesNotMatch(inspect(e, { depth: 10 }), /SECRETVALUE/);
      assert.doesNotMatch(JSON.stringify(e.issues), /SECRETVALUE/);
      assert.equal(e.issues[0].received, undefined);
      assert.equal(e.issues[0].secret, true);
      assert.match(e.message, /got a secret value \(hidden\)/);
    });

  test('a custom message that echoes the value is replaced', () => {
    const e = failing(
      {
        KEY: custom(
          (raw) => {
            throw new Error(`bad key ${raw}`);
          },
          { secret: true },
        ),
      },
      { KEY: VALUE },
    );
    assert.equal(e.issues[0].message, 'expected a valid value');
    assert.doesNotMatch(e.message, /SECRETVALUE/);
  });

  test('a custom message that does not echo the value is kept', () => {
    const e = failing(
      {
        KEY: custom(
          () => {
            throw new Error('expected a key starting with sk_');
          },
          { secret: true },
        ),
      },
      { KEY: VALUE },
    );
    assert.equal(e.issues[0].message, 'expected a key starting with sk_');
  });

  test('custom may throw a non Error value', () => {
    const e = failing({ A: custom(() => { throw 'nope'; }), B: custom(() => { throw null; }) }, { A: 'x', B: 'y' });
    assert.equal(e.issues[0].message, 'nope');
    assert.equal(e.issues[1].message, 'null');
  });

  test('toString, toJSON, JSON.stringify and util.inspect mask secret values', () => {
    const c = env(
      { API_KEY: str({ secret: true }), PORT: port(), NONE: str({ secret: true, optional: true }) },
      { source: { API_KEY: VALUE, PORT: '80' } },
    );
    assert.equal(c.API_KEY, VALUE);
    assert.equal(String(c), '{"API_KEY":"[secret]","PORT":80}');
    assert.equal(`${c}`, String(c));
    assert.equal(JSON.stringify(c), '{"API_KEY":"[secret]","PORT":80}');
    assert.deepEqual(c.toJSON(), { API_KEY: '[secret]', PORT: 80, NONE: undefined });
    assert.equal(inspect(c), "{ API_KEY: '[secret]', PORT: 80, NONE: undefined }");
    assert.doesNotMatch(inspect({ nested: { c } }, { depth: 5 }), /SECRETVALUE/);
  });

  test('the helper methods are not enumerable', () => {
    const c = env({ A: str() }, { source: { A: 'x' } });
    assert.deepEqual(Object.keys(c), ['A']);
    assert.deepEqual({ ...c }, { A: 'x' });
    assert.equal(Object.getOwnPropertyDescriptor(c, 'toString'), undefined);
    for (const k in c) assert.equal(k, 'A');
  });

  test('Deno style inspect hook masks too', () => {
    const c = env({ A: str({ secret: true }) }, { source: { A: VALUE } });
    const hook = c[Symbol.for('Deno.customInspect')];
    assert.equal(hook.call(c, (v) => JSON.stringify(v), {}), '{"A":"[secret]"}');
  });
});

describe('default source', () => {
  test('reads process.env when no source is given', () => {
    process.env.ENVYAK_TEST_PORT = '4321';
    try {
      assert.equal(env({ ENVYAK_TEST_PORT: port() }).ENVYAK_TEST_PORT, 4321);
      assert.equal(env({ ENVYAK_TEST_PORT: port() }, {}).ENVYAK_TEST_PORT, 4321);
    } finally {
      delete process.env.ENVYAK_TEST_PORT;
    }
  });

  test('falls back to Deno.env, then to an empty object', () => {
    const saved = Object.getOwnPropertyDescriptor(globalThis, 'process');
    Object.defineProperty(globalThis, 'process', { value: undefined, configurable: true, writable: true });
    try {
      globalThis.Deno = { env: { toObject: () => ({ FROM_DENO: 'yes' }) } };
      assert.equal(env({ FROM_DENO: bool() }).FROM_DENO, true);
      globalThis.Deno = { env: { toObject: () => { throw new Error('PermissionDenied'); } } };
      assert.equal(env({ X: str({ default: 'fallback' }) }).X, 'fallback');
      delete globalThis.Deno;
      assert.equal(env({ X: str({ optional: true }) }).X, undefined);
    } finally {
      Object.defineProperty(globalThis, 'process', saved);
      delete globalThis.Deno;
    }
  });
});

describe('CommonJS build', () => {
  test('exports the same API as the ESM source', () => {
    const require = createRequire(import.meta.url);
    const cjs = require('../dist/index.cjs');
    assert.deepEqual(Object.keys(cjs).sort(), Object.keys(esm).sort());
    const c = cjs.env({ P: cjs.port({ default: 1 }) }, { source: {} });
    assert.equal(c.P, 1);
    assert.throws(() => cjs.env({ P: cjs.port() }, { source: {} }), cjs.EnvError);
  });
});

describe('schema reuse', () => {
  test('the same schema object can be parsed many times', () => {
    const schema = { A: str({ secret: true }), B: int() };
    for (let i = 0; i < 3; i++) {
      const c = env(schema, { source: { A: 's' + i, B: String(i) } });
      assert.equal(c.B, i);
      assert.equal(String(c), `{"A":"[secret]","B":${i}}`);
    }
  });

  test('a schema changed after use still masks its new secrets', () => {
    const schema = { A: str() };
    assert.equal(String(env(schema, { source: { A: 'a', B: 'b' } })), '{"A":"a"}');
    schema.B = str({ secret: true });
    assert.equal(String(env(schema, { source: { A: 'a', B: 'b' } })), '{"A":"a","B":"[secret]"}');
  });
});
