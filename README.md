<p align="center"><a href="https://github.com/sponsors/kwy404"><img src="https://img.shields.io/badge/Sponsor-kwy404-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Sponsor kwy404 on GitHub"></a></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img alt="envyak: typed environment variables, every error at once" src="assets/banner-light.svg" width="100%">
</picture>

**English** | [Português](i18n/README.pt.md) | [Español](i18n/README.es.md) | [日本語](i18n/README.ja.md)

[![npm](https://img.shields.io/npm/v/envyak?color=f4a52c)](https://www.npmjs.com/package/envyak)
[![CI](https://github.com/kwy404/envyak/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/envyak/actions/workflows/ci.yml)
[![types](https://img.shields.io/badge/types-included-2756c5)](index.d.ts)
[![dependencies](https://img.shields.io/badge/dependencies-0-1d7a4f)](package.json)
[![size](https://img.shields.io/badge/min%2Bgzip-2.6%20kB-f4a52c)](#size)
[![license](https://img.shields.io/badge/license-MIT-17203a)](LICENSE)

**envyak validates and parses environment variables for Node.js, Bun, Deno and edge runtimes, with exact TypeScript types and zero dependencies.** You describe each variable once; envyak turns `process.env` strings into real numbers, booleans, URLs, lists, JSON and dates, reports every missing or invalid variable in one `EnvError`, and never prints the value of a secret.

[Website and live playground](https://kwy404.github.io/envyak/)

## Install

```sh
npm i envyak
```

ESM and CommonJS, types included, Node 18 or newer. Bun and Deno (`npm:envyak`) work as is.

## Quick start

```ts
// config.ts
import { env, port, bool, url, oneOf, str } from 'envyak';

export const config = env({
  PORT: port({ default: 3000 }),
  DEBUG: bool({ default: false }),
  DATABASE_URL: url({ protocols: ['postgres', 'postgresql'] }),
  NODE_ENV: oneOf(['development', 'production', 'test']),
  API_KEY: str({ secret: true, minLength: 32 }),
});

config.PORT;     // number
config.NODE_ENV; // 'development' | 'production' | 'test'
String(config);  // {"PORT":3000,...,"API_KEY":"[secret]"}
```

When something is wrong, startup stops with one report for every variable:

```text
EnvError: 3 environment variables are missing or invalid:

  DATABASE_URL  is missing
                fix: set DATABASE_URL, for example DATABASE_URL=https://example.com
  PORT          expected a port number from 1 to 65535, got "70000"
                fix: set PORT, for example PORT=3000
  API_KEY       expected a string of at least 32 characters, got a secret value (hidden)
                fix: set API_KEY to a string of at least 32 characters
```

## API

### `env(schema, options?)`

Reads every key of `schema` from the source, parses it, and returns a frozen object typed from the schema. If any variable is missing or invalid it throws one `EnvError` listing all of them, in schema order.

| Option | Default | Meaning |
| --- | --- | --- |
| `source` | `process.env`, then `Deno.env.toObject()`, then `{}` | Where to read from. Pass it on Workers (`env` bindings), in Vite (`import.meta.env`) or with a parsed `.env`. `NODE_ENV` is read from the same source. |

The result is frozen, and so are lists and JSON values inside it. `toString()`, `toJSON()`, `util.inspect` (Node and Bun) and `Deno.inspect` show secret values as `[secret]`. Reading `config.API_KEY` gives your code the real value.

### Validators

| Validator | Accepts | Type |
| --- | --- | --- |
| `str(options?)` | any non empty string; `minLength`, `maxLength`, `pattern` | `string` |
| `num(options?)` | a finite decimal number; `min`, `max` | `number` |
| `int(options?)` | a safe integer written in base 10; `min`, `max` | `number` |
| `port(options?)` | an integer from 1 to 65535 | `number` |
| `bool(options?)` | `true false 1 0 yes no on off`, any case | `boolean` |
| `url(options?)` | an absolute URL, parsed with `new URL`; `protocols` | `string` |
| `email(options?)` | one `@`, no spaces, a dot in the domain | `string` |
| `oneOf(choices, options?)` | one of the listed strings | union of the choices |
| `list(item, options?)` | items split by `separator` (`,` by default), each parsed by `item` | `readonly T[]` |
| `json<T>(options?)` | any JSON text, deep frozen | `T` (`unknown` by default) |
| `date(options?)` | an ISO 8601 date or date and time that exists on the calendar | `Date` |
| `custom(parse, options?)` | whatever `parse(raw)` returns; throw an `Error` to reject | the return type |

### Common options

Every validator accepts these:

| Option | Effect on the type | Meaning |
| --- | --- | --- |
| `default` | `T` | Used when the variable is missing, in every environment. |
| `devDefault` | `T` | Used when the variable is missing and `NODE_ENV` is not `production`. It wins over `default` there. In production `default` applies, and without one the variable is required. |
| `optional: true` | `T \| undefined` | A missing variable becomes `undefined` instead of an error. |
| `description` | none | Shown in the fix hint. |
| `example` | none | Shown in the fix hint as `KEY=example`. |
| `secret: true` | none | The value never appears in errors, issues, `toString`, `toJSON` or inspect output. |

### `EnvError`

`error.name` is `'EnvError'` and `error.issues` is an array of:

```ts
interface Issue {
  key: string;                    // the variable name
  reason: 'missing' | 'invalid';
  message: string;                // what was expected; never holds a secret value
  hint: string;                   // how to fix it
  secret: boolean;
  received?: string;              // the raw value, only when invalid and not secret
}
```

## Behavior notes

- **Empty means missing.** `PORT=` in a `.env` file is treated like an unset variable, so `default` applies. If an empty string is a real value for you, use `str({ default: '' })`.
- **Strict numbers.** `num` and `int` reject hex, octal, binary, `Infinity`, `NaN`, underscores and blank strings. `int` also rejects values beyond `Number.MAX_SAFE_INTEGER`.
- **Strict booleans.** `bool` accepts exactly `true false 1 0 yes no on off`, ignoring case and surrounding spaces. Anything else is an error, not `false`.
- **Dates follow ECMAScript.** A date only value such as `2024-05-01` is midnight UTC, a date time without offset such as `2024-05-01T12:00` is local time, and `Z` or an offset is exact. This matches the [ECMAScript date time string format](https://tc39.es/ecma262/#sec-date-time-string-format). Impossible dates like `2024-02-30` are rejected.
- **URLs use the WHATWG parser** (`new URL`), as described in the [URL Standard](https://url.spec.whatwg.org/). `protocols` compares the scheme without the colon.
- **Email is a sanity check**, not full RFC 5322 parsing: one `@`, no whitespace, a non empty local part and a dot inside the domain.
- **Secrets are hidden twice.** A secret's issue has no `received`, and if a custom parser puts the raw value in its error message, the message is replaced with a generic one.
- **Unknown variables are ignored.** Only keys in the schema are read and returned.

## Benchmarks

Parsing the same 8 variables with each library, median of 5 runs, more is better. Node v24.16.0 on Windows 10 x64, a modest desktop. Run it yourself with `npm run bench` (see `bench/run.mjs`).

| Library | Version | Parses per second |
| --- | --- | ---: |
| hand written checks (baseline) | | 1,166,400 |
| **envyak** | 0.1.1 | **560,800** |
| @t3-oss/env-core + zod | 0.13.11, zod 4.6.7 | 559,600 |
| envalid | 9.0.0 | 92,400 |
| znv + zod | 1.0.0, zod 4.6.7 | 44,000 |

Hand written checks are the ceiling: no messages, no masking, no reuse. On this machine envyak and @t3-oss/env-core + zod trade places from run to run; treat them as equally fast.

## Size

Minified and gzipped with `bun build --minify`, for a schema using four validators (`port`, `bool`, `url`, `str`), so tree shaking applies equally to every library. Run `npm run size`.

| Library | min+gzip |
| --- | ---: |
| **envyak** | **1.8 kB** |
| envalid | 2.3 kB |
| @t3-oss/env-core + zod/mini | 4.5 kB |
| @t3-oss/env-core + zod | 93.2 kB |
| znv + zod | 94.3 kB |

The whole envyak entry is 5.1 kB minified, 2.6 kB gzipped.

## Compatibility

- Node.js 18 or newer, ESM (`import`) and CommonJS (`require`).
- Bun, tested in CI.
- Deno 2 through `npm:envyak`, tested in CI.
- Edge runtimes such as Cloudflare Workers: pass the bindings as `source`.
- Browsers and bundlers: no Node built ins are imported, and `sideEffects` is `false`.
- TypeScript types ship with the package and are tested with `tsc` in CI.

## Why not another library?

All three below are good tools. These facts were checked against the published packages (envalid 9.0.0, @t3-oss/env-core 0.13.11, znv 1.0.0 with zod 4.6.7):

- **envalid** has no dependencies and also reports every error. Its default reporter prints the problems and calls `process.exit(1)` instead of throwing, error messages include the rejected value, and there is no option to mask secrets. Its strict proxy, which throws when you read an unknown key, is a feature envyak does not have.
- **@t3-oss/env-core** works with any Standard Schema library (zod, valibot, arktype) and has a client and server split built for frameworks, which envyak does not have. On failure it logs the issues with `console.error` and throws `Invalid environment variables`. You bring the schema library, which is most of the size.
- **znv** gives you the full power of zod schemas. It needs zod as a peer, and its thrown message lists the received values, secrets included.

Pick envyak if you want exact types without a schema library, one thrown error with fix hints, and secrets that stay out of logs.

## FAQ

**Does envyak load my `.env` file?**
No. Use `node --env-file=.env`, let Bun or Deno read it, or use any loader. envyak validates whatever ends up in the source.

**Can I use zod or valibot schemas?**
Wrap them: `custom((raw) => schema.parse(raw))`. If your whole project is built on zod, @t3-oss/env-core or znv may suit you better.

**Why is the result frozen?**
Configuration should not change after startup. Freezing turns an accidental write into a `TypeError` in strict mode, and the types mark every property `readonly`.

**Can I reuse a schema?**
Yes. A schema is a plain object of validators; call `env(schema, { source })` as many times as you need.

## Website

The landing page in `docs/` is built by `scripts/build-site.mjs`, which inlines the real `src/index.js` so the playground runs the published code. It is available in English, Portuguese, Spanish and Japanese. Built with [Monsoon](https://github.com/kwy404/monsoon), [Voodoo.js](https://github.com/kwy404/Voodoo.js) and [glyphfox](https://github.com/kwy404/glyphfox).

## License

[MIT](LICENSE), 2026 Alexandre Kohler.
