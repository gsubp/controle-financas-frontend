import { describe, expect, it } from 'vitest';
import { buscarTodas } from './dados';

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
