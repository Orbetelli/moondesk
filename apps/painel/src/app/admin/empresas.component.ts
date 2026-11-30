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
} from './admin.dados';
import { AdminStore } from './admin.store';

/** /admin/empresas — todas as empresas clientes, com busca e filtros. */
@Component({
  selector: 'md-admin-empresas',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Empresas <span>· {{ lista().length }} de {{ store.empresas().length }}</span></h1>
        <span class="md-espaco"></span>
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
                <td colspan="6" class="md-suave">Nenhuma empresa encontrada.</td>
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

  readonly rotulo = ROTULO_SITUACAO;
  readonly situacoes: Situacao[] = ['teste', 'ativa', 'suspensa', 'cancelada'];
  readonly segmentos = LISTA_SEGMENTOS;

  readonly lista = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    const digitos = soDigitos(termo);
    return this.store.empresas().filter((e) => {
      if (this.situacao() && e.situacao !== this.situacao()) return false;
      if (this.segmento() && e.segmento !== this.segmento()) return false;
      if (!termo) return true;
      const texto = [e.nomeFantasia, e.razaoSocial, e.cidade, e.responsavel.nome, e.responsavel.email]
        .join(' ')
        .toLowerCase();
      return texto.includes(termo) || (digitos.length >= 3 && e.cnpj.includes(digitos));
    });
  });

  abrir(id: string): void {
    void this.router.navigate(['/admin/empresas', id]);
  }

  cnpj(v: string, pais: string): string {
    return pais === 'Brasil' ? formatarCnpj(v) : v;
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