import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FaseLua } from '../core/models';
import { COR_FASE } from '../core/sla';

let sequencia = 0;

/** Ícone da lua que representa a fase do SLA do chamado. */
@Component({
  selector: 'md-lua',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.width]="tamanho()" [attr.height]="tamanho()" viewBox="0 0 32 32" aria-hidden="true">
      @switch (fase()) {
        @case ('pausado') {
          <circle cx="16" cy="16" r="12" stroke-width="1.5"
            [style.fill]="'var(--md-luna-fundo)'" [style.stroke]="'var(--md-luna-borda)'"></circle>
          <path d="M13 11v10M19 11v10" stroke-width="2.4" stroke-linecap="round"
            [style.stroke]="'var(--md-luna-texto)'"></path>
        }
        @case ('nova') {
          <circle cx="16" cy="16" r="11" stroke-width="2"
            [style.fill]="'var(--md-fundo)'" [style.stroke]="'var(--md-lua-nova)'"></circle>
        }
        @default {
          <defs>
            <clipPath [attr.id]="clipId"><circle cx="16" cy="16" r="12"></circle></clipPath>
          </defs>
          <circle cx="16" cy="16" r="12" [style.fill]="'var(--md-sombra-lua)'"></circle>
          <g [attr.clip-path]="'url(#' + clipId + ')'">
            @if (fase() === 'meia') {
              <rect x="4" y="4" width="12" height="24" [style.fill]="cor()"></rect>
            } @else {
              <circle cx="16" cy="16" r="12" [style.fill]="cor()"></circle>
              <circle cy="16" r="12" [attr.cx]="sombraX()" [style.fill]="'var(--md-sombra-lua)'"></circle>
            }
          </g>
        }
      }
    </svg>
  `,
  styles: [':host { display: inline-flex; flex: none; }'],
})
export class LuaComponent {
  readonly fase = input.required<FaseLua>();
  readonly tamanho = input(28);

  readonly clipId = `md-lua-${sequencia++}`;
  readonly cor = computed(() => COR_FASE[this.fase()]);
  readonly sombraX = computed(() => {
    switch (this.fase()) {
      case 'minguante':
        return 34;
      case 'crescente':
        return 22;
      default:
        return 60; // cheia / resolvido: sem sombra
    }
  });
}