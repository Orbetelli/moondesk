import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { Chamado } from '../../compartilhado/models';
import { duracaoMin } from '../../compartilhado/sla';

type Periodo = 'hoje' | '7d' | '30d';

const MIN = 60_000;

/** /desempenho — os números do próprio atendente (sem comparar com os colegas). */
@Component({
  selector: 'md-desempenho',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  template: `
    <main class="md-main md-main-rolavel">
      <header class="md-topo">
        <h1 class="md-titulo">Meu desempenho</h1>
        <span class="md-espaco"></span>
        <div class="md-segmentado md-segmentado-linha" role="group" aria-label="Período">
          @for (p of periodos; track p.id) {
            <button type="button" class="md-btn" [class.primario]="periodo() === p.id" [attr.aria-pressed]="periodo() === p.id" (click)="periodo.set(p.id)">
              {{ p.rotulo }}
            </button>
          }
        </div>
      </header>

      <section class="md-sup-numeros" aria-label="Meus números">
        <div class="md-sup-numero">
          <span class="md-sup-valor md-contador">{{ n().resolvidos }}</span>
          <span class="md-sup-rotulo">Resolvidos</span>
        </div>
        <div class="md-sup-numero">
          <span class="md-sup-valor md-contador">{{ n().dentroSla === null ? '—' : n().dentroSla + '%' }}</span>
          <span class="md-sup-rotulo">Dentro do prazo</span>
        </div>
        <div class="md-sup-numero">
          <span class="md-sup-valor md-contador">{{ n().resolucaoMedia === null ? '—' : tempo(n().resolucaoMedia!) }}</span>
          <span class="md-sup-rotulo">Tempo médio para resolver</span>
        </div>
        <div class="md-sup-numero">
          <span class="md-sup-valor md-contador">{{ n().comigo }}</span>
          <span class="md-sup-rotulo">Comigo agora</span>
        </div>
        <div class="md-sup-numero">
          <span class="md-sup-valor md-contador luna">{{ n().aguardando }}</span>
          <span class="md-sup-rotulo">Aguardando cliente</span>
        </div>
      </section>

      <div class="md-perfil-grade">
        <section class="md-col md-cartao">
          <h2 class="md-subtitulo">Como fechei os chamados</h2>
          @if (motivos().length === 0) {
            <p class="md-suave">Nenhum chamado resolvido neste período.</p>
          } @else {
            <ul class="md-linhas">
              @for (m of motivos(); track m.motivo) {
                <li class="md-linha">
                  <span>{{ m.motivo }}</span>
                  <span class="md-espaco"></span>
                  <span class="md-contador">{{ m.qtd }}</span>
                </li>
              }
            </ul>
          }
        </section>

        <section class="md-col md-cartao">
          <h2 class="md-subtitulo">Últimos resolvidos</h2>
          @if (resolvidos().length === 0) {
            <p class="md-suave">Quando você resolver chamados, eles aparecem aqui.</p>
          } @else {
            <ul class="md-historico">
              @for (c of resolvidos().slice(0, 8); track c.id) {
                <li class="md-historico-item" style="cursor: default">
                  <span class="md-contador">#{{ c.protocolo }}</span>
                  <span class="md-historico-assunto">{{ c.contato.nome }} · {{ c.fechamento?.motivo }}</span>
                  <span class="md-suave">
                    {{ tempo(duracaoDe(c)) }} · {{ dentroDoPrazo(c) ? 'no prazo' : 'fora do prazo' }}
                  </span>
                </li>
              }
            </ul>
          }
        </section>
      </div>

      <p class="md-dica">Só você vê estes números. O supervisor acompanha a equipe pelo modo supervisor.</p>
    </main>
  `,
})
export class DesempenhoComponent {
  private readonly store = inject(ChamadosStore);

  readonly periodos: { id: Periodo; rotulo: string }[] = [
    { id: 'hoje', rotulo: 'Hoje' },
    { id: '7d', rotulo: '7 dias' },
    { id: '30d', rotulo: '30 dias' },
  ];
  readonly periodo = signal<Periodo>('hoje');

  private readonly inicio = computed(() => {
    const d = new Date();
    if (this.periodo() === 'hoje') d.setHours(0, 0, 0, 0);
    else d.setDate(d.getDate() - (this.periodo() === '7d' ? 7 : 30));
    return d.getTime();
  });

  private readonly meus = computed(() => this.store.chamados().filter((c) => c.atendenteId === this.store.eu.id));

  readonly resolvidos = computed(() =>
    this.meus()
      .filter((c) => c.status === 'resolvido' && c.fechamento && c.fechamento.em.getTime() >= this.inicio())
      .sort((a, b) => b.fechamento!.em.getTime() - a.fechamento!.em.getTime()),
  );

  readonly n = computed(() => {
    const r = this.resolvidos();
    const noPrazo = r.filter((c) => this.dentroDoPrazo(c)).length;
    return {
      resolvidos: r.length,
      dentroSla: r.length ? Math.round((noPrazo / r.length) * 100) : null,
      resolucaoMedia: r.length ? r.reduce((s, c) => s + this.duracaoDe(c), 0) / r.length : null,
      comigo: this.meus().filter((c) => c.status === 'em_atendimento').length,
      aguardando: this.meus().filter((c) => c.status === 'aguardando_cliente').length,
    };
  });

  readonly motivos = computed(() => {
    const cont = new Map<string, number>();
    for (const c of this.resolvidos()) {
      const m = c.fechamento?.motivo ?? 'Sem motivo';
      cont.set(m, (cont.get(m) ?? 0) + 1);
    }
    return [...cont.entries()].map(([motivo, qtd]) => ({ motivo, qtd })).sort((a, b) => b.qtd - a.qtd);
  });

  /** Minutos entre a abertura e o fechamento. */
  duracaoDe(c: Chamado): number {
    return c.fechamento ? Math.max(0, (c.fechamento.em.getTime() - c.slaInicio.getTime()) / MIN) : 0;
  }

  dentroDoPrazo(c: Chamado): boolean {
    return !!c.fechamento && c.fechamento.em.getTime() <= c.prazoResolucao.getTime();
  }

  tempo(min: number): string {
    return duracaoMin(min);
  }
}
