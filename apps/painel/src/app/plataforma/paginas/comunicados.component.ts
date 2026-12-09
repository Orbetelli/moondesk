import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ROTULO_COMUNICADO, TipoComunicado, comunicadoNoAr, dataBr, dataHoraBr } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

interface Rascunho {
  tipo: TipoComunicado;
  titulo: string;
  texto: string;
  publico: 'gestores' | 'todos';
  todasEmpresas: boolean;
  empresas: string[];
  ate: string;
}

const VAZIO: Rascunho = {
  tipo: 'novidade',
  titulo: '',
  texto: '',
  publico: 'todos',
  todasEmpresas: true,
  empresas: [],
  ate: '',
};

/** /admin/comunicados — avisos da MoonDesk que aparecem no painel das empresas. */
@Component({
  selector: 'md-admin-comunicados',
  host: { class: 'md-pagina' },
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Comunicados <span>· {{ noAr().length }} no ar</span></h1>
        <span class="md-espaco"></span>
        @if (!rascunho()) {
          <button type="button" class="md-btn primario" (click)="novo()">Novo comunicado</button>
        }
      </header>

      @if (rascunho(); as r) {
        <section class="ad-cartao" style="max-width: 760px">
          <h2>Novo comunicado</h2>
          <div class="ad-form" style="max-width: none">
            <label class="ad-campo ad-c2">
              <span>Tipo</span>
              <select (change)="campo('tipo', $event)">
                @for (t of tipos; track t.valor) {
                  <option [value]="t.valor" [selected]="r.tipo === t.valor">{{ t.rotulo }}</option>
                }
              </select>
            </label>
            <label class="ad-campo ad-c4">
              <span>Título</span>
              <input [value]="r.titulo" maxlength="80" placeholder="Ex.: Manutenção no domingo às 23h" (input)="campo('titulo', $event)" />
            </label>
            <label class="ad-campo ad-c6">
              <span>Mensagem</span>
              <textarea rows="4" maxlength="600" [value]="r.texto" (input)="campo('texto', $event)"></textarea>
              <small>{{ r.texto.length }}/600</small>
            </label>
            <label class="ad-campo ad-c3">
              <span>Quem vê</span>
              <select (change)="campo('publico', $event)">
                <option value="todos" [selected]="r.publico === 'todos'">Todos os usuários</option>
                <option value="gestores" [selected]="r.publico === 'gestores'">Só os gestores</option>
              </select>
            </label>
            <label class="ad-campo ad-c3">
              <span>Fica no ar até <span class="md-suave">(opcional)</span></span>
              <input type="date" [value]="r.ate" (input)="campo('ate', $event)" />
            </label>
            <label class="ad-opcao-linha">
              <input type="checkbox" [checked]="r.todasEmpresas" (change)="alternarTodas($event)" />
              Enviar para todas as empresas
            </label>
            @if (!r.todasEmpresas) {
              <div class="ad-c6 ad-acoes">
                @for (e of empresas(); track e.id) {
                  <button type="button" class="ad-variavel" [attr.aria-pressed]="r.empresas.includes(e.id)"
                    [style.borderColor]="r.empresas.includes(e.id) ? 'var(--md-destaque)' : null"
                    [style.color]="r.empresas.includes(e.id) ? 'var(--md-texto)' : null"
                    (click)="alternarEmpresa(e.id)">
                    {{ e.nomeFantasia }}
                  </button>
                } @empty {
                  <span class="md-suave">Nenhuma empresa cadastrada.</span>
                }
              </div>
            }
          </div>
          @if (erro()) {
            <div class="ad-alerta perigo" role="alert">{{ erro() }}</div>
          }
          <div class="ad-acoes">
            <button type="button" class="md-btn primario pequeno" (click)="publicar()">Publicar</button>
            <button type="button" class="md-btn pequeno" (click)="rascunho.set(null)">Cancelar</button>
          </div>
        </section>
      }

      <div class="ad-tabela-caixa">
        <table class="ad-tabela">
          <thead>
            <tr>
              <th>Comunicado</th>
              <th>Para</th>
              <th>Publicado</th>
              <th>Situação</th>
              <th><span class="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            @for (c of store.comunicados(); track c.id) {
              <tr style="cursor: default">
                <td>
                  <span class="ad-nome">{{ rotuloTipo[c.tipo] }} · {{ c.titulo }}</span>
                  <span class="ad-sub" style="white-space: pre-wrap">{{ c.texto }}</span>
                </td>
                <td>
                  {{ c.publico === 'gestores' ? 'Gestores' : 'Todos' }}
                  <span class="ad-sub">{{ c.empresas === 'todas' ? 'Todas as empresas' : c.empresas.length + ' empresa(s)' }}</span>
                </td>
                <td class="ad-num">{{ dataHora(c.criadoEm) }}<span class="ad-sub">{{ c.por }}</span></td>
                <td>
                  @if (noArAgora(c)) {
                    <span class="ad-situacao ativa">No ar</span>
                    @if (c.ate) {
                      <span class="ad-sub">até {{ data(c.ate) }}</span>
                    }
                  } @else {
                    <span class="ad-situacao cancelada">Encerrado</span>
                  }
                </td>
                <td>
                  @if (noArAgora(c)) {
                    <button type="button" class="md-btn pequeno" (click)="store.encerrarComunicado(c.id)">Encerrar</button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="md-suave">Nenhum comunicado ainda.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <p class="md-suave">O comunicado aparece no canto da tela do painel da empresa até a pessoa fechar.</p>
    </main>
  `,
})
export class ComunicadosComponent {
  readonly store = inject(AdminStore);
  readonly rotuloTipo = ROTULO_COMUNICADO;
  readonly tipos = (Object.keys(ROTULO_COMUNICADO) as TipoComunicado[]).map((valor) => ({
    valor,
    rotulo: ROTULO_COMUNICADO[valor],
  }));

  readonly rascunho = signal<Rascunho | null>(null);
  readonly erro = signal<string | null>(null);
  readonly noAr = computed(() => this.store.comunicados().filter(comunicadoNoAr));
  readonly empresas = computed(() => this.store.empresas().filter((e) => e.situacao !== 'cancelada'));

  novo(): void {
    this.erro.set(null);
    this.rascunho.set({ ...VAZIO });
  }

  campo(c: 'tipo' | 'titulo' | 'texto' | 'publico' | 'ate', ev: Event): void {
    const v = (ev.target as HTMLInputElement).value;
    this.rascunho.update((r) => (r ? { ...r, [c]: v } : r));
  }

  alternarTodas(ev: Event): void {
    const v = (ev.target as HTMLInputElement).checked;
    this.rascunho.update((r) => (r ? { ...r, todasEmpresas: v } : r));
  }

  alternarEmpresa(id: string): void {
    this.rascunho.update((r) =>
      r ? { ...r, empresas: r.empresas.includes(id) ? r.empresas.filter((x) => x !== id) : [...r.empresas, id] } : r,
    );
  }

  publicar(): void {
    const r = this.rascunho();
    if (!r) return;
    if (r.titulo.trim().length < 3) return this.erro.set('Escreva um título.');
    if (r.texto.trim().length < 3) return this.erro.set('Escreva a mensagem.');
    if (!r.todasEmpresas && r.empresas.length === 0) return this.erro.set('Escolha pelo menos uma empresa.');
    this.store.publicarComunicado({
      tipo: r.tipo,
      titulo: r.titulo.trim(),
      texto: r.texto.trim(),
      publico: r.publico,
      empresas: r.todasEmpresas ? 'todas' : r.empresas,
      ate: r.ate || null,
    });
    this.rascunho.set(null);
  }

  noArAgora(c: Parameters<typeof comunicadoNoAr>[0]): boolean {
    return comunicadoNoAr(c);
  }

  data(iso: string): string {
    return dataBr(iso);
  }

  dataHora(iso: string): string {
    return dataHoraBr(iso);
  }
}
