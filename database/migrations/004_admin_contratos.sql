-- =====================================================================
-- MoonDesk — 004: cobrança no contrato
-- Rode no SQL Editor do Neon, uma vez, depois da 003.
--
-- Com isso o /admin passa a guardar empresas e contratos no banco:
-- os dados da empresa já existem desde a 002 e o plano desde a 003;
-- faltavam o valor mensal e o dia do vencimento.
-- =====================================================================

alter table contratos
  add column if not exists valor_mensal   numeric(10, 2) not null default 0 check (valor_mensal >= 0),
  add column if not exists dia_vencimento int not null default 10 check (dia_vencimento between 1 and 28);

-- Conferir
select e.nome, c.plano, c.situacao, c.limite_atendentes, c.valor_mensal, c.dia_vencimento
  from empresas e join contratos c on c.empresa_id = e.id;
