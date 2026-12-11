import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, PapelEmpresa } from './auth.service';
import { ConfigStore } from './config.store';
import { Recurso } from './planos';

/** Painel: precisa estar logado e já ter trocado a senha inicial. */
export const painelGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();

  if (!auth.sessao() || !auth.perfil()) return router.createUrlTree(['/entrar']);
  if (auth.perfil()?.trocar_senha) return router.createUrlTree(['/primeiro-acesso']);
  return true;
};

/** Troca de senha: precisa estar logado. */
export const logadoGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();
  return auth.sessao() ? true : router.createUrlTree(['/entrar']);
};

/** Tela de login: quem já está logado vai direto para o painel. */
export const visitanteGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();
  return auth.sessao() && auth.perfil() ? router.createUrlTree(['/']) : true;
};

/** Painel da plataforma (/admin): só para a equipe MoonDesk. */
export const plataformaGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();

  const perfil = auth.perfil();
  if (!auth.sessao() || !perfil) return router.createUrlTree(['/entrar']);
  if (perfil.trocar_senha) return router.createUrlTree(['/primeiro-acesso']);
  return perfil.plataforma ? true : router.createUrlTree(['/']);
};

/** Telas só para alguns papéis da empresa. Ex.: canActivate: [painelGuard, papelGuard('admin', 'supervisor')] */
export function papelGuard(...papeis: PapelEmpresa[]): CanActivateFn {
  return async () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.aguardar();
    const papel = auth.papel();
    return papel && papeis.includes(papel) ? true : router.createUrlTree(['/']);
  };
}

/** Telas do /admin que só o Dono da plataforma abre (financeiro, configurações, equipe). */
export const plataformaDonoGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();
  return auth.perfil()?.plataforma === 'dono' ? true : router.createUrlTree(['/admin']);
};

/** Telas que dependem do plano. Ex.: canActivate: [planoGuard('supervisor')] — sem o recurso, volta para o Atendimento. */
export function planoGuard(recurso: Recurso): CanActivateFn {
  return async () => {
    const config = inject(ConfigStore);
    const router = inject(Router);
    await inject(AuthService).aguardar();
    await config.aguardarEmpresa();
    return config.tem(recurso) ? true : router.createUrlTree(['/']);
  };
}
