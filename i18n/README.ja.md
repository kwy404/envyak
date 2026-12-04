<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
  <img alt="envyak: 型付きの環境変数、エラーはまとめて一度に" src="../assets/banner-light.svg" width="100%">
</picture>

[English](../README.md) | [Português](README.pt.md) | [Español](README.es.md) | **日本語**

[![npm](https://img.shields.io/npm/v/envyak?color=f4a52c)](https://www.npmjs.com/package/envyak)
[![CI](https://github.com/kwy404/envyak/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/envyak/actions/workflows/ci.yml)
[![types](https://img.shields.io/badge/types-included-2756c5)](../index.d.ts)
[![dependencies](https://img.shields.io/badge/dependencies-0-1d7a4f)](../package.json)
[![size](https://img.shields.io/badge/min%2Bgzip-2.6%20kB-f4a52c)](#サイズ)
[![license](https://img.shields.io/badge/license-MIT-17203a)](../LICENSE)

**envyak は Node.js、Bun、Deno、エッジランタイムで環境変数を検証して変換するライブラリです。TypeScript の型を正確に推論し、依存パッケージはありません。** 変数を一度記述するだけで、`process.env` の文字列を本物の数値、真偽値、URL、リスト、JSON、日付に変換します。欠けている変数や不正な変数はひとつの `EnvError` にまとめて報告し、シークレットの値を表示することはありません。

[Web サイトとライブプレイグラウンド](https://kwy404.github.io/envyak/ja/)

## インストール

```sh
npm i envyak
```

ESM と CommonJS に対応し、型定義を同梱しています。Node 18 以降が必要です。Bun と Deno (`npm:envyak`) ではそのまま動きます。

## クイックスタート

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

問題があると、起動時にすべての変数をまとめたレポートで止まります (ライブラリのメッセージは英語です)。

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

`schema` のキーをすべてソースから読み取って変換し、スキーマから型付けされた凍結オブジェクトを返します。欠けている変数や不正な変数があれば、スキーマの順にすべてを並べたひとつの `EnvError` を投げます。

| オプション | デフォルト | 意味 |
| --- | --- | --- |
| `source` | `process.env`、次に `Deno.env.toObject()`、最後に `{}` | 読み取り元です。Workers (`env` のバインディング)、Vite (`import.meta.env`)、読み込み済みの `.env` などを渡せます。`NODE_ENV` も同じソースから読みます。 |

結果は凍結され、中のリストや JSON の値も凍結されます。`toString()`、`toJSON()`、`util.inspect` (Node と Bun)、`Deno.inspect` ではシークレットが `[secret]` と表示されます。`config.API_KEY` を読めば、コードには本当の値が渡ります。

### バリデーター

| バリデーター | 受け付ける値 | 型 |
| --- | --- | --- |
| `str(options?)` | 空でない任意の文字列。`minLength`、`maxLength`、`pattern` | `string` |
| `num(options?)` | 有限の 10 進数。`min`、`max` | `number` |
| `int(options?)` | 10 進数で書かれた安全な整数。`min`、`max` | `number` |
| `port(options?)` | 1 から 65535 までの整数 | `number` |
| `bool(options?)` | `true false 1 0 yes no on off`、大文字小文字は区別しない | `boolean` |
| `url(options?)` | `new URL` で解釈できる絶対 URL。`protocols` | `string` |
| `email(options?)` | `@` がひとつ、空白なし、ドメインにドットがある | `string` |
| `oneOf(choices, options?)` | 列挙した文字列のどれか | 選択肢のユニオン |
| `list(item, options?)` | `separator` (デフォルトは `,`) で区切った項目。それぞれを `item` で変換 | `readonly T[]` |
| `json<T>(options?)` | 任意の JSON テキスト。深く凍結 | `T` (デフォルトは `unknown`) |
| `date(options?)` | 暦の上に実在する ISO 8601 の日付または日時 | `Date` |
| `custom(parse, options?)` | `parse(raw)` が返すもの。拒否するときは `Error` を投げる | 戻り値の型 |

### 共通オプション

すべてのバリデーターが次のオプションを受け付けます。

| オプション | 型への影響 | 意味 |
| --- | --- | --- |
| `default` | `T` | 変数が欠けているとき、どの環境でも使われます。 |
| `devDefault` | `T` | 変数が欠けていて `NODE_ENV` が `production` でないときに使われ、`default` より優先されます。本番では `default` が使われ、それもなければ必須になります。 |
| `optional: true` | `T \| undefined` | 欠けている変数はエラーではなく `undefined` になります。 |
| `description` | なし | 直し方のヒントに表示されます。 |
| `example` | なし | 直し方のヒントに `KEY=example` の形で表示されます。 |
| `secret: true` | なし | 値はエラー、issues、`toString`、`toJSON`、inspect の出力に一切現れません。 |

### `EnvError`

`error.name` は `'EnvError'` で、`error.issues` は次の配列です。

```ts
interface Issue {
  key: string;                    // 変数名
  reason: 'missing' | 'invalid';
  message: string;                // 期待した内容。シークレットの値は含まない
  hint: string;                   // 直し方
  secret: boolean;
  received?: string;              // 生の値。不正でシークレットでないときだけ
}
```

## 動作の詳細

- **空は未設定と同じです。** `.env` ファイルの `PORT=` は未設定として扱われ、`default` が使われます。空文字列を正しい値にしたいときは `str({ default: '' })` を使ってください。
- **数値は厳格です。** `num` と `int` は 16 進数、8 進数、2 進数、`Infinity`、`NaN`、アンダースコア、空白だけの文字列を拒否します。`int` は `Number.MAX_SAFE_INTEGER` を超える値も拒否します。
- **真偽値も厳格です。** `bool` が受け付けるのは `true false 1 0 yes no on off` だけで、大文字小文字と前後の空白は無視します。それ以外は `false` ではなくエラーになります。
- **日付は ECMAScript に従います。** `2024-05-01` のような日付だけの値は UTC の午前 0 時、`2024-05-01T12:00` のようにオフセットのない日時はローカル時刻、`Z` やオフセットがあればその時刻そのものです。これは [ECMAScript の日時文字列フォーマット](https://tc39.es/ecma262/#sec-date-time-string-format) と同じです。`2024-02-30` のような存在しない日付は拒否します。
- **URL は WHATWG のパーサー** (`new URL`) で解釈します。仕様は [URL Standard](https://url.spec.whatwg.org/) にあります。`protocols` はコロンを除いたスキームと比較します。
- **メールアドレスは簡易チェックです。** RFC 5322 の完全な解析ではなく、`@` がひとつ、空白なし、空でないローカル部、ドメインのドットを確認します。
- **シークレットは二重に隠します。** シークレットの issue には `received` がなく、独自パーサーがエラーメッセージに生の値を入れた場合はメッセージを汎用のものに置き換えます。
- **未知の変数は無視します。** 読み取って返すのはスキーマにあるキーだけです。

## ベンチマーク

同じ 8 個の変数を各ライブラリで読み取り、5 回の計測の中央値を取りました。大きいほど速い。計測環境は Windows 10 x64 上の Node v24.16.0、ごく普通のデスクトップです。`npm run bench` で自分でも実行できます (`bench/run.mjs` を参照)。

| ライブラリ | バージョン | 1 秒あたりの読み取り回数 |
| --- | --- | ---: |
| 手書きのチェック (基準) | | 1,166,400 |
| **envyak** | 0.1.0 | **560,800** |
| @t3-oss/env-core + zod | 0.13.11, zod 4.6.7 | 559,600 |
| envalid | 9.0.0 | 92,400 |
| znv + zod | 1.0.0, zod 4.6.7 | 44,000 |

手書きのチェックは上限の目安です。メッセージもマスクも再利用もありません。このマシンでは envyak と @t3-oss/env-core + zod の順位は計測ごとに入れ替わるので、同程度の速さと考えてください。

## サイズ

`bun build --minify` で minify と gzip をかけたサイズです。4 つのバリデーター (`port`、`bool`、`url`、`str`) を使うスキーマで計測したので、ツリーシェイキングはどのライブラリにも同じように効きます。`npm run size` で計測できます。

| ライブラリ | min+gzip |
| --- | ---: |
| **envyak** | **1.8 kB** |
| envalid | 2.3 kB |
| @t3-oss/env-core + zod/mini | 4.5 kB |
| @t3-oss/env-core + zod | 93.2 kB |
| znv + zod | 94.3 kB |

envyak のエントリー全体は minify 後 5.1 kB、gzip 後 2.6 kB です。

## 互換性

- Node.js 18 以降。ESM (`import`) と CommonJS (`require`)。
- Bun。CI でテストしています。
- Deno 2 (`npm:envyak` 経由)。CI でテストしています。
- Cloudflare Workers などのエッジランタイム。バインディングを `source` に渡してください。
- ブラウザとバンドラー。Node の組み込みモジュールは読み込まず、`sideEffects` は `false` です。
- TypeScript の型定義はパッケージに含まれ、CI で `tsc` を使ってテストしています。

## ほかのライブラリではだめなのか

次の 3 つはどれも良いツールです。以下の内容は公開されているパッケージ (envalid 9.0.0、@t3-oss/env-core 0.13.11、znv 1.0.0 と zod 4.6.7) で確認しました。

- **envalid** は依存がなく、すべてのエラーを報告します。標準のレポーターは問題を表示したあと、例外を投げずに `process.exit(1)` を呼びます。エラーメッセージには拒否した値が含まれ、シークレットを隠すオプションはありません。未知のキーを読むと例外を投げる厳格なプロキシは、envyak にはない機能です。
- **@t3-oss/env-core** は Standard Schema に対応した任意のライブラリ (zod、valibot、arktype) と組み合わせて使え、フレームワーク向けのクライアントとサーバーの分離があります。これは envyak にはありません。失敗すると `console.error` で問題をログに出してから `Invalid environment variables` を投げます。スキーマライブラリは自分で用意する必要があり、サイズの大半はそれが占めます。
- **znv** は zod スキーマの表現力をそのまま使えます。zod を peer として必要とし、投げるメッセージには受け取った値が並び、シークレットも含まれます。

スキーマライブラリなしで正確な型がほしい、直し方つきのエラーをひとつにまとめたい、シークレットをログに出したくない、という場合は envyak を選んでください。

## よくある質問

**envyak は `.env` ファイルを読み込みますか?**
いいえ。`node --env-file=.env` を使うか、Bun や Deno に読ませるか、好きなローダーを使ってください。envyak はソースに入っている値を検証します。

**zod や valibot のスキーマは使えますか?**
custom で包んでください: `custom((raw) => schema.parse(raw))`。すべてを zod で組んでいるなら、@t3-oss/env-core や znv のほうが合うかもしれません。

**結果が凍結されているのはなぜですか?**
設定は起動後に変わるべきではありません。凍結しておけば、うっかり書き込んだときに strict モードで `TypeError` になり、型でもすべてのプロパティが `readonly` になります。

**スキーマは使い回せますか?**
はい。スキーマはバリデーターを並べただけのオブジェクトなので、`env(schema, { source })` を何度でも呼べます。

## Web サイト

`docs/` のページは `scripts/build-site.mjs` で生成しています。本物の `src/index.js` を埋め込んでいるので、プレイグラウンドは公開中のコードをそのまま実行します。英語、ポルトガル語、スペイン語、日本語で読めます。[Monsoon](https://github.com/kwy404/monsoon)、[Voodoo.js](https://github.com/kwy404/Voodoo.js)、[glyphfox](https://github.com/kwy404/glyphfox) で作られています。

## ライセンス

[MIT](../LICENSE)、2026 Alexandre Kohler。
