import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { str, num, int, port, bool, url, email, oneOf, list, json, date, custom } from '../src/index.js';

/** Runs `spec.parse` and returns the error message, or fails when it does not throw. */
const reject = (spec, raw) => {
  try {
    spec.parse(raw);
  } catch (e) {
    return e.message;
  }
  assert.fail(`${spec.type} accepted ${JSON.stringify(raw)}`);
};

describe('validator specs', () => {
  test('are frozen and describe themselves', () => {
    const spec = port({ default: 3000, description: 'HTTP port' });
    assert.ok(Object.isFrozen(spec));
    assert.equal(spec.type, 'port');
    assert.equal(spec.expect, 'a port number from 1 to 65535');
    assert.equal(spec.example, '3000');
    assert.deepEqual(spec.options, { default: 3000, description: 'HTTP port' });
  });

  test('every factory works without options', () => {
    for (const make of [str, num, int, port, bool, url, email, json, date]) assert.deepEqual(make().options, {});
    assert.deepEqual(oneOf(['a']).options, {});
    assert.deepEqual(list(str()).options, {});
    assert.deepEqual(custom(String).options, {});
  });
});

describe('str', () => {
  test('keeps the value exactly, whitespace included', () => {
    assert.equal(str().parse('  hello world '), '  hello world ');
    assert.equal(str().parse('café \u{1f600}'), 'café \u{1f600}');
  });

  test('minLength and maxLength count UTF-16 code units', () => {
    const s = str({ minLength: 2, maxLength: 4 });
    assert.equal(s.parse('ab'), 'ab');
    assert.equal(s.parse('abcd'), 'abcd');
    assert.equal(reject(s, 'a'), 'expected a string from 2 to 4 characters');
    reject(s, 'abcde');
    assert.equal(str({ minLength: 3 }).expect, 'a string of at least 3 characters');
    assert.equal(str({ maxLength: 3 }).expect, 'a string of at most 3 characters');
  });

  test('pattern must match, global regexps are reset between calls', () => {
    const s = str({ pattern: /^sk_[a-z0-9]+$/g });
    assert.equal(s.parse('sk_abc'), 'sk_abc');
    assert.equal(s.parse('sk_abc'), 'sk_abc');
    assert.equal(reject(s, 'pk_abc'), 'expected a string matching /^sk_[a-z0-9]+$/g');
  });
});

describe('num', () => {
  const ok = [
    ['0', 0],
    ['42', 42],
    ['-1.5', -1.5],
    ['+2', 2],
    ['.5', 0.5],
    ['5.', 5],
    ['1e3', 1000],
    ['1E-3', 0.001],
    ['  7  ', 7],
    ['007', 7],
  ];
  for (const [raw, value] of ok) test(`accepts ${JSON.stringify(raw)}`, () => assert.equal(num().parse(raw), value));

  const bad = ['abc', '0x10', '0b1', '0o7', 'Infinity', '-Infinity', 'NaN', '1_000', '1,5', '1e', 'e3', '.', '+', '1e999', '1 2', '--1'];
  for (const raw of bad) test(`rejects ${JSON.stringify(raw)}`, () => assert.equal(reject(num(), raw), 'expected a number'));

  test('agrees with Number() on every accepted decimal string', () => {
    for (const [raw] of ok) assert.equal(num().parse(raw), Number(raw));
  });

  test('min and max are inclusive', () => {
    const ratio = num({ min: 0, max: 1 });
    assert.equal(ratio.parse('0'), 0);
    assert.equal(ratio.parse('1'), 1);
    assert.equal(reject(ratio, '1.01'), 'expected a number from 0 to 1');
    reject(ratio, '-0.01');
    assert.equal(num({ min: 1 }).expect, 'a number of at least 1');
    assert.equal(num({ max: 1 }).expect, 'a number of at most 1');
    assert.equal(num({ min: 5 }).example, '5');
    assert.equal(num({ max: 9 }).example, '9');
    assert.equal(num().example, '42');
  });
});

describe('int', () => {
  test('accepts base 10 safe integers', () => {
    assert.equal(int().parse('-12'), -12);
    assert.equal(int().parse('+3'), 3);
    assert.equal(int().parse('9007199254740991'), Number.MAX_SAFE_INTEGER);
    assert.equal(int({ min: -5, max: 5 }).parse(' -5 '), -5);
  });
  for (const raw of ['1.0', '1.5', '1e3', '0x1', '9007199254740992', '-9007199254740992', 'one', ''])
    test(`rejects ${JSON.stringify(raw)}`, () => reject(int(), raw || ' '));
  test('range message', () => assert.equal(reject(int({ min: 1, max: 3 }), '4'), 'expected an integer from 1 to 3'));
});

describe('port', () => {
  test('accepts 1 to 65535', () => {
    assert.equal(port().parse('1'), 1);
    assert.equal(port().parse('8080'), 8080);
    assert.equal(port().parse('65535'), 65535);
  });
  for (const raw of ['0', '65536', '-1', '80.5', 'http', '1e3'])
    test(`rejects ${raw}`, () => assert.equal(reject(port(), raw), 'expected a port number from 1 to 65535'));
});

describe('bool', () => {
  const table = { true: true, false: false, 1: true, 0: false, yes: true, no: false, on: true, off: false };
  test('accepts the eight words in any case, trimmed', () => {
    for (const [word, value] of Object.entries(table)) {
      assert.equal(bool().parse(word), value);
      assert.equal(bool().parse(word.toUpperCase()), value);
      assert.equal(bool().parse(` ${word[0].toUpperCase()}${word.slice(1)}\t`), value);
    }
  });
  for (const raw of ['y', 'n', 't', 'f', '2', '-1', 'enabled', 'disabled', 'null', 'truee', 'o n', '01', 'toString', '__proto__', 'constructor'])
    test(`rejects ${JSON.stringify(raw)}`, () =>
      assert.equal(reject(bool(), raw), 'expected true, false, 1, 0, yes, no, on or off'));
});

describe('url', () => {
  const ok = ['https://example.com', 'http://localhost:3000/api?x=1#y', 'postgres://user:pw@db:5432/app', 'redis://cache', 'file:///tmp/x', 'mailto:a@b.c'];
  for (const raw of ok)
    test(`accepts ${raw} like the native URL parser`, () => {
      assert.equal(url().parse(` ${raw} `), raw);
      assert.doesNotThrow(() => new URL(raw));
    });
  for (const raw of ['example.com', '/relative/path', '//host', 'http://', 'http://exa mple.com', 'ht tp://x'])
    test(`rejects ${JSON.stringify(raw)} like the native URL parser`, () => {
      assert.equal(reject(url(), raw), 'expected an absolute URL');
      assert.throws(() => new URL(raw));
    });
  test('protocols restricts the scheme', () => {
    const db = url({ protocols: ['postgres', 'postgresql'] });
    assert.equal(db.parse('postgresql://h/db'), 'postgresql://h/db');
    assert.equal(reject(db, 'mysql://h/db'), 'expected an absolute URL using postgres or postgresql');
    assert.equal(db.example, 'postgres://example.com');
    assert.equal(url().example, 'https://example.com');
  });
});

describe('email', () => {
  for (const raw of ['a@b.co', 'first.last+tag@sub.example.org', 'x_y@d.io', '"quoted"@example.com'])
    test(`accepts ${raw}`, () => assert.equal(email().parse(raw), raw));
  for (const raw of ['plain', 'a@b', '@b.com', 'a@.com', 'a@b.', 'a@b..com', 'a b@c.com', 'a@b@c.com', 'a@b .com', `${'a'.repeat(250)}@b.com`])
    test(`rejects ${JSON.stringify(raw.slice(0, 20))}`, () => assert.equal(reject(email(), raw), 'expected an email address'));
  test('254 characters is the limit', () => assert.equal(email().parse(`${'a'.repeat(248)}@b.com`).length, 254));
});

describe('oneOf', () => {
  const mode = oneOf(['development', 'production', 'test']);
  test('accepts a choice, trimmed', () => assert.equal(mode.parse(' test '), 'test'));
  test('is case sensitive', () => assert.equal(reject(mode, 'Production'), 'expected one of development, production, test'));
  test('example is the first choice', () => assert.equal(mode.example, 'development'));
});

describe('list', () => {
  test('splits on commas, trims and skips empty items', () => {
    assert.deepEqual(list(str()).parse('a, b ,c,,'), ['a', 'b', 'c']);
  });
  test('parses each item and freezes the array', () => {
    const ids = list(int()).parse('1,2,3');
    assert.deepEqual(ids, [1, 2, 3]);
    assert.ok(Object.isFrozen(ids));
  });
  test('custom string and RegExp separators', () => {
    assert.deepEqual(list(url(), { separator: ';' }).parse('http://a;http://b'), ['http://a', 'http://b']);
    assert.deepEqual(list(str(), { separator: /[\s,]+/ }).parse('a b,c'), ['a', 'b', 'c']);
  });
  test('reports the failing item by position', () => {
    assert.equal(reject(list(port()), '80,x,90'), 'item 2: expected a port number from 1 to 65535');
  });
  test('only separators gives an empty list', () => assert.deepEqual(list(str()).parse(' , '), []));
  test('example repeats the item example', () => {
    assert.equal(list(port()).example, '3000,3000');
    assert.equal(list(port(), { separator: /;/ }).example, '3000,3000');
    assert.equal(list(str()).example, undefined);
  });
});

describe('json', () => {
  test('parses any JSON value', () => {
    assert.deepEqual(json().parse('{"a":[1,{"b":null}]}'), { a: [1, { b: null }] });
    assert.equal(json().parse('3'), 3);
    assert.equal(json().parse('"x"'), 'x');
    assert.equal(json().parse('null'), null);
  });
  test('deep freezes objects and arrays', () => {
    const v = json().parse('{"a":[1,{"b":2}]}');
    assert.ok(Object.isFrozen(v) && Object.isFrozen(v.a) && Object.isFrozen(v.a[1]));
  });
  test('invalid JSON has a short message without the input', () => {
    assert.equal(reject(json(), "{'a':1}"), 'expected valid JSON');
    assert.equal(reject(json(), '{"a":}'), 'expected valid JSON');
  });
});

describe('date (ECMA-262, Date Time String Format, plus calendar checks)', () => {
  test('a date only form is UTC midnight, like Date.parse', () => {
    for (const raw of ['2024-05-01', '1970-01-01', '2000-02-29', '9999-12-31', '0001-01-01', '0000-01-01'])
      assert.equal(date().parse(raw).getTime(), Date.parse(raw), raw);
  });
  test('date times with Z or an offset agree with Date.parse', () => {
    for (const raw of [
      '2024-05-01T12:00Z',
      '2024-05-01T12:00:30Z',
      '2024-05-01T12:00:30.5Z',
      '2024-05-01T12:00:30.25Z',
      '2024-05-01T12:00:30.123Z',
      '2024-05-01T12:00:00+05:30',
      '2024-05-01T00:00:00-08:00',
      '2024-12-31T23:59:59-23:59',
      '1999-12-31T23:59:59+00:00',
    ])
      assert.equal(date().parse(raw).getTime(), Date.parse(raw), raw);
  });
  test('a date time without an offset is local time, like Date.parse', () => {
    for (const raw of ['2024-05-01T12:00', '2024-01-15T08:30:15', '2024-07-04T23:59:59.999'])
      assert.equal(date().parse(raw).getTime(), Date.parse(raw), raw);
  });
  test('years 0 to 99 are not shifted to the 1900s', () => {
    assert.equal(date().parse('0050-06-01').toISOString(), '0050-06-01T00:00:00.000Z');
    assert.equal(date().parse('0099-12-31T10:00:00Z').toISOString(), '0099-12-31T10:00:00.000Z');
    assert.equal(date().parse('0010-03-01T10:00').getFullYear(), 10);
  });
  const bad = [
    '2023-02-29',
    '1900-02-29',
    '2024-02-30',
    '2024-04-31',
    '2024-13-01',
    '2024-00-10',
    '2024-01-00',
    '2024-01-01T24:00',
    '2024-01-01T12:60',
    '2024-01-01T12:00:60',
    '2024-01-01T12:00:00+24:00',
    '2024-01-01T12:00:00+05:60',
    '2024-01-01T12',
    '2024-1-1',
    '24-01-01',
    '2024/01/01',
    '2024-01-01 12:00',
    '2024-01-01T12:00:00.1234Z',
    '2024-01-01Z',
    'May 1, 2024',
    '1714521600000',
    'yesterday',
  ];
  for (const raw of bad)
    test(`rejects ${JSON.stringify(raw)}`, () =>
      assert.equal(reject(date(), raw), 'expected an ISO 8601 date such as 2024-05-01 or 2024-05-01T12:00:00Z'));
});

describe('custom', () => {
  test('returns what the function returns', () => {
    assert.equal(custom((raw) => BigInt(raw)).parse('10'), 10n);
  });
  test('passes the raw string through', () => {
    let seen;
    custom((raw) => (seen = raw)).parse(' x ');
    assert.equal(seen, ' x ');
  });
  test('thrown messages become the issue message', () => {
    const even = custom((raw) => {
      if (Number(raw) % 2) throw new Error('expected an even number');
      return Number(raw);
    });
    assert.equal(even.parse('4'), 4);
    assert.equal(reject(even, '3'), 'expected an even number');
  });
});

describe('randomized round trips (fixed seed)', () => {
  // mulberry32, so failures are reproducible.
  let seed = 0x5eed;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = (a) => a[Math.floor(rand() * a.length)];

  test('int: String(n) parses back to n', () => {
    for (let i = 0; i < 2000; i++) {
      const n = Math.floor((rand() - 0.5) * 2 * Number.MAX_SAFE_INTEGER);
      assert.equal(int().parse(String(n)), n);
    }
  });

  test('num: String(x) parses back to x, exponent forms included', () => {
    for (let i = 0; i < 2000; i++) {
      const x = (rand() - 0.5) * 10 ** Math.floor(rand() * 40 - 20);
      assert.equal(num().parse(String(x)), x);
      assert.equal(num().parse(x.toExponential()), Number(x.toExponential()));
    }
  });

  test('bool: random casing and padding of the eight words', () => {
    const words = { true: true, false: false, 1: true, 0: false, yes: true, no: false, on: true, off: false };
    for (let i = 0; i < 1000; i++) {
      const w = pick(Object.keys(words));
      const cased = [...w].map((c) => (rand() < 0.5 ? c.toUpperCase() : c)).join('');
      assert.equal(bool().parse(' '.repeat(rand() * 3) + cased + ' '.repeat(rand() * 3)), words[w]);
    }
  });

  test('list: random ports joined with random separators and spacing', () => {
    for (let i = 0; i < 500; i++) {
      const ports = Array.from({ length: 1 + Math.floor(rand() * 6) }, () => 1 + Math.floor(rand() * 65535));
      const sep = pick([',', ';', '|']);
      const raw = ports.map((p) => ' '.repeat(rand() * 2) + p + ' '.repeat(rand() * 2)).join(sep);
      assert.deepEqual(list(port(), { separator: sep }).parse(raw), ports);
    }
  });

  test('date: toISOString output parses back to the same instant', () => {
    for (let i = 0; i < 2000; i++) {
      const d = new Date(Math.floor(rand() * 253402300799999));
      assert.equal(date().parse(d.toISOString()).getTime(), d.getTime());
    }
  });

  test('json: random values survive stringify and parse', () => {
    const value = (depth) => {
      const r = rand();
      if (depth > 3 || r < 0.3) return pick([null, true, false, Math.floor(rand() * 1e6) / 100, 'x' + Math.floor(rand() * 1e4)]);
      if (r < 0.65) return Array.from({ length: Math.floor(rand() * 4) }, () => value(depth + 1));
      return Object.fromEntries(Array.from({ length: Math.floor(rand() * 4) }, (_, k) => ['k' + k, value(depth + 1)]));
    };
    for (let i = 0; i < 500; i++) {
      const v = value(0);
      assert.deepEqual(json().parse(JSON.stringify(v)), v);
    }
  });
});
