-- =====================================================================
-- MoonDesk — cria a primeira empresa e o seu usuário admin
-- Rode no Neon: SQL Editor → cole → Run
-- Troque os 4 valores marcados com <<< abaixo.
-- =====================================================================

with novo_usuario as (
  insert into auth.users (email, senha_hash)
  values (
    'ricardoorbetelli@gmail.com',                                   -- <<< seu e-mail
    crypt('230525Ri@', gen_salt('bf', 10))         -- <<< sua senha (mín. 8 caracteres)
  )
  returning id, email
),
nova_empresa as (
  insert into empresas (nome, slug)
  values ('MoonDesk Demo', 'moondesk-demo')             -- <<< nome e slug da empresa
  returning id
),
novo_perfil as (
  insert into perfis (id, empresa_id, nome, email, papel, trocar_senha)
  select u.id, e.id, 'Ricardo', u.email, 'admin', false -- <<< seu nome
  from novo_usuario u, nova_empresa e
  returning empresa_id
)
insert into setores (empresa_id, nome)
select empresa_id, s.nome
from novo_perfil, (values ('Suporte'), ('Vendas')) as s(nome);

-- Conferir: deve mostrar seu nome, papel admin e a empresa
select p.nome, p.email, p.papel, e.nome as empresa
from perfis p join empresas e on e.id = p.empresa_id;