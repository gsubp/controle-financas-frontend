import * as Sentry from '@sentry/browser';

// Erros do navegador vão para o Sentry. Sem DSN (testes, build sem a variável) o SDK fica desligado e não envia nada.
// Só erros: sem replay nem tracing (a tela mostra dados financeiros).
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // Sem IP nem localização: no SDK 11 o padrão é o Sentry inferir o IP de quem teve o erro (infer_ip "auto").
  dataCollection: { userInfo: false },
  // Só o deploy (Actions) define "production" e o commit publicado; qualquer outro build é "development".
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || 'development',
  release: process.env.NEXT_PUBLIC_SENTRY_RELEASE,
});
