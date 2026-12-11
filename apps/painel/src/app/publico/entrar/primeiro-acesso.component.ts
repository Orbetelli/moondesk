import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../compartilhado/auth.service';

@Component({
  selector: 'md-primeiro-acesso',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './primeiro-acesso.component.html',
})
export class PrimeiroAcessoComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly senha = signal('');
  readonly confirmar = signal('');
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  readonly forteSuficiente = computed(() => this.senha().length >= 8);
  readonly iguais = computed(() => this.senha() === this.confirmar());

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  async salvar(e: Event): Promise<void> {
    e.preventDefault();
    if (this.carregando()) return;
    if (!this.forteSuficiente()) {
      this.erro.set('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (!this.iguais()) {
      this.erro.set('As senhas não são iguais.');
      return;
    }

    this.carregando.set(true);
    this.erro.set(null);
    const falha = await this.auth.trocarSenha(this.senha());
    this.carregando.set(false);

    if (falha) {
      this.erro.set(falha);
      return;
    }
    await this.router.navigateByUrl(this.auth.paginaInicial());
  }

  async sair(): Promise<void> {
    await this.auth.sair();
    await this.router.navigateByUrl('/entrar');
  }
}
