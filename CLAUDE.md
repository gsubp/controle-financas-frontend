# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Site do Controle de Finanças (projeto pessoal): login/cadastro, lançamentos de receitas e despesas e dashboard do mês.
Next.js **16.4** exportado como site estático (`output: 'export'` → `out/`), React 19, Tailwind 4, `@supabase/supabase-js`.
Não há servidor: o navegador usa o Supabase Auth e a Data API do Supabase direto, com a chave publishable. A garantia
de isolamento entre usuários é o **banco** (RLS + permissões por coluna + constraints), no repo
[controle-financas](https://github.com/gsubp/controle-financas), que também guarda o design
(`docs/superpowers/specs/2026-12-03-supabase-estatico-design.md`). Plano deste repo: `docs/superpowers/plans/`.

**Next 16 tem mudanças incompatíveis com versões anteriores** (ver `AGENTS.md`, regenerado pelo `next dev`): consulte
`node_modules/next/dist/docs/` antes de usar uma API do Next. Em export estático não existem Route Handlers, Server
Actions, `proxy.ts`, `cookies()` nem rotas dinâmicas sem `generateStaticParams` — por isso a edição é
`/lancamentos/editar?id=`.

## Comandos

Node **22.12** (`.nvmrc`): rode `nvm use` antes de `npm`/`npx`.

```bash
npm run dev                                # usa .env.local (o único projeto Supabase, o de produção)
npm test                                   # Vitest (src/lib); vitest.config.ts injeta env falsa para o createClient
npx vitest run src/lib/resumo.test.ts      # um arquivo
npm run lint
npm run build                              # out/ (lê .env.local)
npx wrangler@4.170.0 dev                   # serve out/ como a Cloudflare serve
npx wrangler@4.170.0 deploy                # publica à mão (wrangler.jsonc só com assets: nenhum código roda no Worker)
```

Variáveis locais só no `.env.local` (fora do git; modelo em `.env.example`): URL e chave publishable de produção, sem
`NEXT_PUBLIC_SENTRY_DSN` para o dev não mandar erros ao Sentry. Não crie `.env.development.local` nem
`.env.production.local`: o Next lê esses antes do `.env.local` (no dev e no build) e um valor velho lá ganharia.

Publicação normal é automática: push na `main` roda `.github/workflows/deploy.yml` (secret `CLOUDFLARE_API_TOKEN`;
variables `CLOUDFLARE_ACCOUNT_ID`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` de produção
e `NEXT_PUBLIC_SENTRY_DSN`; secret `SENTRY_AUTH_TOKEN` para os source maps).

Não há testes de tela: fluxos são conferidos no navegador, inclusive em 390 px. **Não há projeto dev do Supabase**
(a conta grátis tem 2 projetos e o outro é do lista-compras): confira contra produção só com contas de teste
**`@teste.dev`**, apagadas no fim (no repo do banco), nunca com a conta real do usuário. Para conferir o site estático,
`npm run build` e `npx wrangler@4.170.0 dev`. As portas 3000/3333 podem estar ocupadas por outros projetos do usuário: use outra porta.

## Arquitetura e convenções que atravessam arquivos

- **Sessão** (`src/lib/useSessao.ts`): `getSession` + `onAuthStateChange` do supabase-js (sessão no navegador, renovação
  automática, logout em outra aba propaga). O layout `(app)` só renderiza com sessão e manda para `/login` sem ela; o
  layout `(auth)` manda logado para `/`. Isso é navegação — segurança é o RLS.
- **Tudo da área logada renderiza só no cliente** (o layout devolve `null` sem sessão, inclusive no build). Por isso
  `hoje()`/`mesOuAtual()` rodam no navegador; nunca os chame no topo de módulo. Quem usa `useSearchParams` fica dentro de
  `<Suspense>`; os `page.tsx` continuam server components só para exportar `metadata`.
- **Dados** (`src/lib/dados.ts`): toda leitura/escrita passa por aqui. Nunca envie `usuarioId` (o banco preenche pelo
  token e recusa a coluna). A Data API devolve no máximo 1000 linhas por requisição: listas usam `buscarTodas` (pagina).
  Erros do Supabase viram `ErroDados` com mensagem em português (`src/lib/erros.ts`), que traduz os **nomes das
  constraints** do banco — renomear uma constraint lá quebra a mensagem aqui.
- **Resumo** (`src/lib/resumo.ts`): `montarResumo` é função pura (porte da API v1, mesmos testes); `carregarResumo`
  busca a janela de 6 meses e, em paralelo, o saldo de tudo antes do mês (`rpc('saldo_antes')`, função do banco), e
  chama ela. O cartão "Saldo" mostra saldo anterior + resultado do mês; os demais números são só do mês.
- **Formulário de lançamento** envia por `onSubmit` (sem `<form action>`, que no React 19 reinicia o form e fazia o
  `<select>` de categoria voltar ao padrão) e barra clique duplo com `useRef`.
- **Contrato espelhado do banco**: `Lancamento`, `Resumo` e `CATEGORIAS` (`src/lib/tipos.ts`) usam os mesmos nomes de
  colunas (camelCase) e os mesmos textos de categoria (com acento, NFC) do banco.
- **Dinheiro e datas**: centavos inteiros; `parseValor` converte o texto em pt-BR. Datas `YYYY-MM-DD` são formatadas
  manipulando a string — nunca `new Date('YYYY-MM-DD')` para exibir. `?mes=` aceita 1900–2099 (mesma faixa do banco).
- **Erros (Sentry)**: `src/instrumentation-client.ts` inicia o `@sentry/browser` com `NEXT_PUBLIC_SENTRY_DSN`; sem DSN
  (testes) não envia nada. Só erros — sem replay/tracing (dados financeiros na tela) e com
  `dataCollection.userInfo: false` (sem IP nem localização; `sendDefaultPii` não vale mais no SDK 11); o projeto no
  Sentry (`guilherme-6w/controle-financas`) também não guarda IP. Só o deploy define `environment=production` e
  `release=<commit>`; dev e builds locais chegam como `development`. Erros pegos por `error.tsx` não chegam ao handler
  global: lá se chama `Sentry.captureException`. O build gera `.map` (`productionBrowserSourceMaps`); o deploy injeta
  debug IDs, envia ao Sentry com `SENTRY_AUTH_TOKEN` e apaga os `.map` antes de publicar.
- **Visual**: tokens do canvas em `@theme` (`src/app/globals.css`); Inter e Space Grotesk; gráfico em CSS puro
  (`src/app/(app)/_dashboard/`). Sem bibliotecas de gráfico, formulário ou estado. Cópia em português; alvos ≥ 44 px.

## Versionamento

Git flow (`main` = produção, `develop` = integração, prefixos `feature/`, `bugfix/`, `release/`, `hotfix/`, tags `v*`).
Cada mudança num branch do git flow com PR para `develop` (hotfix: para `main`) via `gh`, descrição em português
(O que foi feito / Por quê / Como testar). Commits em português `tipo: descrição`. Remote via SSH.
