/**
 * envyak: typed environment variables with zero dependencies.
 *
 * ```ts
 * import { env, port, bool, url } from 'envyak';
 *
 * const config = env({
 *   PORT: port({ default: 3000 }),
 *   DEBUG: bool({ default: false }),
 *   DATABASE_URL: url(),
 * });
 * // config: { readonly PORT: number; readonly DEBUG: boolean; readonly DATABASE_URL: string }
 * ```
 */

declare const OUTPUT: unique symbol;

/** Options every validator accepts. */
export interface BaseOptions<T> {
  /** Value used when the variable is missing or empty, in every environment. */
  default?: T;
  /**
   * Value used when the variable is missing and `NODE_ENV` is not `production`.
   * It wins over `default` there. In production `default` applies, and without
   * one the variable is required.
   */
  devDefault?: T;
  /** When `true`, a missing variable becomes `undefined` instead of an error. */
  optional?: boolean;
  /** Shown in the fix hint of the error report. */
  description?: string;
  /** Example value shown in the fix hint, as `KEY=example`. */
  example?: string;
  /** Masks the value in error messages, `toString()`, `toJSON()` and `util.inspect`. */
  secret?: boolean;
}

/** The name of the validator that built a spec. */
export type ValidatorType =
  | 'str'
  | 'num'
  | 'int'
  | 'port'
  | 'bool'
  | 'url'
  | 'email'
  | 'oneOf'
  | 'list'
  | 'json'
  | 'date'
  | 'custom';

/**
 * A frozen validator spec. `T` is the parsed type and `Out` the type of the
 * property in the result (`T | undefined` for optional variables).
 */
export interface Validator<T, Out = T> {
  readonly type: ValidatorType;
  /** Human readable description of an accepted value, used in errors. */
  readonly expect: string;
  /** Default example for fix hints, if the validator has one. */
  readonly example: string | undefined;
  /** The options passed to the validator. */
  readonly options: Readonly<BaseOptions<T>>;
  /** Parses a non-empty raw string. Throws an `Error` when the value is rejected. */
  parse(raw: string): T;
  /** Type only marker for the output type. Never set at runtime. */
  readonly [OUTPUT]?: () => Out;
}

type NoFallback = { default?: undefined; devDefault?: undefined };
/** Blocks inference from an option, so `oneOf(['a'], { default: 'b' })` is an error (works before TS 5.4). */
type Exact<T> = [T][T extends any ? 0 : never];

/** Call signatures shared by every validator factory: `optional` without a fallback adds `undefined`. */
export interface Factory<T, X = {}> {
  (options: X & BaseOptions<T> & NoFallback & { optional: true }): Validator<T, T | undefined>;
  (options?: X & BaseOptions<T> & { optional?: false }): Validator<T>;
  (options: X & BaseOptions<T> & { default: T }): Validator<T>;
  (options: X & BaseOptions<T> & { devDefault: T }): Validator<T>;
  (options: X & BaseOptions<T> & NoFallback & { optional: boolean }): Validator<T, T | undefined>;
}

/** Extra options for `str`. */
export interface StrOptions {
  /** Minimum length in UTF-16 code units. */
  minLength?: number;
  /** Maximum length in UTF-16 code units. */
  maxLength?: number;
  /** The whole value must match. `lastIndex` is reset before each test. */
  pattern?: RegExp;
}

/** Extra options for `num` and `int`. */
export interface RangeOptions {
  /** Inclusive lower bound. */
  min?: number;
  /** Inclusive upper bound. */
  max?: number;
}

/** Extra options for `url`. */
export interface UrlOptions {
  /** Allowed schemes without the colon, such as `['https']` or `['postgres', 'postgresql']`. */
  protocols?: readonly string[];
}

/** Extra options for `list`. */
export interface ListOptions {
  /** Item separator, `,` by default. */
  separator?: string | RegExp;
}

/** Any non-empty string, kept exactly as written (not trimmed). */
export declare const str: Factory<string, StrOptions>;
/** A finite decimal number such as `1`, `-2.5` or `1e3`. Hex, `Infinity` and `NaN` are rejected. */
export declare const num: Factory<number, RangeOptions>;
/** A safe integer written in base 10. */
export declare const int: Factory<number, RangeOptions>;
/** An integer from 1 to 65535. */
export declare const port: Factory<number>;
/** `true`, `false`, `1`, `0`, `yes`, `no`, `on` or `off`, case insensitive. Nothing else. */
export declare const bool: Factory<boolean>;
/** An absolute URL accepted by the WHATWG URL parser. Returns the trimmed string. */
export declare const url: Factory<string, UrlOptions>;
/** One `@`, no whitespace, at least one dot in the domain, at most 254 characters. */
export declare const email: Factory<string>;
/** An ISO 8601 date or date time. Returns a `Date`. */
export declare const date: Factory<Date>;

/** One of the given strings, compared exactly after trimming. */
export declare function oneOf<C extends string>(
  choices: readonly C[],
  options: BaseOptions<Exact<C>> & NoFallback & { optional: true },
): Validator<C, C | undefined>;
export declare function oneOf<C extends string>(
  choices: readonly C[],
  options?: BaseOptions<Exact<C>> & { optional?: false },
): Validator<C>;
export declare function oneOf<C extends string>(choices: readonly C[], options: BaseOptions<Exact<C>> & { default: Exact<C> }): Validator<C>;
export declare function oneOf<C extends string>(
  choices: readonly C[],
  options: BaseOptions<Exact<C>> & { devDefault: Exact<C> },
): Validator<C>;
export declare function oneOf<C extends string>(
  choices: readonly C[],
  options: BaseOptions<Exact<C>> & NoFallback & { optional: boolean },
): Validator<C, C | undefined>;

/** A separated list whose items go through `item`. Returns a frozen array. */
export declare function list<T>(
  item: Validator<T, unknown>,
  options: ListOptions & BaseOptions<readonly T[]> & NoFallback & { optional: true },
): Validator<readonly T[], readonly T[] | undefined>;
export declare function list<T>(
  item: Validator<T, unknown>,
  options?: ListOptions & BaseOptions<readonly T[]> & { optional?: false },
): Validator<readonly T[]>;
export declare function list<T>(
  item: Validator<T, unknown>,
  options: ListOptions & BaseOptions<readonly T[]> & { default: readonly T[] },
): Validator<readonly T[]>;
export declare function list<T>(
  item: Validator<T, unknown>,
  options: ListOptions & BaseOptions<readonly T[]> & { devDefault: readonly T[] },
): Validator<readonly T[]>;
export declare function list<T>(
  item: Validator<T, unknown>,
  options: ListOptions & BaseOptions<readonly T[]> & NoFallback & { optional: boolean },
): Validator<readonly T[], readonly T[] | undefined>;

/**
 * Any JSON text, deep frozen. Pass the expected shape as `T` (it is not
 * checked at runtime); without it the value is `unknown`.
 */
export declare function json<T = unknown>(
  options: BaseOptions<T> & NoFallback & { optional: true },
): Validator<Exact<T>, Exact<T> | undefined>;
export declare function json<T = unknown>(options?: BaseOptions<T> & { optional?: false }): Validator<Exact<T>>;
export declare function json<T = unknown>(options: BaseOptions<T> & { default: T }): Validator<Exact<T>>;
export declare function json<T = unknown>(options: BaseOptions<T> & { devDefault: T }): Validator<Exact<T>>;
export declare function json<T = unknown>(
  options: BaseOptions<T> & NoFallback & { optional: boolean },
): Validator<Exact<T>, Exact<T> | undefined>;

/** Your own parser: return the value, or throw an `Error` whose message says what was expected. */
export declare function custom<T>(
  parse: (raw: string) => T,
  options: BaseOptions<T> & NoFallback & { optional: true },
): Validator<T, T | undefined>;
export declare function custom<T>(parse: (raw: string) => T, options?: BaseOptions<T> & { optional?: false }): Validator<T>;
export declare function custom<T>(parse: (raw: string) => T, options: BaseOptions<T> & { default: T }): Validator<T>;
export declare function custom<T>(parse: (raw: string) => T, options: BaseOptions<T> & { devDefault: T }): Validator<T>;
export declare function custom<T>(
  parse: (raw: string) => T,
  options: BaseOptions<T> & NoFallback & { optional: boolean },
): Validator<T, T | undefined>;

/** A schema: variable names mapped to validators. */
export type Schema = { readonly [key: string]: Validator<any, any> };

/** The frozen object `env()` returns for a schema. */
export type InferEnv<S extends Schema> = {
  readonly [K in keyof S]: S[K] extends { readonly [OUTPUT]?: () => infer Out } ? Out : never;
};

/** Options for `env()`. */
export interface EnvOptions {
  /**
   * Where to read variables from. Defaults to `process.env`, then
   * `Deno.env.toObject()`, then an empty object. Pass it explicitly on edge
   * runtimes (`env` of a Worker, `import.meta.env`, a parsed `.env`).
   * `NODE_ENV` is read from the same source for `devDefault`.
   */
  source?: { readonly [key: string]: unknown };
}

/** One missing or invalid variable. */
export interface Issue {
  /** The variable name. */
  key: string;
  /** Why it failed. */
  reason: 'missing' | 'invalid';
  /** What was expected. Never contains the value of a secret variable. */
  message: string;
  /** How to fix it, built from `description`, `example` and the validator. */
  hint: string;
  /** Whether the variable is marked secret. */
  secret: boolean;
  /** The raw value, only for invalid variables that are not secret. */
  received?: string;
}

/** Thrown by `env()` with every missing or invalid variable at once. */
export declare class EnvError extends Error {
  constructor(issues: Issue[]);
  readonly name: 'EnvError';
  /** Every problem found, in schema order. */
  readonly issues: Issue[];
}

/**
 * Reads, validates and parses every variable in `schema` and returns a
 * frozen object. `toString()`, `toJSON()` and `util.inspect` show secret
 * values as `[secret]`.
 *
 * @throws {EnvError} listing every missing or invalid variable.
 */
export declare function env<S extends Schema>(schema: S, options?: EnvOptions): InferEnv<S>;
