import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../compartilhado/auth.service';
import { SEGMENTOS, reais, dataHoraBr, diasAte } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

/** /admin — números da plataforma e o que precisa de atenção hoje. */
@Component({
  selector: 'md-admin-visao-geral',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Olá, {{ nome() }} <span>· plataforma MoonDesk</span></h1>
        <span class="md-espaco"></span>
        <a class="md-btn primario" routerLink="/admin/nova-empresa">Nova empresa</a>
      </header>

      <section class="ad-numeros" aria-label="Números da plataforma">
        <div class="ad-numero"><strong>{{ i().ativas }}</strong><span>Empresas ativas</span></div>
        <div class="ad-numero"><strong>{{ i().emTeste }}</strong><span>Em teste grátis</span></div>
        <div class="ad-numero"><strong>{{ i().suspensas }}</strong><span>Suspensas</span></div>
        <div class="ad-numero"><strong>{{ i().atendentes }}</strong><span>Atendentes usando</span></div>
        <div class="ad-numero"><strong>{{ reais(store.financeiro().mrr) }}</strong><span>Faturamento mensal</span></div>
        <div class="ad-numero">
          <strong [style.color]="store.financeiro().atrasado > 0 ? 'var(--md-alarme)' : null">{{ reais(store.financeiro().atrasado) }}</strong>
          <span>Em atraso</span>
        </div>
      </section>

      <div class="ad-grade">
        <section class="ad-cartao">
          <h2>Testes acabando <span class="md-suave">· até 3 dias</span></h2>
          @if (i().testesAcabando.length === 0) {
            <p class="ad-vazio">Nenhum teste acabando.</p>
          } @else {
            <ul class="ad-lista">
              @for (e of i().testesAcabando; track e.id) {
                <li>
                  <a [routerLink]="['/admin/empresas', e.id]">{{ e.nomeFantasia }}</a>
                  <span class="md-espaco"></span>
                  <span class="md-suave">{{ quando(e.testeAte!) }}</span>
                </li>
              }
            </ul>
          }
        </section>

        <section class="ad-cartao">
          <h2>Convites não aceitos</h2>
          @if (i().convitesPendentes.length === 0) {
            <p class="ad-vazio">Todos os responsáveis já entraram.</p>
          } @else {
            <ul class="ad-lista">
              @for (e of i().convitesPendentes; track e.id) {
                <li>
                  <a [routerLink]="['/admin/empresas', e.id]">{{ e.nomeFantasia }}</a>
                  <span class="md-suave">{{ e.responsavel.email }}</span>
                  <span class="md-espaco"></span>
                  <button type="button" class="md-btn pequeno" (click)="store.reenviarConvite(e.id)">Reenviar</button>
                </li>
              }
            </ul>
          }
        </section>

        <section class="ad-cartao">
          <h2>No limite de atendentes</h2>
          @if (i().noLimite.length === 0) {
            <p class="ad-vazio">Nenhuma empresa no limite.</p>
          } @else {
            <ul class="ad-lista">
              @for (e of i().noLimite; track e.id) {
                <li>
                  <a [routerLink]="['/admin/empresas', e.id]">{{ e.nomeFantasia }}</a>
                  <span class="md-espaco"></span>
                  <span class="ad-num md-suave">{{ e.atendentesAtivos }} de {{ e.limiteAtendentes }}</span>
                </li>
              }
            </ul>
          }
        </section>

        <section class="ad-cartao">
          <h2>Por plano <span class="md-espaco"></span><a class="md-btn pequeno" routerLink="/admin/planos">Ver os planos</a></h2>
          <ul class="ad-lista">
            @for (p of store.indicadores().porPlano; track p.plano.id) {
              <li>
                <span class="ad-plano-chip" [attr.data-plano]="p.plano.id">{{ p.plano.nome }}</span>
                <span class="md-espaco"></span>
                <span class="ad-num">{{ p.empresas }} {{ p.empresas === 1 ? 'empresa' : 'empresas' }}</span>
                @if (store.souDono()) {
                  <span class="ad-num md-suave">· {{ reaisPlano(p.faturamento) }}/mês</span>
                }
              </li>
            }
          </ul>
        </section>

        <section class="ad-cartao">
          <h2>Por segmento</h2>
          <ul class="ad-lista">
            @for (s of porSegmento(); track s.rotulo) {
              <li>
                <span>{{ s.rotulo }}</span>
                <span class="md-espaco"></span>
                <span class="ad-num md-suave">{{ s.qtd }}</span>
              </li>
            }
          </ul>
        </section>

        <section class="ad-cartao">
          <h2>Últimas ações</h2>
          <ul class="ad-lista">
            @for (r of ultimas(); track r.id) {
              <li>
                <span class="ad-registro-quando">{{ dataHora(r.em) }}</span>
                <span>{{ r.empresaNome }} — {{ r.acao }}</span>
              </li>
            }
          </ul>
          <a class="md-suave" routerLink="/admin/registro">Ver o registro completo</a>
        </section>
      </div>

      <p class="md-suave">
        A equipe MoonDesk vê só dados de contrato e de uso. As conversas de cada empresa ficam fechadas para a plataforma.
      </p>
    </main>
  `,
})
export class VisaoGeralComponent {
  reaisPlano(v: number): string {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  readonly store = inject(AdminStore);
  private readonly auth = inject(AuthService);

  readonly i = this.store.indicadores;
  readonly reais = reais;
  readonly nome = computed(() => (this.auth.perfil()?.nome ?? '').split(' ')[0]);
  readonly ultimas = computed(() => this.store.registro().slice(0, 5));
  readonly porSegmento = computed(() => {
    const contagem = new Map<string, number>();
    for (const e of this.store.empresas()) {
      if (e.situacao === 'cancelada') continue;
      const r = SEGMENTOS[e.segmento].rotulo;
      contagem.set(r, (contagem.get(r) ?? 0) + 1);
    }
    return [...contagem.entries()].map(([rotulo, qtd]) => ({ rotulo, qtd })).sort((a, b) => b.qtd - a.qtd);
  });

  quando(iso: string): string {
    const d = diasAte(iso);
    if (d < 0) return 'acabou';
    if (d === 0) return 'acaba hoje';
    if (d === 1) return 'acaba amanhã';
    return `acaba em ${d} dias`;
  }

  dataHora(iso: string): string {
    return dataHoraBr(iso);
  }
}
