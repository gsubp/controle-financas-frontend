import { ErroDados, mensagemErroBanco, SESSAO_EXPIRADA } from './erros';
import { somarMeses } from './formato';
import { montarResumo } from './resumo';
import { supabase } from './supabase';
import type { Lancamento, Resumo } from './tipos';

/** Campos que o usuário edita; `usuarioId` nunca é enviado (o banco usa o do token). */
export type NovoLancamento = Pick<Lancamento, 'tipo' | 'descricao' | 'categoria' | 'valorCentavos' | 'data'>;

const COLUNAS = 'id, tipo, descricao, categoria, valorCentavos, data, criadoEm';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NAO_CARREGOU = 'Não foi possível carregar os dados. Tente de novo.';

/** Sessão expirada encerra a sessão local: o `onAuthStateChange` leva o layout ao /login. */
function falhar(erro: { code?: string; message?: string }, reserva?: string): never {
  const mensagem = mensagemErroBanco(erro, reserva);
  if (mensagem === SESSAO_EXPIRADA) void supabase.auth.signOut({ scope: 'local' });
  throw new ErroDados(mensagem);
}

/** A Data API devolve no máximo 1000 linhas por requisição: pede página a página até vir uma incompleta. */
export async function buscarTodas<T>(pagina: (de: number, ate: number) => Promise<T[]>, tamanho = 1000): Promise<T[]> {
  const todos: T[] = [];
  for (let de = 0; ; de += tamanho) {
    const lote = await pagina(de, de + tamanho - 1);
    todos.push(...lote);
    if (lote.length < tamanho) return todos;
  }
}

/** Lançamentos com `data` em [inicio, fim), do mais recente para o mais antigo. */
export function lancamentosEntre(inicio: string, fim: string): Promise<Lancamento[]> {
  return buscarTodas(async (de, ate) => {
    const { data, error } = await supabase
      .from('Lancamento')
      .select(COLUNAS)
      .gte('data', inicio)
      .lt('data', fim)
      .order('data', { ascending: false })
      .order('criadoEm', { ascending: false })
      .order('id')
      .range(de, ate);
    if (error) falhar(error, NAO_CARREGOU);
    return data as Lancamento[];
  });
}

export function listarLancamentos(mes: string): Promise<Lancamento[]> {
  return lancamentosEntre(`${mes}-01`, `${somarMeses(mes, 1)}-01`);
}

/** Saldo (receitas − despesas) de tudo antes de `dia`, somado no banco (o RLS restringe ao usuário). */
async function saldoAntes(dia: string): Promise<number> {
  const { data, error } = await supabase.rpc('saldo_antes', { dia });
  if (error) falhar(error, NAO_CARREGOU);
  return Number(data);
}

/** Resumo do mês calculado no navegador sobre a janela de 6 meses (do 5º mês anterior até `mes`) + o saldo anterior. */
export async function carregarResumo(mes: string): Promise<Resumo> {
  const [lancamentos, saldoAnterior] = await Promise.all([
    lancamentosEntre(`${somarMeses(mes, -5)}-01`, `${somarMeses(mes, 1)}-01`),
    saldoAntes(`${mes}-01`),
  ]);
  return montarResumo(mes, lancamentos, saldoAnterior);
}

/** `null` se o id for malformado, não existir ou for de outro usuário (o RLS esconde). */
export async function buscarLancamento(id: string): Promise<Lancamento | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await supabase.from('Lancamento').select(COLUNAS).eq('id', id).maybeSingle();
  if (error) falhar(error, NAO_CARREGOU);
  return data as Lancamento | null;
}

export async function salvarLancamento(dados: NovoLancamento, id?: string): Promise<void> {
  if (!id) {
    const { error } = await supabase.from('Lancamento').insert(dados);
    if (error) falhar(error);
    return;
  }
  const { data, error } = await supabase.from('Lancamento').update(dados).eq('id', id).select('id');
  if (error) falhar(error);
  if (!data?.length) throw new ErroDados('Lançamento não encontrado');
}

export async function excluirLancamento(id: string): Promise<void> {
  const { error } = await supabase.from('Lancamento').delete().eq('id', id);
  if (error) falhar(error);
}
