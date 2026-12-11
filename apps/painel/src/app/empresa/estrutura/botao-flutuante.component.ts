import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FlutuanteService } from '../../compartilhado/flutuante.service';

/**
 * Botão do modo flutuante (topo do Atendimento e do Modo supervisor).
 * Sem suporte no navegador (Firefox/Safari), vira "Ativar avisos" (notificações do sistema).
 */
@Component({
  selector: 'md-botao-flutuante',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (flut.suportado) {
      <button
        type="button"
        class="md-icone-btn borda"
        [class.destaque]="flut.aberta()"
        [attr.aria-pressed]="flut.aberta()"
        (click)="flut.alternar()"
        [attr.aria-label]="flut.aberta() ? 'Fechar modo flutuante' : 'Abrir modo flutuante'"
        [title]="flut.aberta() ? 'Fechar modo flutuante' : 'Modo flutuante: janelinha por cima dos outros programas'"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <rect x="3" y="4" width="18" height="14" rx="2"></rect>
          <rect x="12" y="10" width="7" height="6" rx="1" fill="currentColor" stroke="none"></rect>
        </svg>
      </button>
    } @else if (flut.permissaoNotificacao() === 'default') {
      <button type="button" class="md-btn pequeno" (click)="flut.pedirNotificacoes()" title="Receber aviso do sistema quando chegar chamado ou mensagem">
        Ativar avisos
      </button>
    }
  `,
})
export class BotaoFlutuanteComponent {
  readonly flut = inject(FlutuanteService);
}
