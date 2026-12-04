# controle-financas-frontend

Site do Controle de Finanças: login, lançamentos de receitas e despesas e dashboard com o balanço do mês.
Next.js 16 exportado como **site estático** (`out/`) + Tailwind CSS. Não há servidor de aplicação: o navegador faz login
pelo Supabase Auth e lê/grava direto no Supabase. Quem garante que cada usuário só alcança os próprios lançamentos é o
banco (RLS), no repo [controle-financas](https://github.com/gsubp/controle-financas).

## Rodando localmente

Requisitos: Node 22.12 (`.nvmrc`) e o projeto Supabase com as migrações do repo do banco aplicadas. Só existe o projeto
de produção: no navegador, teste com contas `@teste.dev` e apague-as depois.

```bash
nvm use
npm install
cp .env.example .env.local               # URL e chave publishable do projeto Supabase
npm run dev                              # http://localhost:3000
```

## Testes

```bash
npm test        # utilitários (formatação, gráfico, erros, paginação, resumo do mês)
npm run lint
```

## Publicação

Automática: cada push na `main` (fim de release/hotfix do git flow) roda o workflow
[Deploy](.github/workflows/deploy.yml) — testes, lint, build e `wrangler deploy`. Também dá para rodar à mão em
Actions → Deploy → Run workflow. O repo precisa de:

| Onde (Settings → Secrets and variables → Actions) | Nome | Valor |
|---|---|---|
| Secret | `CLOUDFLARE_API_TOKEN` | token da Cloudflare (modelo "Edit Cloudflare Workers") |
| Secret | `SENTRY_AUTH_TOKEN` | Organization Token do Sentry (envio dos source maps; sem ele o deploy segue com a pilha minificada) |
| Variable | `CLOUDFLARE_ACCOUNT_ID` | ID da conta Cloudflare |
| Variable | `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase de produção |
| Variable | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | chave publishable de produção |
| Variable | `NEXT_PUBLIC_SENTRY_DSN` | DSN do projeto no Sentry (erros do navegador; vazio = desligado) |

Sem as variáveis do Supabase o build falha, e nada é publicado. Publicação manual (emergência):

```bash
# .env.local com a URL e a chave publishable do projeto Supabase
npm run build                      # gera out/
npx wrangler@4.170.0 deploy        # precisa de `npx wrangler login`
```

A chave publishable é pública por definição. Nunca coloque a chave secreta (`sb_secret_...`) em nenhum arquivo deste repo.
