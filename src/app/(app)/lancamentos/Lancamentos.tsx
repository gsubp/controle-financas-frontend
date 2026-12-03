'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { listarLancamentos } from '@/lib/dados';
import { ErroDados } from '@/lib/erros';
import { mesOuAtual, nomeMes } from '@/lib/formato';
import type { Lancamento } from '@/lib/tipos';
import { ListaLancamentos } from './ListaLancamentos';

export function Lancamentos() {
  const mes = mesOuAtual(useSearchParams().get('mes') ?? undefined);
  return (
    <>
      <div>
        <h1 className="font-display text-[34px] font-semibold leading-tight tracking-tight">Lançamentos</h1>
        <p className="mt-1.5 text-suave">
          Receitas e despesas de {nomeMes(mes)} de {mes.slice(0, 4)}
        </p>
      </div>
      {/* key: trocar de mês recarrega e zera os filtros. */}
      <DoMes key={mes} mes={mes} />
    </>
  );
}

const mensagem = (falha: unknown) =>
  falha instanceof ErroDados ? falha.message : 'Não foi possível carregar os lançamentos.';

function DoMes({ mes }: { mes: string }) {
  const [lancamentos, setLancamentos] = useState<Lancamento[] | null>(null);
  const [erro, setErro] = useState<string>();

  useEffect(() => {
    listarLancamentos(mes).then(setLancamentos, (falha) => setErro(mensagem(falha)));
  }, [mes]);

  // Depois de excluir: recarrega mantendo os filtros (a lista não é remontada).
  const recarregar = useCallback(async () => {
    try {
      setLancamentos(await listarLancamentos(mes));
    } catch (falha) {
      setErro(mensagem(falha));
    }
  }, [mes]);

  if (erro) {
    return (
      <p role="alert" className="rounded-xl bg-despesa-fundo px-3.5 py-2.5 text-sm font-medium text-despesa-texto">
        {erro}
      </p>
    );
  }
  if (!lancamentos) return <p className="text-suave">Carregando…</p>;
  return <ListaLancamentos lancamentos={lancamentos} mes={mes} aoMudar={recarregar} />;
}
