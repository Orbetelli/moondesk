-- =====================================================================
-- MoonDesk — 003: plano no contrato
-- Rode no SQL Editor do Neon, uma vez, depois das migrations 001 e 002.
--
--   1. contratos ganha o plano (Lua Minguante, Nova, Crescente ou Cheia)
--      e os recursos liberados avulsos.
--   2. meu_contrato(): a equipe da empresa lê o próprio plano e limite,
--      sem ganhar acesso à tabela de contratos (que continua fechada).
--
-- O que cada plano tem fica no catálogo do código (compartilhado/planos.ts);
-- o banco guarda só qual plano o contrato usa.
-- =====================================================================

alter table contratos
  add column if not exists plano text not null default 'crescente'
    check (plano in ('minguante', 'nova', 'crescente', 'cheia')),
  add column if not exists recursos_extras text[] not null default '{}';

-- A MoonDesk Demo (contrato de 50 acessos) fica no Lua Cheia, sem nada travado
update contratos set plano = 'cheia' where limite_atendentes >= 25;

-- ---------------------------------------------------------------------
-- O contrato da empresa de quem está logado
-- ---------------------------------------------------------------------
create or replace function meu_contrato()
returns table (plano text, recursos_extras text[], limite_atendentes int, situacao text, teste_ate date)
language sql stable security definer set search_path = public as $$
  select c.plano, c.recursos_extras, c.limite_atendentes, c.situacao::text, c.teste_ate
    from contratos c
   where c.empresa_id = minha_empresa()
$$;

revoke all on function meu_contrato() from public;
grant execute on function meu_contrato() to moondesk_app;

-- Conferir
select e.nome, c.plano, c.limite_atendentes, c.situacao
  from empresas e join contratos c on c.empresa_id = e.id;

-- Para testar o cadeado no painel (volte para 'cheia' depois):
--   update contratos set plano = 'minguante' where empresa_id = (select id from empresas where nome = 'MoonDesk Demo');
