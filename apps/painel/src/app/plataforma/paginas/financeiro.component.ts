import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ROTULO_FATURA, SituacaoFatura, dataBr, mesBr, reais, situacaoFatura } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

/** /admin/financeiro — faturamento e faturas de todas as empresas (controle manual). */
@Component({
  selector: 'md-admin-financeiro',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Financeiro</h1>
      </header>

      <section class="ad-numeros" aria-label="Resumo financeiro">
        <div class="ad-numero"><strong>{{ reais(fin().mrr) }}</strong><span>Faturamento mensal (empresas ativas)</span></div>
        <div class="ad-numero"><strong>{{ reais(fin().recebidoMes) }}</strong><span>Recebido este mês</span></div>
        <div class="ad-numero"><strong>{{ reais(fin().aReceberMes) }}</strong><span>A receber este mês</span></div>
        <div class="ad-numero"><strong [style.color]="fin().atrasado > 0 ? 'var(--md-alarme)' : null">{{ reais(fin().atrasado) }}</strong><span>Em atraso</span></div>
      </section>

      <div class="ad-filtros">
        <label class="sr-only" for="ad-filtro-fatura">Situação da fatura</label>
        <select id="ad-filtro-fatura" (change)="filtro.set(valor($event))">
          <option value="">Todas as faturas</option>
          <option value="atrasada">Atrasadas</option>
          <option value="aberta">Em aberto</option>
          <option value="paga">Pagas</option>
        </select>
      </div>

      <div class="ad-tabela-caixa">
        <table class="ad-tabela">
          <thead>
            <tr>
              <th>Empresa</th>
              <th>Mês</th>
              <th>Vencimento</th>
              <th>Valor</th>
              <th>Situação</th>
              <th><span class="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            @for (f of lista(); track f.id) {
              <tr style="cursor: default">
                <td><a class="ad-nome" [routerLink]="['/admin/empresas', f.empresa.id]">{{ f.empresa.nomeFantasia }}</a></td>
                <td>{{ mes(f.competencia) }}</td>
                <td class="ad-num">{{ data(f.vencimento) }}</td>
                <td class="ad-num">{{ reais(f.valor) }}</td>
                <td>
                  <span [class]="'ad-fatura ' + sit(f)">{{ rotulo[sit(f)] }}</span>
                  @if (f.pagaEm) {
                    <span class="ad-sub">em {{ data(f.pagaEm) }}</span>
                  }
                </td>
                <td>
                  <div class="ad-acoes" style="justify-content: flex-end">
                    @if (f.pagaEm) {
                      <button type="button" class="md-btn pequeno" (click)="store.desfazerPagamento(f.empresa.id, f.id)">Desfazer</button>
                    } @else {
                      <button type="button" class="md-btn primario pequeno" (click)="store.marcarPaga(f.empresa.id, f.id)">Marcar como paga</button>
                    }
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="md-suave">
                  Nenhuma fatura. As faturas aparecem quando uma empresa está ativa e tem valor mensal definido.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <p class="md-suave">
        Controle manual: a cobrança é feita por fora (Pix, boleto) e aqui você registra o pagamento. A fatura do mês é
        criada sozinha para cada empresa ativa. Atrasos aparecem nos alertas.
      </p>
    </main>
  `,
})
export class FinanceiroComponent {
  readonly store = inject(AdminStore);
  readonly fin = this.store.financeiro;
  readonly rotulo = ROTULO_FATURA;
  readonly reais = reais;
  readonly filtro = signal('');

  readonly lista = computed(() => {
    const f = this.filtro();
    return f ? this.fin().faturas.filter((x) => situacaoFatura(x) === f) : this.fin().faturas;
  });

  sit(f: Parameters<typeof situacaoFatura>[0]): SituacaoFatura {
    return situacaoFatura(f);
  }

  mes(c: string): string {
    return mesBr(c);
  }

  data(iso: string): string {
    return dataBr(iso);
  }

  valor(ev: Event): string {
    return (ev.target as HTMLSelectElement).value;
  }
}
