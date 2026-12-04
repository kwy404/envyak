# Contributing

Thanks for helping. envyak is small on purpose, so the bar for new features is high, but bug reports, clearer messages and better docs are always welcome.

## Setup

```sh
git clone https://github.com/kwy404/envyak.git
cd envyak
npm install
npm test
```

`npm install` only installs TypeScript, which is used for the type tests. The library has no runtime dependencies and must stay that way.

## Scripts

| Script | What it does |
| --- | --- |
| `npm test` | Builds the CommonJS file, runs the Node tests and checks the types with `tsc`. |
| `npm run coverage` | Runs the tests with coverage. Keep `src/` at 100% lines, branches and functions. |
| `npm run test:bun` | Runs the same tests under Bun. |
| `npm run bench` | Runs the benchmark. See `bench/run.mjs` for how to include other libraries. |
| `npm run size` | Prints the minified and gzipped size. |
| `npm run site` | Rebuilds the landing page in `docs/` from `site/`. |
| `npm run serve` | Serves `docs/` locally. |
| `npm run og` | Renders `docs/og.png` from `docs/og.svg` with a local Chrome or Edge. |

## Guidelines

- Open an issue before a large change, so we can agree on the API first.
- Every change to `src/index.js` needs tests, and type changes need a case in `test/types.check.ts`.
- Error messages must never contain the value of a secret variable. Add a test if you touch them.
- Keep the code readable over clever; it is meant to be read in one sitting.
- Site text lives in `site/i18n/*.json`. Update all four languages, or say in the pull request which ones need a translation.
- Files use LF line endings and UTF-8. `.editorconfig` covers the rest.

## Releasing

Maintainers bump the version in `package.json`, add a section to `CHANGELOG.md`, tag `vX.Y.Z` and publish from a clean checkout. `prepublishOnly` builds and runs the tests first.
