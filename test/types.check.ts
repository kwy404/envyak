// Compile time checks, run by `npm test` through `tsc -p tsconfig.json` (never executed).
import {
  env,
  str,
  num,
  int,
  port,
  bool,
  url,
  email,
  oneOf,
  list,
  json,
  date,
  custom,
  EnvError,
  type InferEnv,
  type Issue,
  type Validator,
} from 'envyak';

type Equal<A, B> = (<G>() => G extends A ? 1 : 2) extends <G>() => G extends B ? 1 : 2 ? true : false;
const expect = <T extends true>(_: T) => {};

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
    COUNT: int({ optional: true }),
    MAIL: email({ devDefault: 'dev@example.com' }),
    LEVEL: oneOf(['debug', 'info'], { default: 'info' }),
    MODE: oneOf(['a', 'b'], { optional: true }),
    HOSTS: list(url(), { separator: ';', optional: true }),
    IDS: list(int(), { default: [1, 2] }),
    FLAGS: json<{ beta: boolean }>({ default: { beta: false } }),
    MAYBE: json<number[]>({ optional: true }),
    EVEN: custom((raw) => {
      const n = Number(raw);
      if (n % 2) throw new Error('expected an even number');
      return n;
    }),
    HEX: custom((raw) => BigInt('0x' + raw), { optional: true }),
    OPT_WITH_DEFAULT: str({ optional: true, default: 'x' }),
    NOT_OPTIONAL: str({ optional: false }),
  },
  { source: {} },
);

expect<Equal<typeof config.PORT, number>>(true);
expect<Equal<typeof config.DEBUG, boolean>>(true);
expect<Equal<typeof config.DATABASE_URL, string>>(true);
expect<Equal<typeof config.NODE_ENV, 'development' | 'production' | 'test'>>(true);
expect<Equal<typeof config.API_KEY, string>>(true);
expect<Equal<typeof config.TAGS, readonly string[]>>(true);
expect<Equal<typeof config.RATIO, number>>(true);
expect<Equal<typeof config.START, Date>>(true);
expect<Equal<typeof config.CONFIG, unknown>>(true);
expect<Equal<typeof config.COUNT, number | undefined>>(true);
expect<Equal<typeof config.MAIL, string>>(true);
expect<Equal<typeof config.LEVEL, 'debug' | 'info'>>(true);
expect<Equal<typeof config.MODE, 'a' | 'b' | undefined>>(true);
expect<Equal<typeof config.HOSTS, readonly string[] | undefined>>(true);
expect<Equal<typeof config.IDS, readonly number[]>>(true);
expect<Equal<typeof config.FLAGS, { beta: boolean }>>(true);
expect<Equal<typeof config.MAYBE, number[] | undefined>>(true);
expect<Equal<typeof config.EVEN, number>>(true);
expect<Equal<typeof config.HEX, bigint | undefined>>(true);
expect<Equal<typeof config.OPT_WITH_DEFAULT, string>>(true);
expect<Equal<typeof config.NOT_OPTIONAL, string>>(true);

// The result is read only.
// @ts-expect-error
config.PORT = 1;

// Unknown keys are a type error.
// @ts-expect-error
config.NOPE;

// A widened boolean may be true, so it keeps undefined.
const flag: boolean = Math.random() > 0.5;
const widened = env({ A: str({ optional: flag }) });
expect<Equal<typeof widened.A, string | undefined>>(true);

// InferEnv works on a schema declared on its own.
const schema = { HOST: str({ default: 'localhost' }), TIMEOUT: int({ optional: true }) };
type Config = InferEnv<typeof schema>;
expect<Equal<Config, { readonly HOST: string; readonly TIMEOUT: number | undefined }>>(true);

// Defaults must match the validator type.
// @ts-expect-error
port({ default: '3000' });
// @ts-expect-error
oneOf(['a', 'b'], { default: 'c' });
// @ts-expect-error
bool({ devDefault: 1 });
// @ts-expect-error
str({ min: 1 });

// The source accepts process.env style objects and import.meta.env style values.
env({ A: bool() }, { source: { A: true, B: undefined, C: 'x' } });

const v: Validator<number> = int();
expect<Equal<ReturnType<typeof v.parse>, number>>(true);

try {
  env({ A: str() });
} catch (e) {
  if (e instanceof EnvError) {
    expect<Equal<typeof e.issues, Issue[]>>(true);
    expect<Equal<typeof e.name, 'EnvError'>>(true);
  }
}
