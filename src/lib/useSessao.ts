'use client';

import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Usuario } from './tipos';

type EstadoSessao = { usuario: Usuario | null; carregando: boolean };

function paraUsuario(sessao: Session | null): Usuario | null {
  if (!sessao) return null;
  const { id, email = '', user_metadata } = sessao.user;
  return { id, email, nome: (user_metadata?.nome as string | undefined) || email };
}

/** Sessão do Supabase Auth no navegador; acompanha login, logout (inclusive em outra aba) e renovação do token. */
export function useSessao(): EstadoSessao {
  const [estado, setEstado] = useState<EstadoSessao>({ usuario: null, carregando: true });

  useEffect(() => {
    let ativo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (ativo) setEstado({ usuario: paraUsuario(data.session), carregando: false });
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) =>
      setEstado({ usuario: paraUsuario(sessao), carregando: false }),
    );
    return () => {
      ativo = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return estado;
}
