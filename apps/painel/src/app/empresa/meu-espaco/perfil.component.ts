import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../compartilhado/auth.service';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ROTULO_PAPEL } from '../../compartilhado/models';
import { SomService } from '../../compartilhado/som.service';
import { TemaService } from '../../compartilhado/tema.service';
import { MeusAtalhosComponent } from './meus-atalhos.component';

@Component({
  selector: 'md-perfil',
  standalone: true,
  imports: [MeusAtalhosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  templateUrl: './perfil.component.html',
})
export class PerfilComponent {
  readonly auth = inject(AuthService);
  readonly tema = inject(TemaService);
  readonly som = inject(SomService);
  private readonly store = inject(ChamadosStore);

  readonly papel = computed(() => {
    const p = this.auth.papel();
    return p ? ROTULO_PAPEL[p] : '';
  });
  readonly inicial = computed(() => (this.auth.perfil()?.nome ?? '?').trim().charAt(0).toUpperCase());

  // Troca de senha
  readonly senha = signal('');
  readonly confirmar = signal('');
  readonly salvandoSenha = signal(false);
  readonly erroSenha = signal<string | null>(null);

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  async trocarSenha(e: Event): Promise<void> {
    e.preventDefault();
    if (this.senha().length < 8) return this.erroSenha.set('A senha precisa ter pelo menos 8 caracteres.');
    if (this.senha() !== this.confirmar()) return this.erroSenha.set('As senhas não são iguais.');

    this.salvandoSenha.set(true);
    this.erroSenha.set(null);
    const falha = await this.auth.trocarSenha(this.senha());
    this.salvandoSenha.set(false);

    if (falha) return this.erroSenha.set(falha);
    this.senha.set('');
    this.confirmar.set('');
    this.store.avisar('Senha alterada.');
  }
}
