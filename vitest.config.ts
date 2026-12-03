import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Só para o createClient do supabase-js não falhar ao importar; os testes não chamam a rede.
    env: {
      NEXT_PUBLIC_SUPABASE_URL: 'http://localhost:54321',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_teste',
    },
  },
});
