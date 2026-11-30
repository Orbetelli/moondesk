import { Route } from '@angular/router';
import { logadoGuard, painelGuard, plataformaGuard, visitanteGuard } from './core/guards';

export const appRoutes: Route[] = [
  {
    path: 'entrar',
    title: 'Entrar · MoonDesk',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./entrar/entrar.component').then((m) => m.EntrarComponent),
  },
  {
    path: 'primeiro-acesso',
    title: 'Primeiro acesso · MoonDesk',
    canActivate: [logadoGuard],
    loadComponent: () => import('./entrar/primeiro-acesso.component').then((m) => m.PrimeiroAcessoComponent),
  },
  {
    // Página pública de rastreio do cliente
    path: 'r/:codigo',
    title: 'Acompanhe seu chamado',
    loadComponent: () => import('./rastreio/rastreio.component').then((m) => m.RastreioComponent),
  },
  {
    // Painel da plataforma (equipe MoonDesk)
    path: 'admin',
    canActivate: [plataformaGuard],
    loadComponent: () => import('./admin/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      {
        path: '',
        title: 'Plataforma · MoonDesk',
        loadComponent: () => import('./admin/visao-geral.component').then((m) => m.VisaoGeralComponent),
      },
      {
        path: 'empresas',
        title: 'Empresas · MoonDesk',
        loadComponent: () => import('./admin/empresas.component').then((m) => m.EmpresasComponent),
      },
      {
        path: 'empresas/:id',
        title: 'Empresa · MoonDesk',
        loadComponent: () => import('./admin/empresa-detalhe.component').then((m) => m.EmpresaDetalheComponent),
      },
      {
        path: 'nova-empresa',
        title: 'Nova empresa · MoonDesk',
        loadComponent: () => import('./admin/nova-empresa.component').then((m) => m.NovaEmpresaComponent),
      },
      {
        path: 'registro',
        title: 'Registro · MoonDesk',
        loadComponent: () => import('./admin/registro.component').then((m) => m.RegistroComponent),
      },
    ],
  },
  {
    path: '',
    canActivate: [painelGuard],
    loadComponent: () => import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: '',
        title: 'Atendimento · MoonDesk',
        loadComponent: () => import('./painel/painel.component').then((m) => m.PainelComponent),
      },
      {
        path: 'supervisor',
        title: 'Supervisor · MoonDesk',
        loadComponent: () => import('./supervisor/supervisor.component').then((m) => m.SupervisorComponent),
      },
      {
        path: 'contatos',
        title: 'Contatos · MoonDesk',
        loadComponent: () => import('./contatos/contatos.component').then((m) => m.ContatosComponent),
      },
      {
        path: 'configuracoes',
        title: 'Configurações · MoonDesk',
        loadComponent: () => import('./configuracoes/configuracoes.component').then((m) => m.ConfiguracoesComponent),
      },
      {
        path: 'perfil',
        title: 'Meu perfil · MoonDesk',
        loadComponent: () => import('./perfil/perfil.component').then((m) => m.PerfilComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];