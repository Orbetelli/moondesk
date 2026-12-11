import { Route } from '@angular/router';
import { logadoGuard, painelGuard, papelGuard, planoGuard, plataformaDonoGuard, plataformaGuard, visitanteGuard } from './compartilhado/guards';

export const appRoutes: Route[] = [
  {
    path: 'entrar',
    title: 'Entrar · MoonDesk',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./publico/entrar/entrar.component').then((m) => m.EntrarComponent),
  },
  {
    path: 'primeiro-acesso',
    title: 'Primeiro acesso · MoonDesk',
    canActivate: [logadoGuard],
    loadComponent: () => import('./publico/entrar/primeiro-acesso.component').then((m) => m.PrimeiroAcessoComponent),
  },
  {
    // Página pública de rastreio do cliente
    path: 'r/:codigo',
    title: 'Acompanhe seu chamado',
    loadComponent: () => import('./publico/rastreio/rastreio.component').then((m) => m.RastreioComponent),
  },
  {
    // Painel da plataforma (equipe MoonDesk)
    path: 'admin',
    canActivate: [plataformaGuard],
    loadComponent: () => import('./plataforma/estrutura/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      {
        path: '',
        title: 'Plataforma · MoonDesk',
        loadComponent: () => import('./plataforma/paginas/visao-geral.component').then((m) => m.VisaoGeralComponent),
      },
      {
        path: 'empresas',
        title: 'Empresas · MoonDesk',
        loadComponent: () => import('./plataforma/empresas/empresas.component').then((m) => m.EmpresasComponent),
      },
      {
        path: 'empresas/:id',
        title: 'Empresa · MoonDesk',
        loadComponent: () => import('./plataforma/empresas/empresa-detalhe.component').then((m) => m.EmpresaDetalheComponent),
      },
      {
        path: 'nova-empresa',
        title: 'Nova empresa · MoonDesk',
        loadComponent: () => import('./plataforma/empresas/nova-empresa.component').then((m) => m.NovaEmpresaComponent),
      },
      {
        path: 'planos',
        title: 'Planos · MoonDesk',
        loadComponent: () => import('./plataforma/paginas/planos.component').then((m) => m.PlanosComponent),
      },
      {
        path: 'financeiro',
        title: 'Financeiro · MoonDesk',
        canActivate: [plataformaDonoGuard],
        loadComponent: () => import('./plataforma/paginas/financeiro.component').then((m) => m.FinanceiroComponent),
      },
      {
        path: 'comunicados',
        title: 'Comunicados · MoonDesk',
        loadComponent: () => import('./plataforma/paginas/comunicados.component').then((m) => m.ComunicadosComponent),
      },
      {
        path: 'configuracoes',
        title: 'Configurações da plataforma · MoonDesk',
        canActivate: [plataformaDonoGuard],
        loadComponent: () =>
          import('./plataforma/paginas/configuracoes-plataforma.component').then((m) => m.ConfiguracoesPlataformaComponent),
      },
      {
        path: 'equipe',
        title: 'Equipe MoonDesk · MoonDesk',
        canActivate: [plataformaDonoGuard],
        loadComponent: () => import('./plataforma/paginas/equipe-plataforma.component').then((m) => m.EquipePlataformaComponent),
      },
      {
        path: 'registro',
        title: 'Registro · MoonDesk',
        loadComponent: () => import('./plataforma/paginas/registro.component').then((m) => m.RegistroComponent),
      },
    ],
  },
  {
    path: '',
    canActivate: [painelGuard],
    loadComponent: () => import('./empresa/estrutura/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: '',
        title: 'Atendimento · MoonDesk',
        loadComponent: () => import('./empresa/atendimento/painel.component').then((m) => m.PainelComponent),
      },
      {
        path: 'supervisor',
        title: 'Supervisor · MoonDesk',
        canActivate: [papelGuard('admin', 'supervisor'), planoGuard('supervisor')],
        loadComponent: () => import('./empresa/gestao/supervisor/supervisor.component').then((m) => m.SupervisorComponent),
      },
      {
        path: 'contatos',
        title: 'Contatos · MoonDesk',
        loadComponent: () => import('./empresa/contatos/contatos.component').then((m) => m.ContatosComponent),
      },
      {
        path: 'conta',
        title: 'Minha conta · MoonDesk',
        canActivate: [papelGuard('admin')],
        loadComponent: () => import('./empresa/gestao/conta/conta.component').then((m) => m.ContaComponent),
      },
      {
        path: 'desempenho',
        title: 'Meu desempenho · MoonDesk',
        loadComponent: () => import('./empresa/meu-espaco/desempenho.component').then((m) => m.DesempenhoComponent),
      },
      {
        path: 'configuracoes',
        title: 'Configurações · MoonDesk',
        canActivate: [papelGuard('admin', 'supervisor')],
        loadComponent: () => import('./empresa/gestao/configuracoes/configuracoes.component').then((m) => m.ConfiguracoesComponent),
      },
      {
        path: 'perfil',
        title: 'Meu perfil · MoonDesk',
        loadComponent: () => import('./empresa/meu-espaco/perfil.component').then((m) => m.PerfilComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
