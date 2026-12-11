import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ConfigStore } from '../../compartilhado/config.store';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService, PapelEmpresa } from '../../compartilhado/auth.service';
import { ROTULO_PAPEL } from '../../compartilhado/models';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ComunicadoAvisoComponent } from './comunicado-aviso.component';
import { FlutuanteComponent } from './flutuante.component';

/** Estrutura das telas logadas: menu lateral + página atual + aviso flutuante. */
@Component({
  selector: 'md-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ComunicadoAvisoComponent, FlutuanteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
  styles: [
    `
      .md-ver-como {
        position: fixed;
        left: 76px;
        bottom: 12px;
        z-index: 30;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px 6px 12px;
        border-radius: 999px;
        border: 1px dashed var(--md-borda);
        background: var(--md-superficie);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
        font-size: 12px;
        color: var(--md-texto-medio);
      }
      .md-ver-como.simulando {
        border-style: solid;
        border-color: var(--md-destaque);
        color: var(--md-texto);
      }
      .md-ver-como select {
        min-height: 30px;
        border-radius: 999px;
        border: 1px solid var(--md-borda);
        background: var(--md-fundo);
        color: var(--md-texto);
        padding: 0 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);
  private readonly router = inject(Router);

  readonly inicial = computed(() => (this.auth.perfil()?.nome ?? '?').trim().charAt(0).toUpperCase());
  readonly pode = this.auth.pode;
  readonly papeis: { valor: PapelEmpresa; rotulo: string }[] = (['admin', 'supervisor', 'atendente'] as PapelEmpresa[]).map(
    (valor) => ({ valor, rotulo: ROTULO_PAPEL[valor] }),
  );
  readonly plataforma = computed(() => !!this.auth.perfil()?.plataforma);

  /** "Ver como…" (só em desenvolvimento): troca o papel e volta para o atendimento. */
  async verComo(e: Event): Promise<void> {
    this.auth.definirVerComo((e.target as HTMLSelectElement).value as PapelEmpresa);
    await this.router.navigateByUrl('/');
  }

  async sair(): Promise<void> {
    await this.auth.sair();
    await this.router.navigateByUrl('/entrar');
  }
}
