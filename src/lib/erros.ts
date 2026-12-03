type ErroSupabase = { code?: string; message?: string } | null;

/** Erro de acesso a dados com a mensagem já em português, pronta para a tela. */
export class ErroDados extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDados';
  }
}

const AUTH: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha inválidos',
  user_already_exists: 'E-mail já cadastrado',
  email_exists: 'E-mail já cadastrado',
  weak_password: 'A senha deve ter pelo menos 8 caracteres',
  over_request_rate_limit: 'Muitas tentativas. Aguarde um pouco e tente de novo.',
};

export function mensagemErroAuth(erro: ErroSupabase): string {
  return (erro?.code && AUTH[erro.code]) || 'Não foi possível concluir. Tente de novo.';
}

// Nomes das constraints da migração do banco (repo controle-financas): renomear lá quebra a mensagem aqui.
const RESTRICOES: Record<string, string> = {
  categoria_do_tipo: 'Categoria inválida para o tipo',
  valor_faixa: 'O valor deve estar entre R$ 0,01 e R$ 20.000.000,00',
  data_faixa: 'Data inválida (use AAAA-MM-DD)',
  descricao_tamanho: 'Informe a descrição (até 120 caracteres)',
};

export const SESSAO_EXPIRADA = 'Sessão expirada, entre de novo';

export function mensagemErroBanco(erro: ErroSupabase, reserva = 'Não foi possível salvar. Tente de novo.'): string {
  if (erro?.code && ['42501', 'PGRST301', 'PGRST303'].includes(erro.code)) return SESSAO_EXPIRADA;
  if (erro?.code === '23514') {
    const restricao = Object.keys(RESTRICOES).find((nome) => erro.message?.includes(`"${nome}"`));
    if (restricao) return RESTRICOES[restricao];
  }
  return reserva;
}
