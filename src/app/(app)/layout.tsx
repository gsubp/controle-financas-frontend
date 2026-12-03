'use client';

import { useRouter } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { useSessao } from '@/lib/useSessao';
import { Cabecalho } from './Cabecalho';

/** Só renderiza com sessão; sem ela (ou quando ela acaba, até em outra aba) vai para /login. A segurança é o RLS. */
export default function LayoutApp({ children }: { children: React.ReactNode }) {
  const { usuario, carregando } = useSessao();
  const router = useRouter();

  useEffect(() => {
    if (!carregando && !usuario) router.replace('/login');
  }, [carregando, usuario, router]);

  if (!usuario) return null;
  return (
    <>
      <Suspense fallback={null}>
        <Cabecalho nome={usuario.nome} />
      </Suspense>
      <main className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 pb-14 pt-8 sm:px-8">{children}</main>
    </>
  );
}
