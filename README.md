# controle-financas-frontend

Site do Controle de Finanças: login, lançamentos de receitas e despesas e dashboard com o balanço do mês.
Next.js 16 exportado como **site estático** (`out/`) + Tailwind CSS. Não há servidor de aplicação: o navegador faz login
pelo Supabase Auth e lê/grava direto no Supabase. Quem garante que cada usuário só alcança os próprios lançamentos é o
banco (RLS), no repo [controle-financas](https://github.com/gsubp/controle-financas).

## Rodando localmente

Requisitos: Node 22.12 (`.nvmrc`) e um projeto Supabase com as migrações do repo do banco aplicadas (use o projeto de
**desenvolvimento**, nunca o de produção).

```bash
nvm use
npm install
cp .env.example .env.development.local   # URL e chave publishable do projeto Supabase de desenvolvimento
npm run dev                              # http://localhost:3000
```

## Testes

```bash
npm test        # utilitários (formatação, gráfico, erros, paginação, resumo do mês)
npm run lint
```

## Build e publicação

```bash
# .env.production.local com a URL e a chave publishable do projeto de PRODUÇÃO
npm run build                      # gera out/
npx wrangler@4.170.0 deploy        # publica out/ como arquivos estáticos na Cloudflare (precisa de `npx wrangler login`)
```

A chave publishable é pública por definição. Nunca coloque a chave secreta (`sb_secret_...`) em nenhum arquivo deste repo.
