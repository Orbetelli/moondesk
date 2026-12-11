import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  EquipeEmpresaComponent,
  FinanceiroEmpresaComponent,
  FrasesEmpresaComponent,
  RelatorioEmpresaComponent,
} from './empresa-abas.component';
import {
  Empresa,
  ROTULO_SITUACAO,
  SEGMENTOS,
  Situacao,
  dataBr,
  dataHoraBr,
  diasAte,
  emailValido,
  formatarCnpj,
  reais,
  situacaoFatura,
} from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';
import { LISTA_PLANOS, PLANOS, Plano, PlanoId, RECURSOS_PRONTOS, ROTULO_RECURSO, Recurso } from '../../compartilhado/planos';

type Aba = 'resumo' | 'dados' | 'atendentes' | 'frases' | 'financeiro' | 'relatorio' | 'historico';

type Edicao = Pick<Empresa, 'nomeFantasia' | 'razaoSocial' | 'cidade' | 'estado' | 'endereco' | 'telefone' | 'emailContato'> & {
  respNome: string;
  respEmail: string;
  respTelefone: string;
};

/** /admin/empresas/:id — contrato, uso, convite e histórico de uma empresa. */
@Component({
  selector: 'md-admin-empresa-detalhe',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink, EquipeEmpresaComponent, FrasesEmpresaComponent, RelatorioEmpresaComponent, FinanceiroEmpresaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      @if (empresa(); as e) {
        <header class="ad-topo">
          <a class="ad-voltar" routerLink="/admin/empresas">← Empresas</a>
          <h1>{{ e.nomeFantasia }} <span>· {{ segmento(e) }}</span></h1>
          <span [class]="'ad-situacao ' + e.situacao">{{ rotulo[e.situacao] }}</span>
          <span class="ad-plano-chip" [attr.data-plano]="planoDe(e).id">{{ planoDe(e).nome }}</span>
        </header>

        @if (e.situacao === 'suspensa') {
          <div class="ad-alerta perigo">Empresa suspensa: ninguém da equipe dela consegue entrar no painel até ser reativada.</div>
        }
        @if (e.situacao === 'teste' && e.testeAte) {
          <div class="ad-alerta">Teste grátis {{ restante(e.testeAte) }} ({{ data(e.testeAte) }}).</div>
        }

        <nav class="ad-abas" role="tablist" aria-label="Seções da empresa">
          @for (a of abas(); track a.id) {
            <button type="button" role="tab" class="ad-aba" [class.ativa]="aba() === a.id" [attr.aria-selected]="aba() === a.id" (click)="aba.set(a.id)">
              {{ a.rotulo }}
              @if (a.qtd !== null) {
                <span class="ad-aba-qtd">{{ a.qtd }}</span>
              }
            </button>
          }
        </nav>

        @switch (aba()) {
        @case ('dados') {
        <div class="ad-grade">
          <section class="ad-cartao">
            <h2>
              Dados da empresa
              <span class="md-espaco"></span>
              @if (!editando()) {
                <button type="button" class="md-btn pequeno" (click)="comecarEdicao(e)">Editar</button>
              }
            </h2>

            @if (editando(); as ed) {
              <div class="ad-form" style="grid-template-columns: repeat(2, 1fr)">
                <label class="ad-campo"><span>Nome</span><input [value]="ed.nomeFantasia" (input)="editar('nomeFantasia', $event)" /></label>
                <label class="ad-campo"><span>Razão social</span><input [value]="ed.razaoSocial" (input)="editar('razaoSocial', $event)" /></label>
                <label class="ad-campo"><span>Cidade</span><input [value]="ed.cidade" (input)="editar('cidade', $event)" /></label>
                <label class="ad-campo"><span>Estado</span><input [value]="ed.estado" (input)="editar('estado', $event)" /></label>
                <label class="ad-campo ad-c6" style="grid-column: span 2"><span>Endereço</span><input [value]="ed.endereco" (input)="editar('endereco', $event)" /></label>
                <label class="ad-campo"><span>Telefone</span><input [value]="ed.telefone" (input)="editar('telefone', $event)" /></label>
                <label class="ad-campo"><span>E-mail da empresa</span><input [value]="ed.emailContato" (input)="editar('emailContato', $event)" /></label>
                <label class="ad-campo"><span>Responsável</span><input [value]="ed.respNome" (input)="editar('respNome', $event)" /></label>
                <label class="ad-campo" [class.erro]="!emailOk(ed.respEmail)">
                  <span>E-mail do responsável</span><input [value]="ed.respEmail" (input)="editar('respEmail', $event)" />
                </label>
              </div>
              <div class="ad-acoes">
                <button type="button" class="md-btn primario pequeno" [disabled]="!podeSalvar()" (click)="salvarEdicao(e)">Salvar</button>
                <button type="button" class="md-btn pequeno" (click)="editando.set(null)">Cancelar</button>
              </div>
            } @else {
              <dl class="ad-dados">
                <dt>Razão social</dt><dd>{{ e.razaoSocial }}</dd>
                <dt>{{ e.pais === 'Brasil' ? 'CNPJ' : 'Documento' }}</dt><dd>{{ cnpj(e) }}</dd>
                <dt>Local</dt><dd>{{ e.cidade }} · {{ e.estado }} · {{ e.pais }}</dd>
                @if (e.endereco) {
                  <dt>Endereço</dt><dd>{{ e.endereco }}{{ e.cep ? ' · ' + e.cep : '' }}</dd>
                }
                <dt>Telefone</dt><dd>{{ e.telefone || '—' }}</dd>
                <dt>E-mail</dt><dd>{{ e.emailContato || '—' }}</dd>
                <dt>Responsável</dt><dd>{{ e.responsavel.nome }}</dd>
                <dt>Contato</dt><dd>{{ e.responsavel.email }}{{ e.responsavel.telefone ? ' · ' + e.responsavel.telefone : '' }}</dd>
              </dl>
            }
          </section>

        </div>
        }

        @case ('resumo') {
        <div class="ad-grade">
          <section class="ad-cartao">
            <h2>Contrato</h2>
            <dl class="ad-dados">
              <dt>Situação</dt><dd><span [class]="'ad-situacao ' + e.situacao">{{ rotulo[e.situacao] }}</span></dd>
              <dt>Cliente desde</dt><dd>{{ data(e.inicio) }}</dd>
              @if (e.testeAte) {
                <dt>Teste até</dt><dd>{{ data(e.testeAte) }}</dd>
              }
              <dt>Plano</dt><dd>{{ planoDe(e).nome }}</dd>
              <dt>Acessos</dt>
              <dd>
                <div class="ad-uso" [class.cheio]="e.atendentesAtivos >= e.limiteAtendentes">
                  <span class="ad-num">{{ e.atendentesAtivos }} de {{ e.limiteAtendentes }}</span>
                  <span class="ad-uso-barra" aria-hidden="true"><i [style.width.%]="uso(e)"></i></span>
                </div>
              </dd>
              <dt>Chamados no mês</dt><dd class="ad-num">{{ e.chamadosMes.toLocaleString('pt-BR') }}</dd>
            </dl>

            @if (store.souDono()) {
            <div class="ad-linha-acao">
              <label class="ad-campo">
                <span>Acessos ({{ planoDe(e).limites.acessos }} do plano{{ extras(e) > 0 ? ' + ' + extras(e) + ' extra(s)' : '' }})</span>
                <input type="number" min="1" max="500" [value]="e.limiteAtendentes" (input)="limite.set(numero($event))" />
              </label>
              <button type="button" class="md-btn pequeno" [disabled]="!limite() || limite() === e.limiteAtendentes" (click)="salvarLimite(e)">
                Salvar limite
              </button>
            </div>

            <div class="ad-acoes">
              @switch (e.situacao) {
                @case ('teste') {
                  <button type="button" class="md-btn primario pequeno" (click)="store.mudarSituacao(e.id, 'ativa', 'teste convertido')">Ativar contrato</button>
                  <button type="button" class="md-btn pequeno" (click)="store.estenderTeste(e.id, 7)">Estender teste 7 dias</button>
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('suspensa')">Suspender</button>
                }
                @case ('ativa') {
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('suspensa')">Suspender</button>
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('cancelada')">Cancelar contrato</button>
                }
                @case ('suspensa') {
                  <button type="button" class="md-btn primario pequeno" (click)="store.mudarSituacao(e.id, 'ativa', 'reativada')">Reativar</button>
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('cancelada')">Cancelar contrato</button>
                }
                @case ('cancelada') {
                  <button type="button" class="md-btn pequeno" (click)="store.mudarSituacao(e.id, 'ativa', 'contrato retomado')">Retomar contrato</button>
                }
              }
            </div>
            } @else {
              <p class="ad-vazio">Mudanças de contrato e limite ficam com o Dono da plataforma.</p>
            }

            @if (acaoPendente(); as acao) {
              <div class="ad-linha-acao">
                <label class="ad-campo">
                  <span>Motivo para {{ acao === 'suspensa' ? 'suspender' : 'cancelar' }}</span>
                  <input [value]="motivo()" placeholder="Ex.: falta de pagamento" (input)="motivo.set(texto($event))" />
                </label>
                <button type="button" class="md-btn pequeno" [disabled]="!motivo().trim()" (click)="confirmar(e, acao)">Confirmar</button>
                <button type="button" class="md-btn pequeno" (click)="acaoPendente.set(null)">Voltar</button>
              </div>
            }
          </section>

          <section class="ad-cartao">
            <h2>
              Plano
              <span class="md-espaco"></span>
              <a class="md-btn pequeno" routerLink="/admin/planos">Ver os planos</a>
            </h2>
            <dl class="ad-dados">
              <dt>Plano</dt><dd><span class="ad-plano-chip" [attr.data-plano]="planoDe(e).id">{{ planoDe(e).nome }}</span></dd>
              <dt>Valor</dt>
              <dd>
                {{ reais(e.valorMensal) }}/mês
                @if (e.valorMensal !== planoDe(e).precoSugerido) {
                  <span class="md-suave">· sugerido {{ reais(planoDe(e).precoSugerido) }}</span>
                }
              </dd>
              <dt>Suporte</dt><dd>{{ planoDe(e).suporte }}</dd>
              @if ((e.recursosExtras ?? []).length) {
                <dt>Avulsos</dt><dd>{{ nomesExtras(e) }}</dd>
              }
            </dl>

            @if (store.souDono()) {
              <div class="ad-linha-acao">
                <label class="ad-campo">
                  <span>Trocar para</span>
                  <select (change)="escolherPlano(e, $event)">
                    @for (p of planos; track p.id) {
                      <option [value]="p.id" [selected]="p.id === (novoPlano() ?? planoDe(e).id)">{{ p.nome }} · {{ p.limites.acessos }} acessos · {{ reais(p.precoSugerido) }}</option>
                    }
                  </select>
                </label>
                <label class="ad-campo">
                  <span>Valor mensal (R$)</span>
                  <input type="number" min="0" step="0.01" [value]="novoValor() ?? e.valorMensal" (input)="novoValor.set(valor($event))" />
                </label>
                <button type="button" class="md-btn primario pequeno" [disabled]="!mudouPlano(e)" (click)="trocarPlano(e)">
                  {{ (novoPlano() ?? planoDe(e).id) === planoDe(e).id ? 'Salvar valor' : 'Trocar plano' }}
                </button>
              </div>
              @if (descendo(e)) {
                <p class="ad-vazio">
                  O {{ planoAlvo(e).nome }} tem menos recursos. O que a empresa já criou continua guardado; os recursos a mais ficam com cadeado.
                </p>
              }

              <h2 style="margin-top: 6px">Avulsos <span class="md-suave">· recursos fora do plano</span></h2>
              @if (foraDoPlano(e).length === 0) {
                <p class="ad-vazio">O {{ planoDe(e).nome }} já inclui todos os recursos.</p>
              } @else {
                <div class="ad-avulsos">
                  @for (r of foraDoPlano(e); track r) {
                    <label class="ad-opcao-linha">
                      <input type="checkbox" [checked]="(e.recursosExtras ?? []).includes(r)" (change)="store.alternarRecursoExtra(e.id, r)" />
                      {{ rotuloRecurso[r] }}
                      @if (!prontos.includes(r)) {
                        <span class="md-suave">· em breve</span>
                      }
                    </label>
                  }
                </div>
              }
            }
          </section>

          <section class="ad-cartao">
            <h2>Acesso do gestor</h2>
            @if (e.conviteAceito) {
              <p class="ad-vazio">{{ e.responsavel.nome }} já entrou no MoonDesk.</p>
            } @else {
              <p class="ad-vazio">
                Convite enviado para {{ e.responsavel.email }}{{ e.conviteEnviadoEm ? ' em ' + dataHora(e.conviteEnviadoEm) : '' }}, ainda não aceito.
              </p>
              <div class="ad-acoes">
                <button type="button" class="md-btn pequeno" (click)="store.reenviarConvite(e.id)">Reenviar convite</button>
              </div>
            }

            <h2 style="margin-top: 6px">Suporte</h2>
            <p class="ad-vazio">
              Entrar no painel da empresa só com autorização do gestor, por tempo limitado e registrado aqui.
            </p>
            <div class="ad-acoes">
              <button type="button" class="md-btn pequeno" disabled title="Em breve">Entrar como suporte</button>
            </div>
          </section>

          <section class="ad-cartao">
            <h2>Observações internas <span class="md-suave">· só a equipe MoonDesk vê</span></h2>
            <label class="ad-campo">
              <span class="sr-only">Observações</span>
              <textarea rows="4" [value]="e.observacoes" (input)="obs.set(texto($event))"></textarea>
            </label>
            <div class="ad-acoes">
              <button type="button" class="md-btn pequeno" [disabled]="obs() === null || obs() === e.observacoes" (click)="salvarObs(e)">Salvar</button>
            </div>
          </section>

        </div>
        }

        @case ('atendentes') {
          <md-admin-empresa-equipe [empresa]="e" />
        }
        @case ('frases') {
          <md-admin-empresa-frases [empresa]="e" />
        }
        @case ('financeiro') {
          <md-admin-empresa-financeiro [empresa]="e" />
        }
        @case ('relatorio') {
          <md-admin-empresa-relatorio [empresa]="e" />
        }

        @case ('historico') {
        <div class="ad-grade">
          <section class="ad-cartao">
            <h2>Histórico</h2>
            @if (historico().length === 0) {
              <p class="ad-vazio">Nenhuma ação registrada.</p>
            } @else {
              <ul class="ad-lista">
                @for (r of historico(); track r.id) {
                  <li>
                    <span class="ad-registro-quando">{{ dataHora(r.em) }}</span>
                    <span>{{ r.acao }} <span class="md-suave">· {{ r.por }}</span></span>
                  </li>
                }
              </ul>
            }
          </section>
        </div>
        }
        }
      } @else {
        <header class="ad-topo">
          <a class="ad-voltar" routerLink="/admin/empresas">← Empresas</a>
          <h1>Empresa não encontrada</h1>
        </header>
      }
    </main>
  `,
})
export class EmpresaDetalheComponent {
  readonly store = inject(AdminStore);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly empresa = computed(() => this.store.porId(this.id));
  readonly historico = computed(() => this.store.registro().filter((r) => r.empresaId === this.id));
  readonly rotulo = ROTULO_SITUACAO;

  readonly aba = signal<Aba>('resumo');
  readonly abas = computed(() => {
    const e = this.empresa();
    return [
      { id: 'resumo' as Aba, rotulo: 'Resumo', qtd: null },
      { id: 'dados' as Aba, rotulo: 'Dados', qtd: null },
      { id: 'atendentes' as Aba, rotulo: 'Atendentes', qtd: e ? `${e.atendentesAtivos}/${e.limiteAtendentes}` : null },
      { id: 'frases' as Aba, rotulo: 'Frases', qtd: e ? String(e.frases.length) : null },
      ...(this.store.souDono() ? [{ id: 'financeiro' as Aba, rotulo: 'Financeiro', qtd: e ? this.atrasadas(e) : null }] : []),
      { id: 'relatorio' as Aba, rotulo: 'Relatório', qtd: null },
      { id: 'historico' as Aba, rotulo: 'Histórico', qtd: null },
    ];
  });

  readonly limite = signal(0);
  readonly planos = LISTA_PLANOS;
  readonly rotuloRecurso = ROTULO_RECURSO;
  readonly prontos = RECURSOS_PRONTOS;
  readonly reais = reais;
  readonly novoPlano = signal<PlanoId | null>(null);
  readonly novoValor = signal<number | null>(null);
  readonly obs = signal<string | null>(null);
  readonly acaoPendente = signal<Extract<Situacao, 'suspensa' | 'cancelada'> | null>(null);
  readonly motivo = signal('');
  readonly editando = signal<Edicao | null>(null);

  readonly podeSalvar = computed(() => {
    const ed = this.editando();
    return !!ed && !!ed.nomeFantasia.trim() && !!ed.respNome.trim() && emailValido(ed.respEmail);
  });

  /** Mostra "1 atrasada" na aba Financeiro quando houver atraso. */
  private atrasadas(e: Empresa): string | null {
    const n = e.faturas.filter((f) => situacaoFatura(f) === 'atrasada').length;
    return n ? `${n} atrasada${n > 1 ? 's' : ''}` : null;
  }

  segmento(e: Empresa): string {
    return SEGMENTOS[e.segmento].rotulo;
  }

  cnpj(e: Empresa): string {
    return e.pais === 'Brasil' ? formatarCnpj(e.cnpj) : e.cnpj;
  }

  uso(e: Empresa): number {
    return Math.min(100, Math.round((e.atendentesAtivos / Math.max(e.limiteAtendentes, 1)) * 100));
  }

  restante(iso: string): string {
    const d = diasAte(iso);
    if (d < 0) return 'acabou';
    if (d === 0) return 'acaba hoje';
    if (d === 1) return 'acaba amanhã';
    return `acaba em ${d} dias`;
  }

  data(iso: string): string {
    return dataBr(iso);
  }

  dataHora(iso: string): string {
    return dataHoraBr(iso);
  }

  emailOk(v: string): boolean {
    return emailValido(v);
  }

  texto(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }

  numero(ev: Event): number {
    const n = Number((ev.target as HTMLInputElement).value);
    return Number.isFinite(n) ? Math.round(n) : 0;
  }

  planoDe(e: Empresa): Plano {
    return PLANOS[e.plano ?? 'crescente'];
  }

  planoAlvo(e: Empresa): Plano {
    return PLANOS[this.novoPlano() ?? this.planoDe(e).id];
  }

  extras(e: Empresa): number {
    return Math.max(0, e.limiteAtendentes - this.planoDe(e).limites.acessos);
  }

  nomesExtras(e: Empresa): string {
    return (e.recursosExtras ?? []).map((r) => ROTULO_RECURSO[r]).join(', ');
  }

  /** Recursos que o plano atual não tem (podem ser liberados avulsos). */
  foraDoPlano(e: Empresa): Recurso[] {
    const doPlano = this.planoDe(e).recursos;
    return (Object.keys(ROTULO_RECURSO) as Recurso[]).filter((r) => !doPlano.includes(r));
  }

  descendo(e: Empresa): boolean {
    return this.planoAlvo(e).ordem < this.planoDe(e).ordem;
  }

  mudouPlano(e: Empresa): boolean {
    const plano = this.novoPlano() ?? this.planoDe(e).id;
    const valor = this.novoValor() ?? e.valorMensal;
    return valor >= 0 && (plano !== this.planoDe(e).id || valor !== e.valorMensal);
  }

  /** Ao escolher outro plano, o valor vem o sugerido do plano (pode ser ajustado). */
  escolherPlano(e: Empresa, ev: Event): void {
    const id = (ev.target as HTMLSelectElement).value as PlanoId;
    this.novoPlano.set(id);
    this.novoValor.set(id === this.planoDe(e).id ? e.valorMensal : PLANOS[id].precoSugerido);
  }

  valor(ev: Event): number {
    const n = Number((ev.target as HTMLInputElement).value);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }

  trocarPlano(e: Empresa): void {
    const ok = this.store.trocarPlano(e.id, this.novoPlano() ?? this.planoDe(e).id, this.novoValor() ?? e.valorMensal);
    if (ok) {
      this.novoPlano.set(null);
      this.novoValor.set(null);
    }
  }

  salvarLimite(e: Empresa): void {
    this.store.mudarLimite(e.id, this.limite());
  }

  pedirMotivo(acao: 'suspensa' | 'cancelada'): void {
    this.motivo.set('');
    this.acaoPendente.set(acao);
  }

  confirmar(e: Empresa, acao: 'suspensa' | 'cancelada'): void {
    this.store.mudarSituacao(e.id, acao, this.motivo());
    this.acaoPendente.set(null);
  }

  salvarObs(e: Empresa): void {
    const v = this.obs();
    if (v === null) return;
    this.store.salvarDados(e.id, { observacoes: v });
    this.obs.set(null);
  }

  comecarEdicao(e: Empresa): void {
    this.editando.set({
      nomeFantasia: e.nomeFantasia,
      razaoSocial: e.razaoSocial,
      cidade: e.cidade,
      estado: e.estado,
      endereco: e.endereco,
      telefone: e.telefone,
      emailContato: e.emailContato,
      respNome: e.responsavel.nome,
      respEmail: e.responsavel.email,
      respTelefone: e.responsavel.telefone,
    });
  }

  editar(c: keyof Edicao, ev: Event): void {
    const v = this.texto(ev);
    this.editando.update((ed) => (ed ? { ...ed, [c]: v } : ed));
  }

  salvarEdicao(e: Empresa): void {
    const ed = this.editando();
    if (!ed || !this.podeSalvar()) return;
    const { respNome, respEmail, respTelefone, ...resto } = ed;
    this.store.salvarDados(e.id, {
      ...resto,
      nomeFantasia: resto.nomeFantasia.trim(),
      responsavel: { nome: respNome.trim(), email: respEmail.trim().toLowerCase(), telefone: respTelefone },
    });
    this.editando.set(null);
  }
}
