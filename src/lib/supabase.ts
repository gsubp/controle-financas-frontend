import { createClient } from '@supabase/supabase-js';

// Chave publishable: pública por definição. Quem protege os dados é o banco (RLS + permissões por coluna).
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);
