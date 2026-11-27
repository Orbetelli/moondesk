import { Route } from '@angular/router';
import { logadoGuard, painelGuard, visitanteGuard } from './core/guards';

export const appRoutes: Route[] = [
  {
    path: 'entrar',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./entrar/entrar.component').then((m) => m.EntrarComponent),
  },
  {
    path: 'primeiro-acesso',
    canActivate: [logadoGuard],
    loadComponent: () => import('./entrar/primeiro-acesso.component').then((m) => m.PrimeiroAcessoComponent),
  },
  {
    // Página pública de rastreio do cliente
    path: 'r/:codigo',
    loadComponent: () => import('./rastreio/rastreio.component').then((m) => m.RastreioComponent),
  },
  {
    path: '',
    canActivate: [painelGuard],
    loadComponent: () => import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', loadComponent: () => import('./painel/painel.component').then((m) => m.PainelComponent) },
      { path: 'contatos', loadComponent: () => import('./contatos/contatos.component').then((m) => m.ContatosComponent) },
      {
        path: 'configuracoes',
        loadComponent: () => import('./configuracoes/configuracoes.component').then((m) => m.ConfiguracoesComponent),
      },
      { path: 'perfil', loadComponent: () => import('./perfil/perfil.component').then((m) => m.PerfilComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];