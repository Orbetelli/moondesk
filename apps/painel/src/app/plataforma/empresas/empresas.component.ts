import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  LISTA_SEGMENTOS,
  ROTULO_SITUACAO,
  SEGMENTOS,
  Situacao,
  diasAte,
  formatarCnpj,
  soDigitos,
} from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';
import { LISTA_PLANOS, PLANOS } from '../../compartilhado/planos';

/** /admin/empresas — todas as empresas clientes, com busca e filtros. */
@Component({
  selector: 'md-admin-empresas',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Empresas <span>· {{ lista().length }} de {{ store.empresas().length }}</span></h1>
        <span class="md-espaco"></span>
        <button type="button" class="md-btn" [disabled]="lista().length === 0" (click)="exportar()">Baixar planilha (CSV)</button>
        <a class="md-btn primario" routerLink="/admin/nova-empresa">Nova empresa</a>
      </header>

      <div class="ad-filtros">
        <label class="sr-only" for="ad-busca">Buscar empresa</label>
        <input
          id="ad-busca"
          type="search"
          placeholder="Buscar por nome, razão social, CNPJ, cidade ou responsável"
          [value]="busca()"
          (input)="busca.set(valor($event))"
        />
        <label class="sr-only" for="ad-filtro-situacao">Situação</label>
        <select id="ad-filtro-situacao" (change)="situacao.set(valor($event))">
          <option value="">Todas as situações</option>
          @for (s of situacoes; track s) {
            <option [value]="s">{{ rotulo[s] }}</option>
          }
        </select>
        <label class="sr-only" for="ad-filtro-plano">Plano</label>
        <select id="ad-filtro-plano" (change)="plano.set(valor($event))">
          <option value="">Todos os planos</option>
          @for (p of planos; track p.id) {
            <option [value]="p.id">{{ p.nome }}</option>
          }
        </select>
        <label class="sr-only" for="ad-filtro-segmento">Segmento</label>
        <select id="ad-filtro-segmento" (change)="segmento.set(valor($event))">
          <option value="">Todos os segmentos</option>
          @for (s of segmentos; track s.valor) {
            <option [value]="s.valor">{{ s.rotulo }}</option>
          }
        </select>
      </div>

      <div class="ad-tabela-caixa">
        <table class="ad-tabela">
          <thead>
            <tr>
              <th>Empresa</th>
              <th>Plano</th>
              <th>Segmento</th>
              <th>Cidade</th>
              <th>Responsável</th>
              <th>Atendentes</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            @for (e of lista(); track e.id) {
              <tr (click)="abrir(e.id)">
                <td>
                  <a class="ad-nome" [routerLink]="['/admin/empresas', e.id]" (click)="$event.stopPropagation()">{{ e.nomeFantasia }}</a>
                  <span class="ad-sub">{{ cnpj(e.cnpj, e.pais) }}</span>
                </td>
                <td><span class="ad-plano-chip" [attr.data-plano]="e.plano ?? 'crescente'">{{ nomePlano(e.plano) }}</span></td>
                <td>{{ nomeSegmento(e.segmento) }}</td>
                <td>{{ e.cidade }}<span class="ad-sub">{{ e.estado }} · {{ e.pais }}</span></td>
                <td>{{ e.responsavel.nome }}<span class="ad-sub">{{ e.responsavel.email }}</span></td>
                <td>
                  <div class="ad-uso" [class.cheio]="e.atendentesAtivos >= e.limiteAtendentes">
                    <span class="ad-num">{{ e.atendentesAtivos }}/{{ e.limiteAtendentes }}</span>
                    <span class="ad-uso-barra" aria-hidden="true"><i [style.width.%]="uso(e.atendentesAtivos, e.limiteAtendentes)"></i></span>
                  </div>
                </td>
                <td>
                  <span [class]="'ad-situacao ' + e.situacao">{{ rotulo[e.situacao] }}</span>
                  @if (e.situacao === 'teste' && e.testeAte) {
                    <span class="ad-sub">{{ restante(e.testeAte) }}</span>
                  }
                  @if (!e.conviteAceito) {
                    <span class="ad-sub">Convite pendente</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="md-suave">Nenhuma empresa encontrada.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </main>
  `,
})
export class EmpresasComponent {
  readonly store = inject(AdminStore);
  private readonly router = inject(Router);

  readonly busca = signal('');
  readonly situacao = signal('');
  readonly segmento = signal('');
  readonly plano = signal('');
  readonly planos = LISTA_PLANOS;

  readonly rotulo = ROTULO_SITUACAO;
  readonly situacoes: Situacao[] = ['teste', 'ativa', 'suspensa', 'cancelada'];
  readonly segmentos = LISTA_SEGMENTOS;

  readonly lista = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    const digitos = soDigitos(termo);
    return this.store.empresas().filter((e) => {
      if (this.situacao() && e.situacao !== this.situacao()) return false;
      if (this.segmento() && e.segmento !== this.segmento()) return false;
      if (this.plano() && (e.plano ?? 'crescente') !== this.plano()) return false;
      if (!termo) return true;
      const texto = [e.nomeFantasia, e.razaoSocial, e.cidade, e.responsavel.nome, e.responsavel.email]
        .join(' ')
        .toLowerCase();
      return texto.includes(termo) || (digitos.length >= 3 && e.cnpj.includes(digitos));
    });
  });

  /** Planilha com as empresas da lista (respeita a busca e os filtros). Abre no Excel. */
  exportar(): void {
    const dono = this.store.souDono();
    const celula = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const cabecalho = [
      'Empresa', 'Razão social', 'CNPJ/Documento', 'Segmento', 'Cidade', 'Estado', 'País',
      'Responsável', 'E-mail do responsável', 'Telefone do responsável',
      'Plano', 'Situação', 'Cliente desde', 'Teste até', 'Acessos em uso', 'Limite de acessos', 'Frases',
      ...(dono ? ['Valor mensal', 'Dia do vencimento'] : []),
    ];
    const linhas = this.lista().map((e) => [
      e.nomeFantasia, e.razaoSocial, this.cnpj(e.cnpj, e.pais), SEGMENTOS[e.segmento].rotulo, e.cidade, e.estado, e.pais,
      e.responsavel.nome, e.responsavel.email, e.responsavel.telefone,
      this.nomePlano(e.plano), ROTULO_SITUACAO[e.situacao], e.inicio.split('-').reverse().join('/'), e.testeAte ? e.testeAte.split('-').reverse().join('/') : '',
      e.atendentesAtivos, e.limiteAtendentes, e.frases.length,
      ...(dono ? [e.valorMensal.toFixed(2).replace('.', ','), e.diaVencimento] : []),
    ]);
    const csv = '\uFEFF' + [cabecalho, ...linhas].map((l) => l.map(celula).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `empresas-moondesk-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  abrir(id: string): void {
    void this.router.navigate(['/admin/empresas', id]);
  }

  cnpj(v: string, pais: string): string {
    return pais === 'Brasil' ? formatarCnpj(v) : v;
  }

  nomePlano(p: keyof typeof PLANOS | undefined): string {
    return PLANOS[p ?? 'crescente'].nome;
  }

  nomeSegmento(s: keyof typeof SEGMENTOS): string {
    return SEGMENTOS[s].rotulo;
  }

  uso(ativos: number, limite: number): number {
    return Math.min(100, Math.round((ativos / Math.max(limite, 1)) * 100));
  }

  restante(iso: string): string {
    const d = diasAte(iso);
    if (d < 0) return 'teste acabou';
    if (d === 0) return 'acaba hoje';
    return `${d} ${d === 1 ? 'dia' : 'dias'} de teste`;
  }

  valor(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }
}
