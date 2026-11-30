# Estrutura do painel (apps/painel/src/app)

Cada pasta de primeiro nível é um "mundo" do MoonDesk:

```
app/
├─ compartilhado/            usado por todos: login, permissões, modelos, stores, SLA, som, tema
│  └─ componentes/           peças visuais reaproveitadas (a lua do SLA)
├─ publico/                  telas sem login
│  ├─ entrar/                login e primeiro acesso
│  └─ rastreio/              página pública do chamado (/r/:codigo)
├─ plataforma/               painel ADM da equipe MoonDesk (/admin)
│  ├─ estrutura/             menu, alertas, store e tipos do /admin
│  ├─ empresas/              lista, cadastro e página de cada empresa
│  └─ paginas/               visão geral, financeiro, comunicados, configurações, equipe, registro
└─ empresa/                  painel da empresa cliente (gestor, supervisor e atendente)
   ├─ estrutura/             menu lateral e comunicados da MoonDesk
   ├─ atendimento/           fila, chat, painel do cliente, transferir, resolver (todos os papéis)
   ├─ contatos/              contatos e SLA especial por cliente
   ├─ meu-espaco/            meu perfil e meu desempenho
   └─ gestao/                só gestor e supervisor
      ├─ supervisor/         modo supervisor e gráficos
      ├─ configuracoes/      atalhos, SLA, setores, etiquetas, motivos, horário, equipe
      └─ conta/              minha conta (só o gestor)
```

Regra: se um arquivo é usado por mais de um "mundo", ele vai para `compartilhado/`.
