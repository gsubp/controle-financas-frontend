# Front estático com Supabase — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar o front Next em site estático que faz login pelo Supabase Auth e lê/grava lançamentos direto no Supabase, mantendo telas e visual da v1, e publicá-lo na Cloudflare.

**Architecture:** `output: 'export'` gera `out/`; páginas viram componentes de cliente que usam `supabase-js` (sessão no navegador). Isolamento por usuário é do banco (RLS). Publicação como arquivos estáticos (Workers static assets, sem código no Worker).

**Tech Stack:** Node 22.12, Next 16.4, React 19, `@supabase/supabase-js` 2.x, Tailwind 4, Vitest 5, wrangler 4.170.0.

**Spec:** `../controle-financas/docs/superpowers/specs/2026-12-03-supabase-estatico-design.md`. Depende do plano do banco
(`../controle-financas/docs/superpowers/plans/2026-12-03-banco-supabase.md`, Tasks 1–2) ter aplicado o esquema no projeto dev.

## Global Constraints

- `nvm use` (Node 22.12.0) antes de `npm`/`npx`. Única dependência nova: `@supabase/supabase-js@^2.120.0`. wrangler só via `npx wrangler@4.170.0`.
- Nenhum código de servidor ao fim: sem Route Handlers, Server Actions, `proxy.ts`, `cookies()`; `output: 'export'`.
- Variáveis exatas: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, em `.env.development.local` (projeto
  dev) e `.env.production.local` (produção), fora do git. Nunca a chave `sb_secret_...`.
- `hoje()`, `mesAtual()` e `mesOuAtual()` só são chamados durante a renderização/efeitos no navegador — nunca no topo de módulo.
- Colunas (`id, tipo, descricao, categoria, valorCentavos, data, criadoEm`) e textos das categorias exatamente como no banco.
- Mensagens (exatas): auth — `E-mail ou senha inválidos`, `E-mail já cadastrado`, `A senha deve ter pelo menos 8 caracteres`,
  `Muitas tentativas. Aguarde um pouco e tente de novo.`, `Não foi possível concluir. Tente de novo.`; banco —
  `Categoria inválida para o tipo`, `O valor deve estar entre R$ 0,01 e R$ 20.000.000,00`, `Data inválida (use AAAA-MM-DD)`,
  `Informe a descrição (até 120 caracteres)`, `Sessão expirada, entre de novo`, `Lançamento não encontrado`,
  `Não foi possível salvar. Tente de novo.`
- Visual, tokens, 390 px sem rolagem horizontal e alvos ≥ 44 px como na v1.
- Verificação manual só no projeto Supabase **dev**; em produção só conferências de leitura.
- Git flow: as Tasks 1–4 numa única feature `front-estatico` (o app só fica coerente no fim), um commit por passo de
  commit, PR único para `develop` ao fim da Task 4. Commits `tipo: descrição` com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- Sessão encerrada em outra aba ou renovação do token falhando no meio do uso → a tela vai para `/login`, sem ficar
  carregando para sempre nem entrar em ciclo (Task 1).
- `/lancamentos/editar?id=` com id de outro usuário, inexistente ou malformado → `Lançamento não encontrado` (Task 2).
- Mais de 1.000 lançamentos na janela do resumo ou na lista → nada cortado (Task 2, teste de `buscarTodas`).
- Build estático congelando a data → o "novo lançamento" abre com a data de hoje no momento do uso, não do build (Task 4).
- Clique duplo em Salvar → um lançamento só (Task 2).

---

### Task 1: Supabase Auth e proteção das rotas

**Files:**
- Create: `src/lib/supabase.ts`, `src/lib/erros.ts`, `src/lib/erros.test.ts`, `src/lib/useSessao.ts`
- Modify: `package.json`, `.env.example`, `src/lib/tipos.ts`, `src/app/(auth)/layout.tsx`, `src/app/(auth)/FormAuth.tsx`,
  `src/app/(app)/layout.tsx`, `src/app/(app)/Cabecalho.tsx`
- Delete: `src/app/(auth)/actions.ts`

**Interfaces:**
- Produces: `supabase: SupabaseClient` (`src/lib/supabase.ts`, `createClient(URL, PUBLISHABLE_KEY)`);
  `mensagemErroAuth(erro: { code?: string } | null): string`; `mensagemErroBanco(erro: { code?: string; message?: string } | null): string`;
  `class ErroDados extends Error` (mensagem já traduzida) — todos em `src/lib/erros.ts`;
  `useSessao(): { usuario: Usuario | null; carregando: boolean }` (`src/lib/useSessao.ts`, `getSession` + `onAuthStateChange`;
  `Usuario = { id; nome: user_metadata.nome ?? email; email }`); `Lancamento` ganha `criadoEm: string`; `EstadoForm` sai de `tipos.ts`.

- [ ] **Step 1:** `git flow feature start front-estatico`; `npm i @supabase/supabase-js@^2.120.0`; `.env.example` com as duas
  variáveis; `.env.development.local` com a URL e a chave publishable do projeto dev (pedir ao usuário se não houver).

- [ ] **Step 2: Testes de `erros.ts` (falhando)**:
  - `mensagemErroAuth`: `invalid_credentials` → `E-mail ou senha inválidos`; `user_already_exists` e `email_exists` →
    `E-mail já cadastrado`; `weak_password` → `A senha deve ter pelo menos 8 caracteres`; `over_request_rate_limit` →
    `Muitas tentativas. Aguarde um pouco e tente de novo.`; `null`/outro → `Não foi possível concluir. Tente de novo.`
  - `mensagemErroBanco`: `{code:'23514', message:'new row ... violates check constraint "categoria_do_tipo"'}` →
    `Categoria inválida para o tipo`; idem `valor_faixa`, `data_faixa`, `descricao_tamanho` → as mensagens das Global
    Constraints; `42501` e `PGRST301` → `Sessão expirada, entre de novo`; outro → `Não foi possível salvar. Tente de novo.`

- [ ] **Step 3:** `npm test` → FAIL; implementar `erros.ts`; `npm test` → PASS. Commit `feat: tradução dos erros do Supabase`.

- [ ] **Step 4: Telas de entrada** — `FormAuth` envia por `onSubmit`: `signInWithPassword` ou `signUp({ email, password,
  options: { data: { nome } } })`; sucesso → `router.replace('/')`; erro → `mensagemErroAuth`; botão desabilitado
  durante o envio (textos `Entrando…`/`Criando conta…` mantidos). `(auth)/layout.tsx`: com sessão → `router.replace('/')`.
  Apagar `(auth)/actions.ts`.

- [ ] **Step 5: Área logada** — `(app)/layout.tsx` (cliente): `useSessao`; carregando → nada além do fundo; sem usuário →
  `router.replace('/login')`; com usuário → `Cabecalho nome={usuario.nome}` + conteúdo. `Cabecalho`: "Sair" vira
  `<button>` que chama `supabase.auth.signOut()` e `router.replace('/login')`. (As páginas de dados ainda usam a API
  antiga até a Task 2 — esperado dentro da feature.)

- [ ] **Step 6: Verificar no projeto dev** (`npm run dev` + Playwright): cadastro novo → `/` com o nome; Sair → `/login`;
  `/` sem sessão → `/login`; senha errada → `E-mail ou senha inválidos` com e-mail mantido; e-mail repetido →
  `E-mail já cadastrado`; **sessão encerrada em outra aba** (`signOut` numa segunda aba) → a primeira vai para `/login`
  na próxima interação. `npm test && npm run lint` verdes. Commit `feat: login e cadastro pelo Supabase Auth`.

---

### Task 2: Dados dos lançamentos

**Files:**
- Create: `src/lib/dados.ts`, `src/lib/dados.test.ts`, `src/app/(app)/lancamentos/editar/page.tsx`
- Modify: `src/app/(app)/lancamentos/page.tsx`, `ListaLancamentos.tsx`, `FormLancamento.tsx`, `novo/page.tsx`
- Delete: `src/app/(app)/lancamentos/actions.ts`, `src/app/(app)/lancamentos/[id]/`

**Interfaces:**
- Consumes: `supabase`, `ErroDados`, `mensagemErroBanco`, `somarMeses`, `mesOuAtual`, `hoje`.
- Produces (`src/lib/dados.ts`): `type NovoLancamento = Pick<Lancamento, 'tipo' | 'descricao' | 'categoria' | 'valorCentavos' | 'data'>`;
  `buscarTodas<T>(pagina: (de: number, ate: number) => Promise<T[]>, tamanho = 1000): Promise<T[]>`;
  `listarLancamentos(mes: string): Promise<Lancamento[]>` (`data >= mes-01` e `< somarMeses(mes,1)-01`, ordem `data` desc,
  `criadoEm` desc, via `buscarTodas`); `buscarLancamento(id: string): Promise<Lancamento | null>` (`null` se `id` não for
  UUID ou não vier linha); `salvarLancamento(dados: NovoLancamento, id?: string): Promise<void>` (insert, ou update
  `.eq('id', id).select('id')` — nenhuma linha → `ErroDados('Lançamento não encontrado')`);
  `excluirLancamento(id: string): Promise<void>`. Erros do Supabase → `throw new ErroDados(mensagemErroBanco(erro))`.
  Nenhuma função envia `usuarioId`.

- [ ] **Step 1: Teste de `buscarTodas` (falhando)** — página falsa sobre um array: 2500 itens → 3 chamadas
  `(0,999)`, `(1000,1999)`, `(2000,2999)` e 2500 itens; exatamente 1000 → 2 chamadas; 0 → 1 chamada e `[]`.
- [ ] **Step 2:** `npm test` → FAIL; implementar `dados.ts`; PASS. Commit `feat: acesso aos lançamentos pelo Supabase`.
- [ ] **Step 3: Telas** — lista, novo e editar como componentes de cliente: `useSearchParams` dentro de `<Suspense>`,
  carregam ao abrir e ao trocar `?mes=`, mostram carregando/erro. Editar em **`/lancamentos/editar?id=`** (link do lápis
  na lista aponta para lá); `null` → `Lançamento não encontrado` + link para a lista. `FormLancamento` mantém o envio por
  `onSubmit`, chama `salvarLancamento` e vai para `/lancamentos?mes=<mês da data>`; `hoje` vem de `hoje()` no estado
  inicial do componente. Excluir: `confirm()` → `excluirLancamento` → recarrega a lista. Apagar `actions.ts` e `[id]/`.
- [ ] **Step 4: Verificar no projeto dev** (Playwright) o roteiro da v1: mês vazio; criar despesa `412,30` em 23/11 e
  receita `8.500,00` em 05/11 → totais `R$ 8.500,00` / `R$ 412,30` / `R$ 8.087,70`; filtros; valor `abc` → erro sem
  perder campos nem categoria; editar data para 02/12 → cai em dezembro; excluir cancelando/aceitando; **clique duplo em
  Salvar → um lançamento**; `editar?id=` com id de outro usuário (criar um segundo usuário dev), com id inexistente e
  com `id=abc` → `Lançamento não encontrado`; 390 px. Commit `feat: telas de lançamentos no Supabase`.

---

### Task 3: Resumo e dashboard

**Files:**
- Create: `src/lib/resumo.ts`, `src/lib/resumo.test.ts`
- Modify: `src/lib/dados.ts`, `src/app/(app)/page.tsx`

**Interfaces:**
- Consumes: `buscarTodas`, `somarMeses`, `Lancamento`, `Resumo`.
- Produces: `montarResumo(mes: string, lancamentos: Lancamento[]): Resumo` (porte da função da API v1, mesmo
  contrato, datas como string `YYYY-MM-DD` e `criadoEm` ISO); `carregarResumo(mes: string): Promise<Resumo>` em
  `dados.ts` (janela `data >= somarMeses(mes,-5)-01` e `< somarMeses(mes,1)-01` via `buscarTodas` → `montarResumo`).

- [ ] **Step 1: Testes (falhando)** — os mesmos casos do teste da v1 (`controle-financas`, tag `v1.0.1`,
  `src/resumo/montar-resumo.spec.ts`): números do canvas (1044237 / 595285 / 448952, taxa 43, variação 3.4 / -13.8 /
  40.5, `porCategoria` com Moradia 302000/50.7 … Lazer 11990/2, 6 recentes começando por Supermercado 23/11), mês vazio
  (tudo zero/`null`), saldo anterior negativo (`variacao.saldo` = 150), virada de ano (`2026-02` → histórico começa em
  `2025-09`), lançamentos fora da janela ignorados.
- [ ] **Step 2:** `npm test` → FAIL; portar `montarResumo` e escrever `carregarResumo`; PASS. Commit `feat: resumo do mês calculado no navegador`.
- [ ] **Step 3: Dashboard** — `(app)/page.tsx` cliente (`<Suspense>` + `useSearchParams`), `carregarResumo(mes)`, mesmos
  componentes de `_dashboard/`.
- [ ] **Step 4: Verificar no projeto dev** — script de uso único no scratchpad (supabase-js com um usuário dev novo)
  grava os 17 lançamentos de novembro do canvas e os pares de jun–out; `/?mes=2026-11` mostra `R$ 4.489,52`,
  `R$ 10.442,37`, `R$ 5.952,85`, `43,0%`, `+40,5%`, `+3,4%`, `−13,8%`, Moradia `50,7%`; dezembro vazio com o aviso;
  390 px. Commit `feat: dashboard lendo do Supabase`.

---

### Task 4: Build estático, limpeza e PR

**Files:**
- Delete: `src/lib/api.ts`, `src/lib/sessao.ts`, `src/proxy.ts`, `src/app/sair/`
- Create: `wrangler.jsonc`
- Modify: `next.config.ts`, `src/app/(app)/Cabecalho.tsx`, `README.md`, `CLAUDE.md`

- [ ] **Step 1:** Apagar os arquivos; `next.config.ts` com `output: 'export'`, `trailingSlash: true`,
  `images: { unoptimized: true }` (mantendo a regra do Tailwind no turbopack). `Cabecalho`: comparar rotas sem a barra
  final (`/lancamentos/` conta como `/lancamentos`).
- [ ] **Step 2:** `wrangler.jsonc` = `{ "name": "controle-financas", "compatibility_date": "2025-12-01",
  "assets": { "directory": "./out", "not_found_handling": "404-page" } }` (sem `main`).
- [ ] **Step 3: Conferências do build** — `npm run build` gera `out/` com `index.html`, `login/index.html`,
  `cadastro/index.html`, `lancamentos/index.html`, `lancamentos/novo/index.html`, `lancamentos/editar/index.html`,
  `404.html`. `grep -rn "sb_secret" out/` vazio. Nenhuma chamada a `hoje(`/`mesAtual(`/`mesOuAtual(` no topo de módulo
  (`grep -rn` nos `src/`, conferindo que todas estão dentro de componentes/efeitos).
- [ ] **Step 4: Verificar o site estático** — build com as variáveis do dev, `npx wrangler@4.170.0 dev` servindo `out/`
  e Playwright: login, lista, novo (data padrão = hoje), editar, excluir, dashboard, Sair, `/rota-inexistente` → 404 em
  português, 390 px.
- [ ] **Step 5: Docs** — `README.md` e `CLAUDE.md` descrevem o novo modelo (site estático, Supabase direto, RLS como
  garantia, variáveis, `npm run build` → `out/`, publicação com wrangler, projeto dev vs produção) e removem o que era
  da v1 (cookie, `api.ts`, proxy, Server Actions). Commit `docs: front estático com Supabase`.
- [ ] **Step 6:** `npm test && npm run lint && npm run build` verdes; push; PR `[FEATURE] - Front estático com Supabase`;
  revisão; merge.

---

### Task 5: Publicação e release 2.0.0

Pré-requisitos do usuário: `npx wrangler login` feito no terminal dele; chave publishable de produção.

- [ ] **Step 1:** `git flow release start 2.0.0`; `npm version 2.0.0 --no-git-tag-version`; commit `chore: versão 2.0.0`.
- [ ] **Step 2:** `.env.production.local` com URL e chave publishable de **produção**; `npm run build`;
  `npx wrangler@4.170.0 deploy` → anotar a URL `https://controle-financas.<conta>.workers.dev`.
- [ ] **Step 3: Conferir em produção (só leitura)** — `/login` e `/cadastro` abrem; `/` sem sessão vai para `/login`;
  login com e-mail inexistente → `E-mail ou senha inválidos`; `/rota-inexistente` → 404 em português. Nenhum cadastro.
- [ ] **Step 4:** fechar com a skill `fechar-hotfix` (`--type release --name 2.0.0`): `plan` → `finish` → `push`.
