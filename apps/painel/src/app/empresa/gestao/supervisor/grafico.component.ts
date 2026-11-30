import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface FatiaGrafico {
  rotulo: string;
  valor: number;
  cor: string;
}

export type TipoGrafico = 'rosca' | 'pizza' | 'barras';

interface Arco {
  rotulo: string;
  valor: number;
  cor: string;
  d: string;
  cheio: boolean;
}

const CX = 60;
const CY = 60;
const R_FORA = 56;
const R_DENTRO = 36;

function ponto(r: number, ang: number): string {
  return `${(CX + r * Math.cos(ang)).toFixed(2)} ${(CY + r * Math.sin(ang)).toFixed(2)}`;
}

/** Gráfico simples em SVG: rosca, pizza ou barras horizontais. Sem biblioteca. */
@Component({
  selector: 'md-grafico',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total() === 0) {
      <p class="md-graf-vazio">Sem chamados para mostrar agora.</p>
    } @else if (tipo() === 'barras') {
      <ul class="md-graf-barras">
        @for (d of dados(); track d.rotulo) {
          <li [title]="d.rotulo + ': ' + d.valor">
            <span class="md-graf-rotulo">{{ d.rotulo }}</span>
            <span class="md-graf-trilho">
              <span class="md-graf-barra" [style.width.%]="(d.valor / maximo()) * 100" [style.background]="d.cor"></span>
            </span>
            <span class="md-graf-valor md-contador">{{ d.valor }}</span>
          </li>
        }
      </ul>
    } @else {
      <div class="md-graf-circular">
        <svg viewBox="0 0 120 120" role="img" [attr.aria-label]="resumo()">
          @for (a of arcos(); track a.rotulo) {
            @if (a.cheio) {
              @if (tipo() === 'rosca') {
                <circle class="md-graf-fatia" cx="60" cy="60" r="46" fill="none" stroke-width="20" [style.stroke]="a.cor">
                  <title>{{ a.rotulo }}: {{ a.valor }}</title>
                </circle>
              } @else {
                <circle class="md-graf-fatia" cx="60" cy="60" r="56" [style.fill]="a.cor">
                  <title>{{ a.rotulo }}: {{ a.valor }}</title>
                </circle>
              }
            } @else {
              <path class="md-graf-fatia" [attr.d]="a.d" [style.fill]="a.cor">
                <title>{{ a.rotulo }}: {{ a.valor }}</title>
              </path>
            }
          }
          @if (tipo() === 'rosca') {
            <text class="md-graf-total" x="60" y="62" text-anchor="middle">{{ total() }}</text>
            <text class="md-graf-sub" x="60" y="76" text-anchor="middle">chamados</text>
          }
        </svg>
        <ul class="md-graf-legenda">
          @for (d of dados(); track d.rotulo) {
            <li>
              <span class="md-graf-ponto" [style.background]="d.cor"></span>
              <span class="md-graf-rotulo">{{ d.rotulo }}</span>
              <span class="md-contador">{{ d.valor }}</span>
              <span class="md-graf-pct">{{ pct(d.valor) }}%</span>
            </li>
          }
        </ul>
      </div>
    }
  `,
})
export class GraficoComponent {
  readonly dados = input.required<FatiaGrafico[]>();
  readonly tipo = input<TipoGrafico>('rosca');

  readonly total = computed(() => this.dados().reduce((s, d) => s + d.valor, 0));
  readonly maximo = computed(() => Math.max(1, ...this.dados().map((d) => d.valor)));

  readonly resumo = computed(() => this.dados().map((d) => `${d.rotulo}: ${d.valor}`).join(', '));

  readonly arcos = computed<Arco[]>(() => {
    const total = this.total();
    const dentro = this.tipo() === 'rosca' ? R_DENTRO : 0;
    const comValor = this.dados().filter((d) => d.valor > 0);
    let inicio = -Math.PI / 2;

    return comValor.map((d) => {
      const fim = inicio + (d.valor / total) * Math.PI * 2;
      const grande = fim - inicio > Math.PI ? 1 : 0;
      const caminho =
        dentro > 0
          ? `M ${ponto(R_FORA, inicio)} A ${R_FORA} ${R_FORA} 0 ${grande} 1 ${ponto(R_FORA, fim)} ` +
            `L ${ponto(dentro, fim)} A ${dentro} ${dentro} 0 ${grande} 0 ${ponto(dentro, inicio)} Z`
          : `M ${CX} ${CY} L ${ponto(R_FORA, inicio)} A ${R_FORA} ${R_FORA} 0 ${grande} 1 ${ponto(R_FORA, fim)} Z`;
      const arco: Arco = { ...d, d: caminho, cheio: comValor.length === 1 };
      inicio = fim;
      return arco;
    });
  });

  pct(valor: number): number {
    return Math.round((valor / (this.total() || 1)) * 100);
  }
}