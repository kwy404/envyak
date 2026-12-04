<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
  <img alt="envyak: variáveis de ambiente tipadas, todos os erros de uma vez" src="../assets/banner-light.svg" width="100%">
</picture>

[English](../README.md) | **Português** | [Español](README.es.md) | [日本語](README.ja.md)

[![npm](https://img.shields.io/npm/v/envyak?color=f4a52c)](https://www.npmjs.com/package/envyak)
[![CI](https://github.com/kwy404/envyak/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/envyak/actions/workflows/ci.yml)
[![types](https://img.shields.io/badge/types-included-2756c5)](../index.d.ts)
[![dependencies](https://img.shields.io/badge/dependencies-0-1d7a4f)](../package.json)
[![size](https://img.shields.io/badge/min%2Bgzip-2.6%20kB-f4a52c)](#tamanho)
[![license](https://img.shields.io/badge/license-MIT-17203a)](../LICENSE)

**O envyak valida e converte variáveis de ambiente no Node.js, Bun, Deno e runtimes de borda, com tipos exatos de TypeScript e zero dependências.** Você descreve cada variável uma única vez; o envyak transforma as strings de `process.env` em números, booleanos, URLs, listas, JSON e datas de verdade, mostra todas as variáveis ausentes ou inválidas num único `EnvError` e nunca imprime o valor de um segredo.

[Site e playground ao vivo](https://kwy404.github.io/envyak/pt/)

## Instalação

```sh
npm i envyak
```

ESM e CommonJS, tipos incluídos, Node 18 ou mais novo. Bun e Deno (`npm:envyak`) funcionam sem ajustes.

## Início rápido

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

Quando algo está errado, a inicialização para com um único relatório cobrindo todas as variáveis (as mensagens da biblioteca são em inglês):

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

Lê cada chave do `schema` na fonte, converte o valor e devolve um objeto congelado, tipado a partir do schema. Se alguma variável estiver ausente ou inválida, lança um único `EnvError` com todas elas, na ordem do schema.

| Opção | Padrão | Significado |
| --- | --- | --- |
| `source` | `process.env`, depois `Deno.env.toObject()`, depois `{}` | De onde ler. Passe em Workers (bindings do `env`), no Vite (`import.meta.env`) ou com um `.env` já lido. O `NODE_ENV` é lido da mesma fonte. |

O resultado é congelado, assim como as listas e os valores JSON dentro dele. `toString()`, `toJSON()`, `util.inspect` (Node e Bun) e `Deno.inspect` mostram valores secretos como `[secret]`. Ler `config.API_KEY` entrega o valor real ao seu código.

### Validadores

| Validador | Aceita | Tipo |
| --- | --- | --- |
| `str(options?)` | qualquer string não vazia; `minLength`, `maxLength`, `pattern` | `string` |
| `num(options?)` | um número decimal finito; `min`, `max` | `number` |
| `int(options?)` | um inteiro seguro escrito em base 10; `min`, `max` | `number` |
| `port(options?)` | um inteiro de 1 a 65535 | `number` |
| `bool(options?)` | `true false 1 0 yes no on off`, sem diferenciar maiúsculas | `boolean` |
| `url(options?)` | uma URL absoluta, lida com `new URL`; `protocols` | `string` |
| `email(options?)` | um `@`, sem espaços, um ponto no domínio | `string` |
| `oneOf(choices, options?)` | uma das strings listadas | união das opções |
| `list(item, options?)` | itens separados por `separator` (`,` por padrão), cada um convertido por `item` | `readonly T[]` |
| `json<T>(options?)` | qualquer texto JSON, congelado em profundidade | `T` (`unknown` por padrão) |
| `date(options?)` | uma data ou data e hora ISO 8601 que exista no calendário | `Date` |
| `custom(parse, options?)` | o que `parse(raw)` retornar; lance um `Error` para recusar | o tipo de retorno |

### Opções comuns

Todo validador aceita:

| Opção | Efeito no tipo | Significado |
| --- | --- | --- |
| `default` | `T` | Usado quando a variável está ausente, em qualquer ambiente. |
| `devDefault` | `T` | Usado quando a variável está ausente e `NODE_ENV` não é `production`. Nesse caso vence o `default`. Em produção vale o `default`, e sem ele a variável é obrigatória. |
| `optional: true` | `T \| undefined` | Uma variável ausente vira `undefined` em vez de erro. |
| `description` | nenhum | Aparece na dica de correção. |
| `example` | nenhum | Aparece na dica de correção como `KEY=example`. |
| `secret: true` | nenhum | O valor nunca aparece em erros, issues, `toString`, `toJSON` nem na saída de inspect. |

### `EnvError`

`error.name` é `'EnvError'` e `error.issues` é um array de:

```ts
interface Issue {
  key: string;                    // o nome da variável
  reason: 'missing' | 'invalid';
  message: string;                // o que era esperado; nunca contém um valor secreto
  hint: string;                   // como corrigir
  secret: boolean;
  received?: string;              // o valor bruto, só quando inválido e não secreto
}
```

## Detalhes de comportamento

- **Vazio é ausente.** `PORT=` num arquivo `.env` é tratado como variável não definida, então o `default` entra. Se uma string vazia for um valor válido para você, use `str({ default: '' })`.
- **Números rígidos.** `num` e `int` recusam hexadecimal, octal, binário, `Infinity`, `NaN`, sublinhados e strings em branco. `int` também recusa valores acima de `Number.MAX_SAFE_INTEGER`.
- **Booleanos rígidos.** `bool` aceita exatamente `true false 1 0 yes no on off`, ignorando maiúsculas e espaços nas pontas. Qualquer outra coisa é erro, não `false`.
- **Datas seguem o ECMAScript.** Uma data sem hora como `2024-05-01` é meia-noite em UTC, uma data e hora sem deslocamento como `2024-05-01T12:00` é horário local, e `Z` ou um deslocamento é exato. É o [formato de data e hora do ECMAScript](https://tc39.es/ecma262/#sec-date-time-string-format). Datas impossíveis como `2024-02-30` são recusadas.
- **URLs usam o parser WHATWG** (`new URL`), descrito no [URL Standard](https://url.spec.whatwg.org/). `protocols` compara o esquema sem os dois pontos.
- **Email é uma checagem de sanidade**, não uma análise completa da RFC 5322: um `@`, sem espaços, parte local não vazia e um ponto no domínio.
- **Segredos são escondidos duas vezes.** O issue de um segredo não tem `received`, e se um parser customizado colocar o valor bruto na mensagem de erro, a mensagem é trocada por uma genérica.
- **Variáveis desconhecidas são ignoradas.** Só as chaves do schema são lidas e devolvidas.

## Desempenho

Leitura das mesmas 8 variáveis com cada biblioteca, mediana de 5 rodadas, quanto maior melhor. Node v24.16.0 no Windows 10 x64, um desktop modesto. Rode você mesmo com `npm run bench` (veja `bench/run.mjs`).

| Biblioteca | Versão | Leituras por segundo |
| --- | --- | ---: |
| verificações escritas à mão (referência) | | 1,166,400 |
| **envyak** | 0.1.0 | **560,800** |
| @t3-oss/env-core + zod | 0.13.11, zod 4.6.7 | 559,600 |
| envalid | 9.0.0 | 92,400 |
| znv + zod | 1.0.0, zod 4.6.7 | 44,000 |

As verificações escritas à mão são o teto: sem mensagens, sem máscara, sem reaproveitamento. Nesta máquina o envyak e o @t3-oss/env-core + zod trocam de posição de uma rodada para outra; considere os dois igualmente rápidos.

## Tamanho

Minificado e com gzip usando `bun build --minify`, num schema com quatro validadores (`port`, `bool`, `url`, `str`), para que o tree shaking valha igualmente para todas as bibliotecas. Rode `npm run size`.

| Biblioteca | min+gzip |
| --- | ---: |
| **envyak** | **1.8 kB** |
| envalid | 2.3 kB |
| @t3-oss/env-core + zod/mini | 4.5 kB |
| @t3-oss/env-core + zod | 93.2 kB |
| znv + zod | 94.3 kB |

A entrada completa do envyak tem 5.1 kB minificada e 2.6 kB com gzip.

## Compatibilidade

- Node.js 18 ou mais novo, ESM (`import`) e CommonJS (`require`).
- Bun, testado na CI.
- Deno 2 via `npm:envyak`, testado na CI.
- Runtimes de borda como Cloudflare Workers: passe os bindings como `source`.
- Navegadores e bundlers: nenhum módulo nativo do Node é importado, e `sideEffects` é `false`.
- Os tipos de TypeScript vêm no pacote e são testados com `tsc` na CI.

## Por que não outra biblioteca?

As três abaixo são boas ferramentas. Estes fatos foram conferidos nos pacotes publicados (envalid 9.0.0, @t3-oss/env-core 0.13.11, znv 1.0.0 com zod 4.6.7):

- **envalid** não tem dependências e também mostra todos os erros. O reporter padrão imprime os problemas e chama `process.exit(1)` em vez de lançar um erro, as mensagens incluem o valor recusado e não há opção para mascarar segredos. O proxy estrito, que lança erro ao ler uma chave desconhecida, é um recurso que o envyak não tem.
- **@t3-oss/env-core** funciona com qualquer biblioteca Standard Schema (zod, valibot, arktype) e tem uma separação entre cliente e servidor feita para frameworks, que o envyak não tem. Quando falha, registra os problemas com `console.error` e lança `Invalid environment variables`. A biblioteca de schema fica por sua conta, e ela é a maior parte do tamanho.
- **znv** oferece todo o poder dos schemas do zod. Precisa do zod como peer, e a mensagem que lança lista os valores recebidos, inclusive os secretos.

Escolha o envyak se quiser tipos exatos sem biblioteca de schema, um único erro com dicas de correção e segredos fora dos logs.

## Perguntas frequentes

**O envyak carrega o meu arquivo `.env`?**
Não. Use `node --env-file=.env`, deixe o Bun ou o Deno lerem o arquivo, ou use o carregador que preferir. O envyak valida o que estiver na fonte.

**Dá para usar schemas do zod ou do valibot?**
Envolva com custom: `custom((raw) => schema.parse(raw))`. Se o projeto inteiro já usa zod, o @t3-oss/env-core ou o znv talvez sirvam melhor.

**Por que o resultado é congelado?**
A configuração não deveria mudar depois que a aplicação sobe. Congelar transforma uma escrita acidental em `TypeError` no modo estrito, e os tipos marcam todas as propriedades como `readonly`.

**Posso reaproveitar um schema?**
Sim. Um schema é um objeto simples de validadores; chame `env(schema, { source })` quantas vezes quiser.

## Site

A página em `docs/` é gerada por `scripts/build-site.mjs`, que embute o `src/index.js` real para que o playground rode o código publicado. Ela existe em inglês, português, espanhol e japonês. Feito com [Monsoon](https://github.com/kwy404/monsoon), [Voodoo.js](https://github.com/kwy404/Voodoo.js) e [glyphfox](https://github.com/kwy404/glyphfox).

## Licença

[MIT](../LICENSE), 2026 Alexandre Kohler.
