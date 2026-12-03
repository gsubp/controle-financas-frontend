'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { buscarLancamento } from '@/lib/dados';
import { ErroDados } from '@/lib/erros';
import type { Lancamento } from '@/lib/tipos';
import { FormLancamento } from '../FormLancamento';

export function EditarLancamento() {
  const id = useSearchParams().get('id') ?? '';
  return <Carregar key={id} id={id} />;
}

function Carregar({ id }: { id: string }) {
  // undefined = carregando; null = não existe, é de outro usuário ou o id é inválido.
  const [lancamento, setLancamento] = useState<Lancamento | null>();
  const [erro, setErro] = useState<string>();

  useEffect(() => {
    buscarLancamento(id).then(setLancamento, (falha) =>
      setErro(falha instanceof ErroDados ? falha.message : 'Não foi possível carregar o lançamento.'),
    );
  }, [id]);

  if (erro) {
    return (
      <p role="alert" className="rounded-xl bg-despesa-fundo px-3.5 py-2.5 text-sm font-medium text-despesa-texto">
        {erro}
      </p>
    );
  }
  if (lancamento === undefined) return <p className="text-suave">Carregando…</p>;
  if (lancamento === null) {
    return (
      <section className="flex flex-col items-center gap-3 rounded-[14px] border border-borda bg-superficie px-6 py-12 text-center">
        <p className="text-suave">Lançamento não encontrado</p>
        <Link href="/lancamentos"
          className="inline-flex h-11 items-center rounded-[10px] border border-borda px-[18px] font-semibold text-tinta">
          Voltar para a lista
        </Link>
      </section>
    );
  }
  return <FormLancamento lancamento={lancamento} />;
}
