import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Recurso, planoMinimo } from '../planos';

/**
 * Selo de recurso fora do plano: cadeado + "Plano Lua Nova".
 * Uso: <md-cadeado recurso="slaEtiqueta" />
 */
@Component({
  selector: 'md-cadeado',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="md-cadeado" [title]="'Disponível a partir do plano ' + plano().nome">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" rx="2"></rect>
        <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
      </svg>
      {{ curto() ? plano().nome : 'Disponível no plano ' + plano().nome }}
    </span>
  `,
  styles: [
    `
      .md-cadeado {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 8px;
        border-radius: 999px;
        border: 1px dashed var(--md-borda, currentColor);
        color: var(--md-texto-suave);
        font-size: 12px;
        font-weight: 500;
        white-space: nowrap;
      }
    `,
  ],
})
export class CadeadoComponent {
  readonly recurso = input.required<Recurso>();
  /** true = só o nome do plano ("Lua Nova"). */
  readonly curto = input(false);
  readonly plano = computed(() => planoMinimo(this.recurso()));
}
