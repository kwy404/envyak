# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## 0.1.1 - 2026-12-04

Fixed: the npm page shows the English README (translations moved to i18n/)

## [0.1.0] - 2026-12-04

### Added

- `env(schema, options?)` reads, validates and parses every variable and returns a frozen, fully typed object.
- Validators: `str`, `num`, `int`, `port`, `bool`, `url`, `email`, `oneOf`, `list`, `json`, `date` and `custom`.
- Common options: `default`, `devDefault`, `optional`, `description`, `example` and `secret`.
- `EnvError` with one `issues` entry per missing or invalid variable, including a fix hint.
- Secret masking in error messages, issues, `toString`, `toJSON`, `util.inspect` and `Deno.inspect`.
- ESM and CommonJS builds with hand written TypeScript types for both.
- Tests for Node, Bun and Deno, type tests with `tsc`, benchmarks and a size script.
- Landing page with a live playground in English, Portuguese, Spanish and Japanese.

[0.1.0]: https://github.com/kwy404/envyak/releases/tag/v0.1.0
