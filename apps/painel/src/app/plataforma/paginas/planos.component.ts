import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  ChaveLimite,
  LISTA_PLANOS,
  RECURSOS_PRONTOS,
  ROTULO_LIMITE,
  ROTULO_RECURSO,
  Recurso,
  textoLimite,
} from '../../compartilhado/planos';
import { reais } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

/**
 * /admin/planos — o que cada plano tem e até onde vai.
 * Só leitura: o catálogo fica em compartilhado/planos.ts, o mesmo que o painel da empresa usa.
 */
@Component({
  selector: 'md-admin-planos',
  host: { class: 'md-pagina' },
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Planos <span>· {{ planos.length }}</span></h1>
      </header>
      <p class="md-suave" style="margin: 0">
        O plano escolhido no contrato define o que a empresa pode usar e os limites. Avulsos e acessos extras são ajustados na
        página de cada empresa. Tudo que não está nesta lista, todo plano tem (atendimento, SLA em lua, modo flutuante, rastreio).
      </p>

      <div class="ad-tabela-caixa">
        <table class="ad-tabela ad-tabela-planos">
          <thead>
            <tr>
              <th></th>
              @for (p of planos; track p.id) {
                <th>
                  <span class="ad-plano-chip" [attr.data-plano]="p.id">{{ p.nome }}</span>
                </th>
              }
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Preço sugerido</td>
              @for (p of planos; track p.id) {
                <td class="ad-num">{{ reais(p.precoSugerido) }}/mês</td>
              }
            </tr>
            <tr>
              <td>Empresas neste plano</td>
              @for (p of porPlano(); track p.plano.id) {
                <td class="ad-num">{{ p.empresas }}</td>
              }
            </tr>
            <tr>
              <td>Para quem</td>
              @for (p of planos; track p.id) {
                <td>{{ p.publico }}</td>
              }
            </tr>
            <tr class="ad-grupo"><td [attr.colspan]="planos.length + 1">Limites</td></tr>
            @for (c of chavesLimite; track c) {
              <tr>
                <td>{{ rotuloLimite[c] }}</td>
                @for (p of planos; track p.id) {
                  <td class="ad-num">{{ texto(c, p.limites[c]) }}</td>
                }
              </tr>
            }
            <tr class="ad-grupo"><td [attr.colspan]="planos.length + 1">Recursos</td></tr>
            @for (r of recursos; track r) {
              <tr>
                <td>
                  {{ rotuloRecurso[r] }}
                  @if (!prontos.includes(r)) {
                    <span class="md-suave">· em breve</span>
                  }
                </td>
                @for (p of planos; track p.id) {
                  <td [attr.aria-label]="p.recursos.includes(r) ? 'tem' : 'não tem'">{{ p.recursos.includes(r) ? '✓' : '—' }}</td>
                }
              </tr>
            }
            <tr>
              <td>Suporte</td>
              @for (p of planos; track p.id) {
                <td>{{ p.suporte }}</td>
              }
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  `,
  styles: [
    `
      .ad-tabela-planos td:not(:first-child),
      .ad-tabela-planos th:not(:first-child) {
        text-align: center;
      }
      .ad-tabela-planos tbody tr {
        cursor: default;
      }
      .ad-tabela-planos .ad-grupo td {
        font-weight: 600;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--md-texto-suave);
        background: var(--md-elevado);
      }
    `,
  ],
})
export class PlanosComponent {
  private readonly store = inject(AdminStore);

  readonly planos = LISTA_PLANOS;
  readonly porPlano = computed(() => this.store.indicadores().porPlano);
  readonly chavesLimite = Object.keys(ROTULO_LIMITE) as ChaveLimite[];
  readonly rotuloLimite = ROTULO_LIMITE;
  readonly recursos = Object.keys(ROTULO_RECURSO) as Recurso[];
  readonly rotuloRecurso = ROTULO_RECURSO;
  readonly prontos = RECURSOS_PRONTOS;
  readonly reais = reais;

  texto(c: ChaveLimite, v: number | null): string {
    return textoLimite(c, v);
  }
}
