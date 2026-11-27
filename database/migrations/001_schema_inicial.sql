-- =====================================================================
-- MoonDesk — schema inicial (Postgres / Neon)
-- Multi-tenant: toda tabela de negócio tem empresa_id, isolada por RLS.
--
-- Como a segurança funciona:
--   - A API NestJS conecta com o usuário dono do banco.
--   - Em cada requisição de um usuário logado, a API abre uma transação,
--     troca para o papel "moondesk_app" (sujeito ao RLS) e grava o id do
--     usuário em app.usuario_id. A função auth.uid() lê esse valor.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Login próprio (substitui o Supabase Auth)
-- ---------------------------------------------------------------------
create schema if not exists auth;

create table auth.users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null,
  senha_hash    text not null,                -- bcrypt via pgcrypto: crypt(senha, gen_salt('bf'))
  ultimo_login  timestamptz,
  criado_em     timestamptz not null default now()
);
create unique index users_email_unico on auth.users (lower(email));

create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('app.usuario_id', true), '')::uuid
$$;

-- Papel usado pela API nas requisições dos usuários (respeita o RLS)
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'moondesk_app') then
    create role moondesk_app nologin;
  end if;
  execute format('grant moondesk_app to %I', current_user);
end $$;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type papel_usuario     as enum ('admin', 'supervisor', 'atendente');
create type status_chamado    as enum ('fila', 'em_atendimento', 'aguardando_cliente', 'resolvido', 'fechado');
create type prioridade        as enum ('baixa', 'media', 'alta', 'urgente');
create type escopo_atalho     as enum ('empresa', 'setor', 'pessoal');
create type origem_contato    as enum ('whatsapp', 'manual', 'importacao');
create type autor_mensagem    as enum ('contato', 'atendente', 'sistema', 'luna');
create type tipo_mensagem     as enum ('texto', 'audio', 'imagem', 'documento', 'video', 'modelo');
create type status_envio      as enum ('pendente', 'enviada', 'entregue', 'lida', 'falhou');
create type tipo_evento       as enum ('criado', 'assumido', 'respondido', 'pausado', 'retomado',
                                       'transferido', 'resolvido', 'reaberto', 'sla_estourado');

-- ---------------------------------------------------------------------
-- Empresas (tenants) e usuários
-- ---------------------------------------------------------------------
create table empresas (
  id                 uuid primary key default gen_random_uuid(),
  nome               text not null,
  slug               text not null unique,
  plano              text not null default 'teste',
  proximo_protocolo  bigint not null default 1,
  criada_em          timestamptz not null default now()
);

-- Um perfil por usuário (auth.users)
create table perfis (
  id               uuid primary key references auth.users (id) on delete cascade,
  empresa_id       uuid not null references empresas (id) on delete cascade,
  nome             text not null,
  email            text not null,
  papel            papel_usuario not null default 'atendente',
  avatar_url       text,
  tema             text not null default 'escuro' check (tema in ('escuro', 'claro')),
  som_notificacao  boolean not null default true,
  online           boolean not null default false,
  trocar_senha     boolean not null default true,
  criado_em        timestamptz not null default now()
);
create index on perfis (empresa_id);

create table setores (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas (id) on delete cascade,
  nome        text not null,
  cor         text,
  criado_em   timestamptz not null default now(),
  unique (empresa_id, nome)
);

create table perfil_setores (
  perfil_id  uuid not null references perfis (id) on delete cascade,
  setor_id   uuid not null references setores (id) on delete cascade,
  primary key (perfil_id, setor_id)
);

-- ---------------------------------------------------------------------
-- Contatos e etiquetas
-- ---------------------------------------------------------------------
create table contatos (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references empresas (id) on delete cascade,
  nome          text not null,
  telefone      text not null,              -- formato E.164: +5511987654321
  email         text,
  empresa_nome  text,
  observacoes   text,
  origem        origem_contato not null default 'whatsapp',
  criado_por    uuid references perfis (id) on delete set null,
  criado_em     timestamptz not null default now(),
  unique (empresa_id, telefone)
);

create table etiquetas (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas (id) on delete cascade,
  nome        text not null,
  cor         text,
  unique (empresa_id, nome)
);

create table contato_etiquetas (
  contato_id   uuid not null references contatos (id) on delete cascade,
  etiqueta_id  uuid not null references etiquetas (id) on delete cascade,
  primary key (contato_id, etiqueta_id)
);

-- ---------------------------------------------------------------------
-- Canais (número de WhatsApp de cada empresa)
-- Tokens de acesso NÃO ficam aqui: guardar nas variáveis de ambiente da API.
-- ---------------------------------------------------------------------
create table canais (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references empresas (id) on delete cascade,
  tipo             text not null default 'whatsapp',
  nome             text not null,
  numero           text not null,
  phone_number_id  text unique,              -- id do número na WhatsApp Cloud API
  waba_id          text,
  setor_padrao_id  uuid references setores (id) on delete set null,
  mensagem_boas_vindas text,
  ativo            boolean not null default true,
  criado_em        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- SLA
-- ---------------------------------------------------------------------
create table politicas_sla (
  id                       uuid primary key default gen_random_uuid(),
  empresa_id               uuid not null references empresas (id) on delete cascade,
  setor_id                 uuid references setores (id) on delete cascade, -- null = vale para a empresa toda
  prioridade               prioridade not null,
  primeira_resposta_min    int not null check (primeira_resposta_min > 0),
  resolucao_min            int not null check (resolucao_min > 0),
  usa_horario_comercial    boolean not null default true,
  unique nulls not distinct (empresa_id, setor_id, prioridade)
);

create table horarios_comerciais (
  empresa_id   uuid not null references empresas (id) on delete cascade,
  dia_semana   smallint not null check (dia_semana between 0 and 6), -- 0 = domingo
  inicio       time not null,
  fim          time not null check (fim > inicio),
  primary key (empresa_id, dia_semana)
);

-- ---------------------------------------------------------------------
-- Chamados
-- ---------------------------------------------------------------------
create table chamados (
  id                       uuid primary key default gen_random_uuid(),
  empresa_id               uuid not null references empresas (id) on delete cascade,
  protocolo                bigint not null,
  contato_id               uuid not null references contatos (id) on delete restrict,
  canal_id                 uuid references canais (id) on delete set null,
  setor_id                 uuid references setores (id) on delete set null,
  atendente_id             uuid references perfis (id) on delete set null,
  status                   status_chamado not null default 'fila',
  prioridade               prioridade not null default 'media',
  assunto                  text,
  resumo_luna              text,
  politica_sla_id          uuid references politicas_sla (id) on delete set null,
  prazo_primeira_resposta  timestamptz,
  prazo_resolucao          timestamptz,
  primeira_resposta_em     timestamptz,
  sla_pausado_em           timestamptz,   -- preenchido enquanto está "aguardando retorno"
  sla_estourado            boolean not null default false,
  resolvido_em             timestamptz,
  criado_em                timestamptz not null default now(),
  atualizado_em            timestamptz not null default now(),
  unique (empresa_id, protocolo)
);
create index on chamados (empresa_id, status);
create index on chamados (atendente_id) where status in ('em_atendimento', 'aguardando_cliente');
create index on chamados (prazo_resolucao) where status in ('fila', 'em_atendimento');

create table chamado_etiquetas (
  chamado_id   uuid not null references chamados (id) on delete cascade,
  etiqueta_id  uuid not null references etiquetas (id) on delete cascade,
  primary key (chamado_id, etiqueta_id)
);

create table mensagens (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references empresas (id) on delete cascade,
  chamado_id       uuid not null references chamados (id) on delete cascade,
  autor_tipo       autor_mensagem not null,
  autor_id         uuid references perfis (id) on delete set null,   -- quando autor_tipo = 'atendente'
  tipo             tipo_mensagem not null default 'texto',
  conteudo         text,
  midia_url        text,
  transcricao      text,                                            -- áudio transcrito pela Luna
  whatsapp_msg_id  text unique,
  status_envio     status_envio not null default 'pendente',
  criada_em        timestamptz not null default now()
);
create index on mensagens (chamado_id, criada_em);

create table notas_internas (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas (id) on delete cascade,
  chamado_id  uuid not null references chamados (id) on delete cascade,
  autor_id    uuid references perfis (id) on delete set null,
  conteudo    text not null,
  criada_em   timestamptz not null default now()
);
create index on notas_internas (chamado_id, criada_em);

-- Base de todos os relatórios
create table chamado_eventos (
  id          bigint generated always as identity primary key,
  empresa_id  uuid not null references empresas (id) on delete cascade,
  chamado_id  uuid not null references chamados (id) on delete cascade,
  tipo        tipo_evento not null,
  ator_id     uuid references perfis (id) on delete set null,
  dados       jsonb not null default '{}',
  criado_em   timestamptz not null default now()
);
create index on chamado_eventos (empresa_id, criado_em);
create index on chamado_eventos (chamado_id);

create table avaliacoes (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas (id) on delete cascade,
  chamado_id  uuid not null unique references chamados (id) on delete cascade,
  nota        smallint not null check (nota between 1 and 5),
  comentario  text,
  criada_em   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Atalhos (/bomdia etc.)
-- ---------------------------------------------------------------------
create table atalhos (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas (id) on delete cascade,
  escopo      escopo_atalho not null default 'empresa',
  setor_id    uuid references setores (id) on delete cascade,
  dono_id     uuid references perfis (id) on delete cascade,
  comando     text not null check (comando ~ '^[a-z0-9_-]{1,32}$'),  -- sem a barra
  descricao   text,
  conteudo    text not null,   -- aceita {saudacao}, {cliente_nome}, {atendente}, {empresa}, {protocolo}
  anexo_url   text,
  criado_em   timestamptz not null default now(),
  check (
    (escopo = 'empresa' and setor_id is null and dono_id is null) or
    (escopo = 'setor'   and setor_id is not null and dono_id is null) or
    (escopo = 'pessoal' and dono_id is not null)
  ),
  unique nulls not distinct (empresa_id, escopo, setor_id, dono_id, comando)
);

-- =====================================================================
-- Funções auxiliares
-- =====================================================================
create or replace function minha_empresa() returns uuid
language sql stable security definer set search_path = public as $$
  select empresa_id from perfis where id = auth.uid()
$$;

create or replace function meu_papel() returns papel_usuario
language sql stable security definer set search_path = public as $$
  select papel from perfis where id = auth.uid()
$$;

create or replace function sou_gestor() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(meu_papel() in ('admin', 'supervisor'), false)
$$;

-- Admin e supervisor veem todos os setores; atendente vê os setores dele,
-- os chamados atribuídos a ele e a fila sem setor.
create or replace function pode_ver_chamado(c chamados) returns boolean
language sql stable security definer set search_path = public as $$
  select c.empresa_id = minha_empresa() and (
    sou_gestor()
    or c.atendente_id = auth.uid()
    or c.setor_id is null
    or c.setor_id in (select setor_id from perfil_setores where perfil_id = auth.uid())
  )
$$;

create or replace function pode_ver_chamado_id(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select pode_ver_chamado(c) from chamados c where c.id = cid), false)
$$;

-- =====================================================================
-- Triggers
-- =====================================================================

-- Protocolo sequencial por empresa (#1, #2, ...)
create or replace function definir_protocolo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update empresas set proximo_protocolo = proximo_protocolo + 1
   where id = new.empresa_id
  returning proximo_protocolo - 1 into new.protocolo;
  return new;
end $$;

create trigger chamados_protocolo before insert on chamados
for each row execute function definir_protocolo();

-- SLA: pausa em "aguardando_cliente" e empurra os prazos ao retomar.
-- O SLA só corre quando o atendente precisa responder.
create or replace function controlar_sla() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  pausa interval;
begin
  new.atualizado_em := now();

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    -- entrou em aguardando retorno: pausa
    if new.status = 'aguardando_cliente' then
      new.sla_pausado_em := now();
      insert into chamado_eventos (empresa_id, chamado_id, tipo, ator_id)
      values (new.empresa_id, new.id, 'pausado', auth.uid());

    -- saiu de aguardando retorno: retoma e empurra os prazos
    elsif old.status = 'aguardando_cliente' and old.sla_pausado_em is not null then
      pausa := now() - old.sla_pausado_em;
      new.prazo_primeira_resposta := new.prazo_primeira_resposta + pausa;
      new.prazo_resolucao := new.prazo_resolucao + pausa;
      new.sla_pausado_em := null;
      insert into chamado_eventos (empresa_id, chamado_id, tipo, ator_id, dados)
      values (new.empresa_id, new.id, 'retomado', auth.uid(),
              jsonb_build_object('pausa_segundos', extract(epoch from pausa)::int));
    end if;

    if new.status = 'resolvido' then
      new.resolvido_em := now();
      insert into chamado_eventos (empresa_id, chamado_id, tipo, ator_id)
      values (new.empresa_id, new.id, 'resolvido', auth.uid());
    end if;
  end if;

  if tg_op = 'UPDATE' and new.atendente_id is distinct from old.atendente_id
     and new.atendente_id is not null then
    insert into chamado_eventos (empresa_id, chamado_id, tipo, ator_id, dados)
    values (new.empresa_id, new.id,
            case when old.atendente_id is null then 'assumido' else 'transferido' end::tipo_evento,
            auth.uid(), jsonb_build_object('de', old.atendente_id, 'para', new.atendente_id));
  end if;

  return new;
end $$;

create trigger chamados_sla before update on chamados
for each row execute function controlar_sla();

create or replace function registrar_criacao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into chamado_eventos (empresa_id, chamado_id, tipo)
  values (new.empresa_id, new.id, 'criado');
  return new;
end $$;

create trigger chamados_criado after insert on chamados
for each row execute function registrar_criacao();

-- Mensagem do cliente num chamado "aguardando retorno" volta para "em atendimento"
-- (a API avisa o painel pelo Socket.io e ele toca o som).
-- Primeira mensagem do atendente marca a primeira resposta.
create or replace function reagir_mensagem() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.autor_tipo = 'contato' then
    update chamados set status = 'em_atendimento'
     where id = new.chamado_id and status = 'aguardando_cliente';
    update chamados set status = 'fila', resolvido_em = null
     where id = new.chamado_id and status = 'resolvido';
  elsif new.autor_tipo = 'atendente' then
    update chamados set primeira_resposta_em = new.criada_em
     where id = new.chamado_id and primeira_resposta_em is null;
    insert into chamado_eventos (empresa_id, chamado_id, tipo, ator_id)
    values (new.empresa_id, new.chamado_id, 'respondido', new.autor_id);
  end if;
  return new;
end $$;

create trigger mensagens_reagir after insert on mensagens
for each row execute function reagir_mensagem();

-- Ninguém muda o próprio papel ou empresa; só admin muda o papel dos outros.
create or replace function proteger_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and (new.papel is distinct from old.papel or new.empresa_id is distinct from old.empresa_id) then
    if old.id = auth.uid() then
      raise exception 'Você não pode alterar o próprio papel ou empresa';
    elsif meu_papel() is distinct from 'admin' then
      raise exception 'Apenas administradores alteram papéis';
    end if;
  end if;
  return new;
end $$;

create trigger perfis_proteger before update on perfis
for each row execute function proteger_perfil();

-- =====================================================================
-- RLS
-- =====================================================================
alter table empresas            enable row level security;
alter table perfis              enable row level security;
alter table setores             enable row level security;
alter table perfil_setores      enable row level security;
alter table contatos            enable row level security;
alter table etiquetas           enable row level security;
alter table contato_etiquetas   enable row level security;
alter table canais              enable row level security;
alter table politicas_sla       enable row level security;
alter table horarios_comerciais enable row level security;
alter table chamados            enable row level security;
alter table chamado_etiquetas   enable row level security;
alter table mensagens           enable row level security;
alter table notas_internas      enable row level security;
alter table chamado_eventos     enable row level security;
alter table avaliacoes          enable row level security;
alter table atalhos             enable row level security;

-- Empresa: cada um vê a sua; só admin edita
create policy empresa_ler on empresas for select using (id = minha_empresa());
create policy empresa_editar on empresas for update using (id = minha_empresa() and meu_papel() = 'admin');

-- Perfis: todos da empresa se veem; cada um edita o próprio; admin edita todos
create policy perfis_ler on perfis for select using (empresa_id = minha_empresa());
create policy perfis_editar_proprio on perfis for update using (id = auth.uid())
  with check (id = auth.uid() and empresa_id = minha_empresa());
create policy perfis_admin on perfis for all
  using (empresa_id = minha_empresa() and meu_papel() = 'admin')
  with check (empresa_id = minha_empresa());

-- Configurações da empresa: todos leem, gestores editam
create policy setores_ler on setores for select using (empresa_id = minha_empresa());
create policy setores_gestor on setores for all using (empresa_id = minha_empresa() and sou_gestor())
  with check (empresa_id = minha_empresa());

create policy perfil_setores_ler on perfil_setores for select
  using (exists (select 1 from setores s where s.id = setor_id and s.empresa_id = minha_empresa()));
create policy perfil_setores_gestor on perfil_setores for all
  using (sou_gestor() and exists (select 1 from setores s where s.id = setor_id and s.empresa_id = minha_empresa()))
  with check (exists (select 1 from setores s where s.id = setor_id and s.empresa_id = minha_empresa()));

create policy canais_ler on canais for select using (empresa_id = minha_empresa());
create policy canais_admin on canais for all using (empresa_id = minha_empresa() and meu_papel() = 'admin')
  with check (empresa_id = minha_empresa());

create policy sla_ler on politicas_sla for select using (empresa_id = minha_empresa());
create policy sla_gestor on politicas_sla for all using (empresa_id = minha_empresa() and sou_gestor())
  with check (empresa_id = minha_empresa());

create policy horarios_ler on horarios_comerciais for select using (empresa_id = minha_empresa());
create policy horarios_gestor on horarios_comerciais for all using (empresa_id = minha_empresa() and sou_gestor())
  with check (empresa_id = minha_empresa());

create policy etiquetas_ler on etiquetas for select using (empresa_id = minha_empresa());
create policy etiquetas_gestor on etiquetas for all using (empresa_id = minha_empresa() and sou_gestor())
  with check (empresa_id = minha_empresa());

-- Contatos: qualquer atendente da empresa lê, cadastra e edita
create policy contatos_empresa on contatos for all using (empresa_id = minha_empresa())
  with check (empresa_id = minha_empresa());
create policy contato_etiquetas_empresa on contato_etiquetas for all
  using (exists (select 1 from contatos c where c.id = contato_id and c.empresa_id = minha_empresa()))
  with check (exists (select 1 from contatos c where c.id = contato_id and c.empresa_id = minha_empresa()));

-- Chamados: visibilidade por setor (aba "Todos" respeita isso)
create policy chamados_ler on chamados for select using (pode_ver_chamado(chamados));
create policy chamados_criar on chamados for insert with check (empresa_id = minha_empresa());
create policy chamados_editar on chamados for update using (pode_ver_chamado(chamados))
  with check (empresa_id = minha_empresa());

create policy chamado_etiquetas_rw on chamado_etiquetas for all
  using (pode_ver_chamado_id(chamado_id)) with check (pode_ver_chamado_id(chamado_id));

create policy mensagens_ler on mensagens for select using (pode_ver_chamado_id(chamado_id));
create policy mensagens_enviar on mensagens for insert
  with check (empresa_id = minha_empresa() and pode_ver_chamado_id(chamado_id)
              and autor_tipo = 'atendente' and autor_id = auth.uid());

create policy notas_ler on notas_internas for select using (pode_ver_chamado_id(chamado_id));
create policy notas_criar on notas_internas for insert
  with check (empresa_id = minha_empresa() and pode_ver_chamado_id(chamado_id) and autor_id = auth.uid());

create policy eventos_ler on chamado_eventos for select
  using (empresa_id = minha_empresa() and (sou_gestor() or pode_ver_chamado_id(chamado_id)));

create policy avaliacoes_ler on avaliacoes for select using (empresa_id = minha_empresa());

-- Atalhos: vê os da empresa, os dos seus setores e os seus pessoais
create policy atalhos_ler on atalhos for select using (
  empresa_id = minha_empresa() and (
    escopo = 'empresa'
    or (escopo = 'setor' and (sou_gestor() or setor_id in (select setor_id from perfil_setores where perfil_id = auth.uid())))
    or (escopo = 'pessoal' and dono_id = auth.uid())
  ));
create policy atalhos_pessoais on atalhos for all
  using (empresa_id = minha_empresa() and escopo = 'pessoal' and dono_id = auth.uid())
  with check (empresa_id = minha_empresa() and escopo = 'pessoal' and dono_id = auth.uid());
create policy atalhos_gestor on atalhos for all
  using (empresa_id = minha_empresa() and sou_gestor() and escopo <> 'pessoal')
  with check (empresa_id = minha_empresa() and escopo <> 'pessoal');

-- =====================================================================
-- Permissões do papel da API
-- =====================================================================
grant usage on schema public to moondesk_app;
grant usage on schema auth to moondesk_app;
grant execute on function auth.uid() to moondesk_app;
grant select, insert, update, delete on all tables in schema public to moondesk_app;
grant usage, select on all sequences in schema public to moondesk_app;
-- auth.users fica fora: só a API (dona do banco) lê e grava senhas.