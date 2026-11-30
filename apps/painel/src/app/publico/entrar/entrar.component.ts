import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../compartilhado/auth.service';
import { TemaService } from '../../compartilhado/tema.service';

@Component({
  selector: 'md-entrar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entrar.component.html',
})
export class EntrarComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly tema = inject(TemaService);

  readonly email = signal('');
  readonly senha = signal('');
  readonly mostrarSenha = signal(false);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  async entrar(e: Event): Promise<void> {
    e.preventDefault();
    if (this.carregando()) return;

    if (!this.email().trim() || !this.senha()) {
      this.erro.set('Preencha e-mail e senha.');
      return;
    }

    this.carregando.set(true);
    this.erro.set(null);
    const falha = await this.auth.entrar(this.email().trim(), this.senha());
    this.carregando.set(false);

    if (falha) {
      this.erro.set(falha);
      return;
    }
    await this.router.navigateByUrl(this.auth.perfil()?.trocar_senha ? '/primeiro-acesso' : '/');
  }
}