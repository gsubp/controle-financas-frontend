import * as Sentry from '@sentry/browser';

// Erros do navegador vão para o Sentry. Sem DSN (dev, testes, build local) o SDK fica desligado e não envia nada.
// Só erros: sem replay nem tracing (a tela mostra dados financeiros) e sem dados pessoais (sendDefaultPii desligado).
Sentry.init({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN });
