<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
  <img alt="envyak: variables de entorno tipadas, todos los errores a la vez" src="../assets/banner-light.svg" width="100%">
</picture>

[English](../README.md) | [Português](README.pt.md) | **Español** | [日本語](README.ja.md)

[![npm](https://img.shields.io/npm/v/envyak?color=f4a52c)](https://www.npmjs.com/package/envyak)
[![CI](https://github.com/kwy404/envyak/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/envyak/actions/workflows/ci.yml)
[![types](https://img.shields.io/badge/types-included-2756c5)](../index.d.ts)
[![dependencies](https://img.shields.io/badge/dependencies-0-1d7a4f)](../package.json)
[![size](https://img.shields.io/badge/min%2Bgzip-2.6%20kB-f4a52c)](#tamaño)
[![license](https://img.shields.io/badge/license-MIT-17203a)](../LICENSE)

**envyak valida y convierte variables de entorno en Node.js, Bun, Deno y entornos edge, con tipos exactos de TypeScript y sin dependencias.** Describes cada variable una sola vez; envyak convierte las cadenas de `process.env` en números, booleanos, URLs, listas, JSON y fechas de verdad, informa de todas las variables ausentes o inválidas en un único `EnvError` y nunca imprime el valor de un secreto.

[Sitio web y playground en vivo](https://kwy404.github.io/envyak/es/)

## Instalación

```sh
npm i envyak
```

ESM y CommonJS, tipos incluidos, Node 18 o posterior. Bun y Deno (`npm:envyak`) funcionan tal cual.

## Inicio rápido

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

Cuando algo falla, el arranque se detiene con un único informe para todas las variables (los mensajes de la biblioteca están en inglés):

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

Lee cada clave de `schema` desde la fuente, la convierte y devuelve un objeto congelado con el tipo derivado del esquema. Si alguna variable falta o es inválida, lanza un único `EnvError` con todas ellas, en el orden del esquema.

| Opción | Por defecto | Significado |
| --- | --- | --- |
| `source` | `process.env`, luego `Deno.env.toObject()`, luego `{}` | De dónde leer. Pásala en Workers (bindings de `env`), en Vite (`import.meta.env`) o con un `.env` ya leído. `NODE_ENV` se lee de la misma fuente. |

El resultado está congelado, igual que las listas y los valores JSON que contiene. `toString()`, `toJSON()`, `util.inspect` (Node y Bun) y `Deno.inspect` muestran los valores secretos como `[secret]`. Leer `config.API_KEY` sigue dando a tu código el valor real.

### Validadores

| Validador | Acepta | Tipo |
| --- | --- | --- |
| `str(options?)` | cualquier cadena no vacía; `minLength`, `maxLength`, `pattern` | `string` |
| `num(options?)` | un número decimal finito; `min`, `max` | `number` |
| `int(options?)` | un entero seguro escrito en base 10; `min`, `max` | `number` |
| `port(options?)` | un entero de 1 a 65535 | `number` |
| `bool(options?)` | `true false 1 0 yes no on off`, sin distinguir mayúsculas | `boolean` |
| `url(options?)` | una URL absoluta, leída con `new URL`; `protocols` | `string` |
| `email(options?)` | una `@`, sin espacios, un punto en el dominio | `string` |
| `oneOf(choices, options?)` | una de las cadenas de la lista | unión de las opciones |
| `list(item, options?)` | elementos separados por `separator` (`,` por defecto), cada uno convertido por `item` | `readonly T[]` |
| `json<T>(options?)` | cualquier texto JSON, congelado en profundidad | `T` (`unknown` por defecto) |
| `date(options?)` | una fecha o fecha y hora ISO 8601 que exista en el calendario | `Date` |
| `custom(parse, options?)` | lo que devuelva `parse(raw)`; lanza un `Error` para rechazar | el tipo de retorno |

### Opciones comunes

Todos los validadores aceptan:

| Opción | Efecto en el tipo | Significado |
| --- | --- | --- |
| `default` | `T` | Se usa cuando la variable falta, en cualquier entorno. |
| `devDefault` | `T` | Se usa cuando la variable falta y `NODE_ENV` no es `production`. Ahí gana a `default`. En producción se aplica `default`, y sin él la variable es obligatoria. |
| `optional: true` | `T \| undefined` | Una variable ausente se convierte en `undefined` en lugar de un error. |
| `description` | ninguno | Aparece en la pista para arreglarlo. |
| `example` | ninguno | Aparece en la pista como `KEY=example`. |
| `secret: true` | ninguno | El valor nunca aparece en errores, issues, `toString`, `toJSON` ni en la salida de inspect. |

### `EnvError`

`error.name` es `'EnvError'` y `error.issues` es un array de:

```ts
interface Issue {
  key: string;                    // el nombre de la variable
  reason: 'missing' | 'invalid';
  message: string;                // lo que se esperaba; nunca contiene un valor secreto
  hint: string;                   // cómo arreglarlo
  secret: boolean;
  received?: string;              // el valor en bruto, solo si es inválido y no secreto
}
```

## Detalles de comportamiento

- **Vacío significa ausente.** `PORT=` en un archivo `.env` se trata como una variable sin definir, así que se aplica `default`. Si una cadena vacía es un valor válido para ti, usa `str({ default: '' })`.
- **Números estrictos.** `num` e `int` rechazan hexadecimal, octal, binario, `Infinity`, `NaN`, guiones bajos y cadenas en blanco. `int` también rechaza valores por encima de `Number.MAX_SAFE_INTEGER`.
- **Booleanos estrictos.** `bool` acepta exactamente `true false 1 0 yes no on off`, ignorando mayúsculas y espacios en los extremos. Cualquier otra cosa es un error, no `false`.
- **Las fechas siguen ECMAScript.** Una fecha sin hora como `2024-05-01` es medianoche en UTC, una fecha y hora sin desfase como `2024-05-01T12:00` es hora local, y `Z` o un desfase es exacto. Es el [formato de fecha y hora de ECMAScript](https://tc39.es/ecma262/#sec-date-time-string-format). Las fechas imposibles como `2024-02-30` se rechazan.
- **Las URLs usan el parser WHATWG** (`new URL`), descrito en el [URL Standard](https://url.spec.whatwg.org/). `protocols` compara el esquema sin los dos puntos.
- **El email es una comprobación básica**, no un análisis completo de la RFC 5322: una `@`, sin espacios, parte local no vacía y un punto en el dominio.
- **Los secretos se ocultan dos veces.** El issue de un secreto no tiene `received`, y si un parser propio pone el valor en bruto en su mensaje de error, el mensaje se sustituye por uno genérico.
- **Las variables desconocidas se ignoran.** Solo se leen y devuelven las claves del esquema.

## Rendimiento

Lectura de las mismas 8 variables con cada biblioteca, mediana de 5 ejecuciones, más es mejor. Node v24.16.0 en Windows 10 x64, un equipo modesto. Ejecútalo tú mismo con `npm run bench` (mira `bench/run.mjs`).

| Biblioteca | Versión | Lecturas por segundo |
| --- | --- | ---: |
| comprobaciones escritas a mano (referencia) | | 1,166,400 |
| **envyak** | 0.1.1 | **560,800** |
| @t3-oss/env-core + zod | 0.13.11, zod 4.6.7 | 559,600 |
| envalid | 9.0.0 | 92,400 |
| znv + zod | 1.0.0, zod 4.6.7 | 44,000 |

Las comprobaciones escritas a mano son el techo: sin mensajes, sin ocultar secretos, sin reutilización. En esta máquina envyak y @t3-oss/env-core + zod se alternan de una ejecución a otra; tómalos como igual de rápidos.

## Tamaño

Minificado y con gzip usando `bun build --minify`, con un esquema de cuatro validadores (`port`, `bool`, `url`, `str`), para que el tree shaking se aplique por igual a todas las bibliotecas. Ejecuta `npm run size`.

| Biblioteca | min+gzip |
| --- | ---: |
| **envyak** | **1.8 kB** |
| envalid | 2.3 kB |
| @t3-oss/env-core + zod/mini | 4.5 kB |
| @t3-oss/env-core + zod | 93.2 kB |
| znv + zod | 94.3 kB |

La entrada completa de envyak ocupa 5.1 kB minificada y 2.6 kB con gzip.

## Compatibilidad

- Node.js 18 o posterior, ESM (`import`) y CommonJS (`require`).
- Bun, probado en CI.
- Deno 2 mediante `npm:envyak`, probado en CI.
- Entornos edge como Cloudflare Workers: pasa los bindings como `source`.
- Navegadores y bundlers: no se importa ningún módulo propio de Node, y `sideEffects` es `false`.
- Los tipos de TypeScript vienen en el paquete y se prueban con `tsc` en CI.

## ¿Por qué no otra biblioteca?

Las tres siguientes son buenas herramientas. Estos datos se comprobaron con los paquetes publicados (envalid 9.0.0, @t3-oss/env-core 0.13.11, znv 1.0.0 con zod 4.6.7):

- **envalid** no tiene dependencias y también informa de todos los errores. Su reporter por defecto imprime los problemas y llama a `process.exit(1)` en lugar de lanzar un error, los mensajes incluyen el valor rechazado y no hay opción para ocultar secretos. Su proxy estricto, que lanza un error al leer una clave desconocida, es una función que envyak no tiene.
- **@t3-oss/env-core** funciona con cualquier biblioteca Standard Schema (zod, valibot, arktype) y tiene una separación entre cliente y servidor pensada para frameworks, que envyak no tiene. Cuando falla, registra los problemas con `console.error` y lanza `Invalid environment variables`. La biblioteca de esquemas la pones tú, y es la mayor parte del tamaño.
- **znv** te da toda la potencia de los esquemas de zod. Necesita zod como peer, y el mensaje que lanza enumera los valores recibidos, secretos incluidos.

Elige envyak si quieres tipos exactos sin biblioteca de esquemas, un único error con pistas para arreglarlo y secretos fuera de los logs.

## Preguntas frecuentes

**¿envyak carga mi archivo `.env`?**
No. Usa `node --env-file=.env`, deja que Bun o Deno lo lean, o usa el cargador que prefieras. envyak valida lo que termine en la fuente.

**¿Puedo usar esquemas de zod o valibot?**
Envuélvelos: `custom((raw) => schema.parse(raw))`. Si todo tu proyecto ya usa zod, quizá te convengan más @t3-oss/env-core o znv.

**¿Por qué el resultado está congelado?**
La configuración no debería cambiar después del arranque. Congelarla convierte una escritura accidental en un `TypeError` en modo estricto, y los tipos marcan todas las propiedades como `readonly`.

**¿Puedo reutilizar un esquema?**
Sí. Un esquema es un objeto simple de validadores; llama a `env(schema, { source })` tantas veces como necesites.

## Sitio web

La página de `docs/` la genera `scripts/build-site.mjs`, que incrusta el `src/index.js` real para que el playground ejecute el código publicado. Está en inglés, portugués, español y japonés. Hecho con [Monsoon](https://github.com/kwy404/monsoon), [Voodoo.js](https://github.com/kwy404/Voodoo.js) y [glyphfox](https://github.com/kwy404/glyphfox).

## Licencia

[MIT](../LICENSE), 2026 Alexandre Kohler.
