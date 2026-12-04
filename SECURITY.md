# Security policy

## Supported versions

Only the latest published version of envyak receives fixes.

## Reporting a vulnerability

Please do not open a public issue for security problems. Use GitHub's private vulnerability reporting on this repository (Security tab, "Report a vulnerability"). Include the version, a minimal reproduction and the impact you expect.

You can expect a first reply within a week. Once a fix is ready it is released as a patch version and credited in the changelog, unless you prefer to stay anonymous.

## Scope

envyak is designed so that values of variables marked `secret: true` never appear in error messages, issues, `toString`, `toJSON`, `util.inspect` or `Deno.inspect`. Any way to make a secret value show up in one of those is in scope and treated as a vulnerability.

Values you log yourself, for example `console.log(config.API_KEY)`, are out of scope.
