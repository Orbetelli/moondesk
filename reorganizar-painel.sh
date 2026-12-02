#!/usr/bin/env bash
# MoonDesk — reorganiza apps/painel/src/app por painel.
# Rode na pasta moondesk:  bash reorganizar-painel.sh
set -e
A=apps/painel/src/app
[ -f "$A/app.routes.ts" ] || { echo "Rode este script dentro da pasta moondesk."; exit 1; }
[ -d "$A/core" ] || { echo "Parece que já foi reorganizado (não achei $A/core). Nada a fazer."; exit 0; }

# Cópia de segurança, caso algo dê errado
BK="$HOME/moondesk-backup-painel-$(date +%Y%m%d-%H%M%S)"
cp -r "$A" "$BK" && echo "Cópia de segurança em: $BK"

# 1. Corrige os imports (ainda nos lugares antigos)
trocar() {  # trocar ARQUIVO ANTIGO NOVO
  sed -i "s#\([\"']\)$2\1#\1$3\1#g" "$A/$1"
}
trocar admin/admin-shell.component.ts "../core/auth.service" "__MD1__"
trocar admin/admin-shell.component.ts "__MD1__" "../../compartilhado/auth.service"
trocar admin/admin.store.ts "../core/auth.service" "__MD2__"
trocar admin/admin.store.ts "../core/config.store" "__MD3__"
trocar admin/admin.store.ts "__MD2__" "../../compartilhado/auth.service"
trocar admin/admin.store.ts "__MD3__" "../../compartilhado/config.store"
trocar admin/comunicados.component.ts "./admin.dados" "__MD4__"
trocar admin/comunicados.component.ts "./admin.store" "__MD5__"
trocar admin/comunicados.component.ts "__MD4__" "../estrutura/admin.dados"
trocar admin/comunicados.component.ts "__MD5__" "../estrutura/admin.store"
trocar admin/configuracoes-plataforma.component.ts "./admin.dados" "__MD6__"
trocar admin/configuracoes-plataforma.component.ts "./admin.store" "__MD7__"
trocar admin/configuracoes-plataforma.component.ts "__MD6__" "../estrutura/admin.dados"
trocar admin/configuracoes-plataforma.component.ts "__MD7__" "../estrutura/admin.store"
trocar admin/empresa-abas.component.ts "../core/config.store" "__MD8__"
trocar admin/empresa-abas.component.ts "./admin.dados" "__MD9__"
trocar admin/empresa-abas.component.ts "./admin.store" "__MD10__"
trocar admin/empresa-abas.component.ts "__MD8__" "../../compartilhado/config.store"
trocar admin/empresa-abas.component.ts "__MD9__" "../estrutura/admin.dados"
trocar admin/empresa-abas.component.ts "__MD10__" "../estrutura/admin.store"
trocar admin/empresa-detalhe.component.ts "./admin.dados" "__MD11__"
trocar admin/empresa-detalhe.component.ts "./admin.store" "__MD12__"
trocar admin/empresa-detalhe.component.ts "__MD11__" "../estrutura/admin.dados"
trocar admin/empresa-detalhe.component.ts "__MD12__" "../estrutura/admin.store"
trocar admin/empresas.component.ts "./admin.dados" "__MD13__"
trocar admin/empresas.component.ts "./admin.store" "__MD14__"
trocar admin/empresas.component.ts "__MD13__" "../estrutura/admin.dados"
trocar admin/empresas.component.ts "__MD14__" "../estrutura/admin.store"
trocar admin/equipe-plataforma.component.ts "../core/auth.service" "__MD15__"
trocar admin/equipe-plataforma.component.ts "./admin.dados" "__MD16__"
trocar admin/equipe-plataforma.component.ts "./admin.store" "__MD17__"
trocar admin/equipe-plataforma.component.ts "__MD15__" "../../compartilhado/auth.service"
trocar admin/equipe-plataforma.component.ts "__MD16__" "../estrutura/admin.dados"
trocar admin/equipe-plataforma.component.ts "__MD17__" "../estrutura/admin.store"
trocar admin/financeiro.component.ts "./admin.dados" "__MD18__"
trocar admin/financeiro.component.ts "./admin.store" "__MD19__"
trocar admin/financeiro.component.ts "__MD18__" "../estrutura/admin.dados"
trocar admin/financeiro.component.ts "__MD19__" "../estrutura/admin.store"
trocar admin/nova-empresa.component.ts "./admin.dados" "__MD20__"
trocar admin/nova-empresa.component.ts "./admin.store" "__MD21__"
trocar admin/nova-empresa.component.ts "__MD20__" "../estrutura/admin.dados"
trocar admin/nova-empresa.component.ts "__MD21__" "../estrutura/admin.store"
trocar admin/registro.component.ts "./admin.dados" "__MD22__"
trocar admin/registro.component.ts "./admin.store" "__MD23__"
trocar admin/registro.component.ts "__MD22__" "../estrutura/admin.dados"
trocar admin/registro.component.ts "__MD23__" "../estrutura/admin.store"
trocar admin/visao-geral.component.ts "../core/auth.service" "__MD24__"
trocar admin/visao-geral.component.ts "./admin.dados" "__MD25__"
trocar admin/visao-geral.component.ts "./admin.store" "__MD26__"
trocar admin/visao-geral.component.ts "__MD24__" "../../compartilhado/auth.service"
trocar admin/visao-geral.component.ts "__MD25__" "../estrutura/admin.dados"
trocar admin/visao-geral.component.ts "__MD26__" "../estrutura/admin.store"
trocar app.routes.ts "./core/guards" "__MD27__"
trocar app.routes.ts "./entrar/entrar.component" "__MD28__"
trocar app.routes.ts "./entrar/primeiro-acesso.component" "__MD29__"
trocar app.routes.ts "./rastreio/rastreio.component" "__MD30__"
trocar app.routes.ts "./admin/admin-shell.component" "__MD31__"
trocar app.routes.ts "./admin/visao-geral.component" "__MD32__"
trocar app.routes.ts "./admin/empresas.component" "__MD33__"
trocar app.routes.ts "./admin/empresa-detalhe.component" "__MD34__"
trocar app.routes.ts "./admin/nova-empresa.component" "__MD35__"
trocar app.routes.ts "./admin/financeiro.component" "__MD36__"
trocar app.routes.ts "./admin/comunicados.component" "__MD37__"
trocar app.routes.ts "./admin/configuracoes-plataforma.component" "__MD38__"
trocar app.routes.ts "./admin/equipe-plataforma.component" "__MD39__"
trocar app.routes.ts "./admin/registro.component" "__MD40__"
trocar app.routes.ts "./layout/shell.component" "__MD41__"
trocar app.routes.ts "./painel/painel.component" "__MD42__"
trocar app.routes.ts "./supervisor/supervisor.component" "__MD43__"
trocar app.routes.ts "./contatos/contatos.component" "__MD44__"
trocar app.routes.ts "./conta/conta.component" "__MD45__"
trocar app.routes.ts "./desempenho/desempenho.component" "__MD46__"
trocar app.routes.ts "./configuracoes/configuracoes.component" "__MD47__"
trocar app.routes.ts "./perfil/perfil.component" "__MD48__"
trocar app.routes.ts "__MD27__" "./compartilhado/guards"
trocar app.routes.ts "__MD28__" "./publico/entrar/entrar.component"
trocar app.routes.ts "__MD29__" "./publico/entrar/primeiro-acesso.component"
trocar app.routes.ts "__MD30__" "./publico/rastreio/rastreio.component"
trocar app.routes.ts "__MD31__" "./plataforma/estrutura/admin-shell.component"
trocar app.routes.ts "__MD32__" "./plataforma/paginas/visao-geral.component"
trocar app.routes.ts "__MD33__" "./plataforma/empresas/empresas.component"
trocar app.routes.ts "__MD34__" "./plataforma/empresas/empresa-detalhe.component"
trocar app.routes.ts "__MD35__" "./plataforma/empresas/nova-empresa.component"
trocar app.routes.ts "__MD36__" "./plataforma/paginas/financeiro.component"
trocar app.routes.ts "__MD37__" "./plataforma/paginas/comunicados.component"
trocar app.routes.ts "__MD38__" "./plataforma/paginas/configuracoes-plataforma.component"
trocar app.routes.ts "__MD39__" "./plataforma/paginas/equipe-plataforma.component"
trocar app.routes.ts "__MD40__" "./plataforma/paginas/registro.component"
trocar app.routes.ts "__MD41__" "./empresa/estrutura/shell.component"
trocar app.routes.ts "__MD42__" "./empresa/atendimento/painel.component"
trocar app.routes.ts "__MD43__" "./empresa/gestao/supervisor/supervisor.component"
trocar app.routes.ts "__MD44__" "./empresa/contatos/contatos.component"
trocar app.routes.ts "__MD45__" "./empresa/gestao/conta/conta.component"
trocar app.routes.ts "__MD46__" "./empresa/meu-espaco/desempenho.component"
trocar app.routes.ts "__MD47__" "./empresa/gestao/configuracoes/configuracoes.component"
trocar app.routes.ts "__MD48__" "./empresa/meu-espaco/perfil.component"
trocar configuracoes/configuracoes.component.ts "../core/auth.service" "__MD49__"
trocar configuracoes/configuracoes.component.ts "../core/chamados.store" "__MD50__"
trocar configuracoes/configuracoes.component.ts "../core/config.store" "__MD51__"
trocar configuracoes/configuracoes.component.ts "../core/models" "__MD52__"
trocar configuracoes/configuracoes.component.ts "__MD49__" "../../../compartilhado/auth.service"
trocar configuracoes/configuracoes.component.ts "__MD50__" "../../../compartilhado/chamados.store"
trocar configuracoes/configuracoes.component.ts "__MD51__" "../../../compartilhado/config.store"
trocar configuracoes/configuracoes.component.ts "__MD52__" "../../../compartilhado/models"
trocar conta/conta.component.ts "../core/auth.service" "__MD53__"
trocar conta/conta.component.ts "../core/chamados.store" "__MD54__"
trocar conta/conta.component.ts "../core/config.store" "__MD55__"
trocar conta/conta.component.ts "__MD53__" "../../../compartilhado/auth.service"
trocar conta/conta.component.ts "__MD54__" "../../../compartilhado/chamados.store"
trocar conta/conta.component.ts "__MD55__" "../../../compartilhado/config.store"
trocar contatos/contatos.component.ts "../core/auth.service" "__MD56__"
trocar contatos/contatos.component.ts "../core/chamados.store" "__MD57__"
trocar contatos/contatos.component.ts "../core/config.store" "__MD58__"
trocar contatos/contatos.component.ts "../core/models" "__MD59__"
trocar contatos/contatos.component.ts "../core/sla" "__MD60__"
trocar contatos/contatos.component.ts "../painel/novo-contato.component" "__MD61__"
trocar contatos/contatos.component.ts "__MD56__" "../../compartilhado/auth.service"
trocar contatos/contatos.component.ts "__MD57__" "../../compartilhado/chamados.store"
trocar contatos/contatos.component.ts "__MD58__" "../../compartilhado/config.store"
trocar contatos/contatos.component.ts "__MD59__" "../../compartilhado/models"
trocar contatos/contatos.component.ts "__MD60__" "../../compartilhado/sla"
trocar contatos/contatos.component.ts "__MD61__" "../atendimento/novo-contato.component"
trocar desempenho/desempenho.component.ts "../core/chamados.store" "__MD62__"
trocar desempenho/desempenho.component.ts "../core/models" "__MD63__"
trocar desempenho/desempenho.component.ts "../core/sla" "__MD64__"
trocar desempenho/desempenho.component.ts "__MD62__" "../../compartilhado/chamados.store"
trocar desempenho/desempenho.component.ts "__MD63__" "../../compartilhado/models"
trocar desempenho/desempenho.component.ts "__MD64__" "../../compartilhado/sla"
trocar entrar/entrar.component.ts "../core/auth.service" "__MD65__"
trocar entrar/entrar.component.ts "../core/tema.service" "__MD66__"
trocar entrar/entrar.component.ts "__MD65__" "../../compartilhado/auth.service"
trocar entrar/entrar.component.ts "__MD66__" "../../compartilhado/tema.service"
trocar entrar/primeiro-acesso.component.ts "../core/auth.service" "__MD67__"
trocar entrar/primeiro-acesso.component.ts "__MD67__" "../../compartilhado/auth.service"
trocar layout/comunicado-aviso.component.ts "../admin/admin.dados" "__MD68__"
trocar layout/comunicado-aviso.component.ts "../admin/admin.store" "__MD69__"
trocar layout/comunicado-aviso.component.ts "../core/auth.service" "__MD70__"
trocar layout/comunicado-aviso.component.ts "__MD68__" "../../plataforma/estrutura/admin.dados"
trocar layout/comunicado-aviso.component.ts "__MD69__" "../../plataforma/estrutura/admin.store"
trocar layout/comunicado-aviso.component.ts "__MD70__" "../../compartilhado/auth.service"
trocar layout/shell.component.ts "../core/auth.service" "__MD71__"
trocar layout/shell.component.ts "../core/models" "__MD72__"
trocar layout/shell.component.ts "../core/chamados.store" "__MD73__"
trocar layout/shell.component.ts "__MD71__" "../../compartilhado/auth.service"
trocar layout/shell.component.ts "__MD72__" "../../compartilhado/models"
trocar layout/shell.component.ts "__MD73__" "../../compartilhado/chamados.store"
trocar painel/chat.component.ts "../core/chamados.store" "__MD74__"
trocar painel/chat.component.ts "../core/config.store" "__MD75__"
trocar painel/chat.component.ts "../core/models" "__MD76__"
trocar painel/chat.component.ts "../core/sla" "__MD77__"
trocar painel/chat.component.ts "./lua.component" "__MD78__"
trocar painel/chat.component.ts "__MD74__" "../../compartilhado/chamados.store"
trocar painel/chat.component.ts "__MD75__" "../../compartilhado/config.store"
trocar painel/chat.component.ts "__MD76__" "../../compartilhado/models"
trocar painel/chat.component.ts "__MD77__" "../../compartilhado/sla"
trocar painel/chat.component.ts "__MD78__" "../../compartilhado/componentes/lua.component"
trocar painel/cliente.component.ts "../core/chamados.store" "__MD79__"
trocar painel/cliente.component.ts "../core/config.store" "__MD80__"
trocar painel/cliente.component.ts "../core/models" "__MD81__"
trocar painel/cliente.component.ts "__MD79__" "../../compartilhado/chamados.store"
trocar painel/cliente.component.ts "__MD80__" "../../compartilhado/config.store"
trocar painel/cliente.component.ts "__MD81__" "../../compartilhado/models"
trocar painel/lista-chamados.component.ts "../core/chamados.store" "__MD82__"
trocar painel/lista-chamados.component.ts "../core/models" "__MD83__"
trocar painel/lista-chamados.component.ts "../core/sla" "__MD84__"
trocar painel/lista-chamados.component.ts "./lua.component" "__MD85__"
trocar painel/lista-chamados.component.ts "__MD82__" "../../compartilhado/chamados.store"
trocar painel/lista-chamados.component.ts "__MD83__" "../../compartilhado/models"
trocar painel/lista-chamados.component.ts "__MD84__" "../../compartilhado/sla"
trocar painel/lista-chamados.component.ts "__MD85__" "../../compartilhado/componentes/lua.component"
trocar painel/lua.component.ts "../core/models" "__MD86__"
trocar painel/lua.component.ts "../core/sla" "__MD87__"
trocar painel/lua.component.ts "__MD86__" "../models"
trocar painel/lua.component.ts "__MD87__" "../sla"
trocar painel/novo-contato.component.ts "../core/chamados.store" "__MD88__"
trocar painel/novo-contato.component.ts "__MD88__" "../../compartilhado/chamados.store"
trocar painel/painel.component.ts "../core/auth.service" "__MD89__"
trocar painel/painel.component.ts "../core/chamados.store" "__MD90__"
trocar painel/painel.component.ts "../core/config.store" "__MD91__"
trocar painel/painel.component.ts "../core/som.service" "__MD92__"
trocar painel/painel.component.ts "../core/tema.service" "__MD93__"
trocar painel/painel.component.ts "__MD89__" "../../compartilhado/auth.service"
trocar painel/painel.component.ts "__MD90__" "../../compartilhado/chamados.store"
trocar painel/painel.component.ts "__MD91__" "../../compartilhado/config.store"
trocar painel/painel.component.ts "__MD92__" "../../compartilhado/som.service"
trocar painel/painel.component.ts "__MD93__" "../../compartilhado/tema.service"
trocar painel/resolver.component.ts "../core/chamados.store" "__MD94__"
trocar painel/resolver.component.ts "../core/config.store" "__MD95__"
trocar painel/resolver.component.ts "../core/models" "__MD96__"
trocar painel/resolver.component.ts "__MD94__" "../../compartilhado/chamados.store"
trocar painel/resolver.component.ts "__MD95__" "../../compartilhado/config.store"
trocar painel/resolver.component.ts "__MD96__" "../../compartilhado/models"
trocar painel/transferir.component.ts "../core/chamados.store" "__MD97__"
trocar painel/transferir.component.ts "../core/config.store" "__MD98__"
trocar painel/transferir.component.ts "../core/models" "__MD99__"
trocar painel/transferir.component.ts "__MD97__" "../../compartilhado/chamados.store"
trocar painel/transferir.component.ts "__MD98__" "../../compartilhado/config.store"
trocar painel/transferir.component.ts "__MD99__" "../../compartilhado/models"
trocar perfil/perfil.component.ts "../core/auth.service" "__MD100__"
trocar perfil/perfil.component.ts "../core/chamados.store" "__MD101__"
trocar perfil/perfil.component.ts "../core/models" "__MD102__"
trocar perfil/perfil.component.ts "../core/som.service" "__MD103__"
trocar perfil/perfil.component.ts "../core/tema.service" "__MD104__"
trocar perfil/perfil.component.ts "__MD100__" "../../compartilhado/auth.service"
trocar perfil/perfil.component.ts "__MD101__" "../../compartilhado/chamados.store"
trocar perfil/perfil.component.ts "__MD102__" "../../compartilhado/models"
trocar perfil/perfil.component.ts "__MD103__" "../../compartilhado/som.service"
trocar perfil/perfil.component.ts "__MD104__" "../../compartilhado/tema.service"
trocar rastreio/rastreio.component.ts "../core/chamados.store" "__MD105__"
trocar rastreio/rastreio.component.ts "../core/config.store" "__MD106__"
trocar rastreio/rastreio.component.ts "../core/tema.service" "__MD107__"
trocar rastreio/rastreio.component.ts "__MD105__" "../../compartilhado/chamados.store"
trocar rastreio/rastreio.component.ts "__MD106__" "../../compartilhado/config.store"
trocar rastreio/rastreio.component.ts "__MD107__" "../../compartilhado/tema.service"
trocar supervisor/supervisor.component.ts "../core/chamados.store" "__MD108__"
trocar supervisor/supervisor.component.ts "../core/config.store" "__MD109__"
trocar supervisor/supervisor.component.ts "../core/models" "__MD110__"
trocar supervisor/supervisor.component.ts "../core/sla" "__MD111__"
trocar supervisor/supervisor.component.ts "../painel/lua.component" "__MD112__"
trocar supervisor/supervisor.component.ts "__MD108__" "../../../compartilhado/chamados.store"
trocar supervisor/supervisor.component.ts "__MD109__" "../../../compartilhado/config.store"
trocar supervisor/supervisor.component.ts "__MD110__" "../../../compartilhado/models"
trocar supervisor/supervisor.component.ts "__MD111__" "../../../compartilhado/sla"
trocar supervisor/supervisor.component.ts "__MD112__" "../../../compartilhado/componentes/lua.component"

# 2. Move os arquivos para as pastas novas
mover() {  # mover ANTIGO NOVO
  if [ -f "$A/$1" ]; then mkdir -p "$(dirname "$A/$2")"; mv "$A/$1" "$A/$2"; fi
}
mover admin/admin-alertas.component.ts plataforma/estrutura/admin-alertas.component.ts
mover admin/admin-shell.component.ts plataforma/estrutura/admin-shell.component.ts
mover admin/admin.dados.ts plataforma/estrutura/admin.dados.ts
mover admin/admin.store.ts plataforma/estrutura/admin.store.ts
mover admin/comunicados.component.ts plataforma/paginas/comunicados.component.ts
mover admin/configuracoes-plataforma.component.ts plataforma/paginas/configuracoes-plataforma.component.ts
mover admin/empresa-abas.component.ts plataforma/empresas/empresa-abas.component.ts
mover admin/empresa-detalhe.component.ts plataforma/empresas/empresa-detalhe.component.ts
mover admin/empresas.component.ts plataforma/empresas/empresas.component.ts
mover admin/equipe-plataforma.component.ts plataforma/paginas/equipe-plataforma.component.ts
mover admin/financeiro.component.ts plataforma/paginas/financeiro.component.ts
mover admin/nova-empresa.component.ts plataforma/empresas/nova-empresa.component.ts
mover admin/registro.component.ts plataforma/paginas/registro.component.ts
mover admin/visao-geral.component.ts plataforma/paginas/visao-geral.component.ts
mover configuracoes/configuracoes.component.html empresa/gestao/configuracoes/configuracoes.component.html
mover configuracoes/configuracoes.component.ts empresa/gestao/configuracoes/configuracoes.component.ts
mover conta/conta.component.ts empresa/gestao/conta/conta.component.ts
mover contatos/contatos.component.html empresa/contatos/contatos.component.html
mover contatos/contatos.component.ts empresa/contatos/contatos.component.ts
mover core/auth.service.ts compartilhado/auth.service.ts
mover core/chamados.store.ts compartilhado/chamados.store.ts
mover core/config.store.ts compartilhado/config.store.ts
mover core/guards.ts compartilhado/guards.ts
mover core/models.ts compartilhado/models.ts
mover core/sla.ts compartilhado/sla.ts
mover core/som.service.ts compartilhado/som.service.ts
mover core/tema.service.ts compartilhado/tema.service.ts
mover desempenho/desempenho.component.ts empresa/meu-espaco/desempenho.component.ts
mover entrar/entrar.component.html publico/entrar/entrar.component.html
mover entrar/entrar.component.ts publico/entrar/entrar.component.ts
mover entrar/primeiro-acesso.component.html publico/entrar/primeiro-acesso.component.html
mover entrar/primeiro-acesso.component.ts publico/entrar/primeiro-acesso.component.ts
mover layout/comunicado-aviso.component.ts empresa/estrutura/comunicado-aviso.component.ts
mover layout/shell.component.html empresa/estrutura/shell.component.html
mover layout/shell.component.ts empresa/estrutura/shell.component.ts
mover painel/chat.component.html empresa/atendimento/chat.component.html
mover painel/chat.component.ts empresa/atendimento/chat.component.ts
mover painel/cliente.component.ts empresa/atendimento/cliente.component.ts
mover painel/lista-chamados.component.html empresa/atendimento/lista-chamados.component.html
mover painel/lista-chamados.component.ts empresa/atendimento/lista-chamados.component.ts
mover painel/lua.component.ts compartilhado/componentes/lua.component.ts
mover painel/novo-contato.component.html empresa/atendimento/novo-contato.component.html
mover painel/novo-contato.component.ts empresa/atendimento/novo-contato.component.ts
mover painel/painel.component.html empresa/atendimento/painel.component.html
mover painel/painel.component.ts empresa/atendimento/painel.component.ts
mover painel/resolver.component.ts empresa/atendimento/resolver.component.ts
mover painel/transferir.component.html empresa/atendimento/transferir.component.html
mover painel/transferir.component.ts empresa/atendimento/transferir.component.ts
mover perfil/perfil.component.html empresa/meu-espaco/perfil.component.html
mover perfil/perfil.component.ts empresa/meu-espaco/perfil.component.ts
mover rastreio/rastreio.component.html publico/rastreio/rastreio.component.html
mover rastreio/rastreio.component.ts publico/rastreio/rastreio.component.ts
mover supervisor/grafico.component.ts empresa/gestao/supervisor/grafico.component.ts
mover supervisor/supervisor.component.html empresa/gestao/supervisor/supervisor.component.html
mover supervisor/supervisor.component.ts empresa/gestao/supervisor/supervisor.component.ts

# 3. Apaga as pastas antigas que ficaram vazias
find "$A" -type d -empty -delete


# 4. Mapa das pastas, para consultar no VS Code
cat > "$A/ESTRUTURA.md" <<'FIM'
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
FIM

echo "Pronto! Estrutura nova:"
find "$A" -type d | sort | sed "s#^$A#app#"
