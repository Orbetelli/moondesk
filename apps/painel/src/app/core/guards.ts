import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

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