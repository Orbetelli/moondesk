import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ChamadosStore } from '../core/chamados.store';

/** Estrutura das telas logadas: menu lateral + página atual + aviso flutuante. */
@Component({
  selector: 'md-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly store = inject(ChamadosStore);
  private readonly router = inject(Router);

  readonly inicial = computed(() => (this.auth.perfil()?.nome ?? '?').trim().charAt(0).toUpperCase());
  readonly gestor = computed(() => this.auth.perfil()?.papel !== 'atendente');
  readonly plataforma = computed(() => !!this.auth.perfil()?.plataforma);

  async sair(): Promise<void> {
    await this.auth.sair();
    await this.router.navigateByUrl('/entrar');
  }
}
