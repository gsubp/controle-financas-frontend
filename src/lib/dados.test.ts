import { afterEach, describe, expect, it, vi } from 'vitest';
import { buscarTodas, buscarLancamento, listarLancamentos, salvarLancamento } from './dados';
import { supabase } from './supabase';

/** Builder do supabase-js de mentira: qualquer encadeamento termina em `{ data: null, error }`. */
function falhaDoBanco(error: { code: string; message: string }) {
  const resposta = { data: null, error };
  const builder: object = new Proxy(
    {},
    {
      get: (_, prop) =>
        prop === 'then'
          ? (ok: (v: unknown) => unknown, falha: (e: unknown) => unknown) => Promise.resolve(resposta).then(ok, falha)
          : () => builder,
    },
  );
  vi.spyOn(supabase, 'from').mockReturnValue(builder as ReturnType<typeof supabase.from>);
}

afterEach(() => vi.restoreAllMocks());

describe('erros do banco nas leituras e escritas', () => {
  const ID = '00000000-0000-4000-8000-000000000000';
  const novo = { tipo: 'DESPESA', descricao: 'x', categoria: 'Mercado', valorCentavos: 1, data: '2026-12-03' } as const;

  it('leitura que falha diz que não carregou; escrita diz que não salvou', async () => {
    falhaDoBanco({ code: '08006', message: 'falha' });
    await expect(listarLancamentos('2026-12')).rejects.toThrow('Não foi possível carregar os dados. Tente de novo.');
    await expect(buscarLancamento(ID)).rejects.toThrow('Não foi possível carregar os dados. Tente de novo.');
    await expect(salvarLancamento(novo)).rejects.toThrow('Não foi possível salvar. Tente de novo.');
  });

  it('sessão expirada encerra a sessão local (o layout leva ao login)', async () => {
    const signOut = vi.spyOn(supabase.auth, 'signOut').mockResolvedValue({ error: null });
    falhaDoBanco({ code: 'PGRST303', message: 'JWT expired' });
    await expect(listarLancamentos('2026-12')).rejects.toThrow('Sessão expirada, entre de novo');
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('outros erros não encerram a sessão', async () => {
    const signOut = vi.spyOn(supabase.auth, 'signOut').mockResolvedValue({ error: null });
    falhaDoBanco({ code: '08006', message: 'falha' });
    await expect(listarLancamentos('2026-12')).rejects.toThrow();
    expect(signOut).not.toHaveBeenCalled();
  });
});

function paginaFalsa(total: number) {
  const itens = Array.from({ length: total }, (_, i) => i);
  const chamadas: [number, number][] = [];
  const pagina = async (de: number, ate: number) => {
    chamadas.push([de, ate]);
    return itens.slice(de, ate + 1);
  };
  return { pagina, chamadas };
}

describe('buscarTodas', () => {
  it('pagina de 1000 em 1000 até acabar', async () => {
    const { pagina, chamadas } = paginaFalsa(2500);
    const todos = await buscarTodas(pagina);
    expect(todos).toHaveLength(2500);
    expect(chamadas).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it('com exatamente 1000 itens confere a página seguinte', async () => {
    const { pagina, chamadas } = paginaFalsa(1000);
    expect(await buscarTodas(pagina)).toHaveLength(1000);
    expect(chamadas).toHaveLength(2);
  });

  it('sem itens faz uma chamada só', async () => {
    const { pagina, chamadas } = paginaFalsa(0);
    expect(await buscarTodas(pagina)).toEqual([]);
    expect(chamadas).toHaveLength(1);
  });
});
