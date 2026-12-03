import { describe, expect, it } from 'vitest';
import { mensagemErroAuth, mensagemErroBanco } from './erros';

describe('mensagemErroAuth', () => {
  it('traduz os códigos do Supabase Auth', () => {
    expect(mensagemErroAuth({ code: 'invalid_credentials' })).toBe('E-mail ou senha inválidos');
    expect(mensagemErroAuth({ code: 'user_already_exists' })).toBe('E-mail já cadastrado');
    expect(mensagemErroAuth({ code: 'email_exists' })).toBe('E-mail já cadastrado');
    expect(mensagemErroAuth({ code: 'weak_password' })).toBe('A senha deve ter pelo menos 8 caracteres');
    expect(mensagemErroAuth({ code: 'over_request_rate_limit' })).toBe('Muitas tentativas. Aguarde um pouco e tente de novo.');
  });

  it('tem uma mensagem genérica para o resto', () => {
    expect(mensagemErroAuth(null)).toBe('Não foi possível concluir. Tente de novo.');
    expect(mensagemErroAuth({ code: 'unexpected_failure' })).toBe('Não foi possível concluir. Tente de novo.');
  });
});

describe('mensagemErroBanco', () => {
  const violacao = (restricao: string) => ({
    code: '23514',
    message: `new row for relation "Lancamento" violates check constraint "${restricao}"`,
  });

  it('traduz as constraints do banco', () => {
    expect(mensagemErroBanco(violacao('categoria_do_tipo'))).toBe('Categoria inválida para o tipo');
    expect(mensagemErroBanco(violacao('valor_faixa'))).toBe('O valor deve estar entre R$ 0,01 e R$ 20.000.000,00');
    expect(mensagemErroBanco(violacao('data_faixa'))).toBe('Data inválida (use AAAA-MM-DD)');
    expect(mensagemErroBanco(violacao('descricao_tamanho'))).toBe('Informe a descrição (até 120 caracteres)');
  });

  it('trata sessão expirada e o resto', () => {
    expect(mensagemErroBanco({ code: '42501', message: 'permission denied' })).toBe('Sessão expirada, entre de novo');
    expect(mensagemErroBanco({ code: 'PGRST301', message: 'JWT expired' })).toBe('Sessão expirada, entre de novo');
    expect(mensagemErroBanco({ code: 'PGRST303', message: 'JWT expired' })).toBe('Sessão expirada, entre de novo');
    expect(mensagemErroBanco({ code: '08006', message: 'falha' })).toBe('Não foi possível salvar. Tente de novo.');
    expect(mensagemErroBanco(null)).toBe('Não foi possível salvar. Tente de novo.');
  });

  it('usa a mensagem de reserva que a chamada passar', () => {
    expect(mensagemErroBanco({ code: '08006' }, 'Não foi possível carregar os dados. Tente de novo.')).toBe(
      'Não foi possível carregar os dados. Tente de novo.',
    );
  });
});
