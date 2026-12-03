'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { carregarResumo } from '@/lib/dados';
import { ErroDados } from '@/lib/erros';
import { mesOuAtual, nomeMes, somarMeses } from '@/lib/formato';
import type { Resumo } from '@/lib/tipos';
import { Cartoes } from './Cartoes';
import { GraficoMeses } from './GraficoMeses';
import { PorCategoria } from './PorCategoria';
import { Recentes } from './Recentes';

function subtitulo(quantidade: number) {
  if (quantidade === 0) return 'Nenhum lançamento registrado';
  return quantidade === 1 ? '1 lançamento registrado' : `${quantidade} lançamentos registrados`;
}

export function Dashboard() {
  const mes = mesOuAtual(useSearchParams().get('mes') ?? undefined);
  return (
    <>
      <h1 className="font-display text-[34px] font-semibold leading-tight tracking-tight">Balanço de {nomeMes(mes)}</h1>
      {/* key: trocar de mês recomeça o carregamento. */}
      <DoMes key={mes} mes={mes} />
    </>
  );
}

function DoMes({ mes }: { mes: string }) {
  const [resumo, setResumo] = useState<Resumo>();
  const [erro, setErro] = useState<string>();

  useEffect(() => {
    carregarResumo(mes).then(setResumo, (falha) =>
      setErro(falha instanceof ErroDados ? falha.message : 'Não foi possível carregar o resumo.'),
    );
  }, [mes]);

  if (erro) {
    return (
      <p role="alert" className="rounded-xl bg-despesa-fundo px-3.5 py-2.5 text-sm font-medium text-despesa-texto">
        {erro}
      </p>
    );
  }
  if (!resumo) return <p className="text-suave">Carregando…</p>;
  return (
    <>
      {/* -mt-[18px]: o gap-6 do <main> menos 18 deixa os 6 px da v1 entre título e subtítulo. */}
      <p className="-mt-[18px] text-suave">{subtitulo(resumo.quantidade)}</p>
      <Cartoes resumo={resumo} mesAnterior={somarMeses(mes, -1)} />
      <div className="flex flex-wrap gap-4">
        <GraficoMeses resumo={resumo} />
        <PorCategoria resumo={resumo} />
      </div>
      <Recentes resumo={resumo} />
    </>
  );
}
