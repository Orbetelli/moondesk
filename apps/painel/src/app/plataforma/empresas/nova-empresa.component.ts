import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  LISTA_SEGMENTOS,
  PAISES,
  SEGMENTOS,
  Segmento,
  UFS,
  cnpjValido,
  consultarCep,
  consultarCnpj,
  emailValido,
  formatarCep,
  formatarCnpj,
  formatarTelefone,
  reais,
  soDigitos,
} from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';
import { LISTA_PLANOS, PLANOS, Plano, PlanoId } from '../../compartilhado/planos';

interface Formulario {
  pais: string;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  segmento: Segmento | '';
  cep: string;
  estado: string;
  cidade: string;
  endereco: string;
  telefone: string;
  emailContato: string;
  respNome: string;
  respEmail: string;
  respTelefone: string;
  plano: PlanoId;
  limiteAtendentes: number;
  valorMensal: number;
  diaVencimento: number;
  comecarEmTeste: boolean;
  observacoes: string;
}

type Campo = keyof Formulario;

const PASSOS = ['Identificação', 'Localização', 'Responsável', 'Contrato', 'Revisão'];

/** /admin/nova-empresa — cadastro da empresa cliente em 5 passos. */
@Component({
  selector: 'md-admin-nova-empresa',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <a class="ad-voltar" routerLink="/admin/empresas">← Empresas</a>
        <h1>Nova empresa</h1>
      </header>

      <ol class="ad-passos" aria-label="Passos do cadastro">
        @for (p of passos; track p; let n = $index) {
          <li [class.atual]="n === passo()" [class.feito]="n < passo()" [attr.aria-current]="n === passo() ? 'step' : null">
            <b>{{ n < passo() ? '✓' : n + 1 }}</b>{{ p }}
          </li>
        }
      </ol>

      @switch (passo()) {
        @case (0) {
          <div class="ad-form">
            <label class="ad-campo ad-c2">
              <span>País</span>
              <select (change)="definir('pais', $event)">
                @for (p of paises; track p) {
                  <option [value]="p" [selected]="f().pais === p">{{ p }}</option>
                }
              </select>
            </label>

            <label class="ad-campo ad-c4" [class.erro]="mostrar('cnpj')">
              <span>{{ brasil() ? 'CNPJ' : 'Documento fiscal' }}</span>
              <div class="ad-com-botao">
                <input
                  [value]="f().cnpj"
                  [attr.inputmode]="brasil() ? 'numeric' : null"
                  [placeholder]="brasil() ? '00.000.000/0000-00' : 'Número do registro da empresa'"
                  (input)="digitarCnpj($event)"
                />
                @if (brasil()) {
                  <button type="button" class="md-btn" [disabled]="buscandoCnpj() || !cnpjOk()" (click)="buscarCnpj()">
                    {{ buscandoCnpj() ? 'Buscando…' : 'Preencher' }}
                  </button>
                }
              </div>
              <small>{{ mostrar('cnpj') ? erros()['cnpj'] : avisoCnpj() }}</small>
            </label>

            <label class="ad-campo ad-c3" [class.erro]="mostrar('razaoSocial')">
              <span>Razão social</span>
              <input [value]="f().razaoSocial" (input)="definir('razaoSocial', $event)" />
              @if (mostrar('razaoSocial')) {
                <small>{{ erros()['razaoSocial'] }}</small>
              }
            </label>

            <label class="ad-campo ad-c3" [class.erro]="mostrar('nomeFantasia')">
              <span>Nome da empresa (como aparece no painel)</span>
              <input [value]="f().nomeFantasia" placeholder="Ex.: Vilant Saga" (input)="definir('nomeFantasia', $event)" />
              @if (mostrar('nomeFantasia')) {
                <small>{{ erros()['nomeFantasia'] }}</small>
              }
            </label>

            <p class="ad-secao">Empresa de</p>
            <div class="ad-segmentos" role="group" aria-label="Segmento">
              @for (s of segmentos; track s.valor) {
                <button type="button" [attr.aria-pressed]="f().segmento === s.valor" (click)="escolherSegmento(s.valor)">
                  {{ s.rotulo }}
                </button>
              }
            </div>
            @if (mostrar('segmento')) {
              <small class="ad-c6" style="color: var(--md-alarme)">{{ erros()['segmento'] }}</small>
            }
            @if (modelo(); as m) {
              <div class="ad-modelo">
                <span class="md-suave">A empresa já começa com (o gestor pode mudar tudo depois):</span>
                <span><b>Setores:</b> {{ m.setores.join(', ') }}</span>
                <span>
                  <b>Atalhos:</b>
                  @for (a of m.atalhos; track a.comando) {
                    <code>{{ a.comando }}</code>&nbsp;
                  }
                </span>
                <span><b>Motivos de fechamento:</b> {{ m.motivos.join(', ') }}</span>
              </div>
            }
          </div>
        }
        @case (1) {
          <div class="ad-form">
            @if (brasil()) {
              <label class="ad-campo ad-c2" [class.erro]="mostrar('cep')">
                <span>CEP</span>
                <input [value]="f().cep" inputmode="numeric" placeholder="00000-000" maxlength="9" (input)="digitarCep($event)" />
                <small>{{ mostrar('cep') ? erros()['cep'] : textoCep() }}</small>
              </label>
              <label class="ad-campo ad-c4" [class.erro]="mostrar('estado')">
                <span>Estado</span>
                <select [disabled]="travado()" (change)="definir('estado', $event)">
                  <option value="" [selected]="!f().estado">Selecione</option>
                  @for (uf of ufs; track uf.sigla) {
                    <option [value]="uf.sigla" [selected]="f().estado === uf.sigla">{{ uf.nome }}</option>
                  }
                </select>
                @if (mostrar('estado')) {
                  <small>{{ erros()['estado'] }}</small>
                }
              </label>
            } @else {
              <label class="ad-campo ad-c2">
                <span>Código postal</span>
                <input [value]="f().cep" (input)="definir('cep', $event)" />
              </label>
              <label class="ad-campo ad-c4" [class.erro]="mostrar('estado')">
                <span>Estado / província</span>
                <input [value]="f().estado" (input)="definir('estado', $event)" />
                @if (mostrar('estado')) {
                  <small>{{ erros()['estado'] }}</small>
                }
              </label>
            }

            <label class="ad-campo ad-c3" [class.erro]="mostrar('cidade')">
              <span>Cidade</span>
              <input [value]="f().cidade" [readonly]="travado()" (input)="definir('cidade', $event)" />
              @if (mostrar('cidade')) {
                <small>{{ erros()['cidade'] }}</small>
              } @else if (travado()) {
                <small>
                  Preenchido pelo CEP ·
                  <button type="button" class="ad-link" (click)="editarManual.set(true)">corrigir à mão</button>
                </small>
              }
            </label>
            <label class="ad-campo ad-c3">
              <span>Endereço <span class="md-suave">(opcional)</span></span>
              <input [value]="f().endereco" placeholder="Rua, número, bairro" (input)="definir('endereco', $event)" />
            </label>

            <p class="ad-secao">Contato da empresa</p>
            <label class="ad-campo ad-c3">
              <span>Telefone <span class="md-suave">(opcional)</span></span>
              <input [value]="f().telefone" inputmode="tel" (input)="digitarTelefone('telefone', $event)" />
            </label>
            <label class="ad-campo ad-c3" [class.erro]="mostrar('emailContato')">
              <span>E-mail financeiro ou comercial <span class="md-suave">(opcional)</span></span>
              <input type="email" [value]="f().emailContato" (input)="definir('emailContato', $event)" />
              @if (mostrar('emailContato')) {
                <small>{{ erros()['emailContato'] }}</small>
              }
            </label>
          </div>
        }
        @case (2) {
          <div class="ad-form">
            <p class="ad-secao">Quem vai ser o gestor da empresa no MoonDesk</p>
            <label class="ad-campo ad-c6" [class.erro]="mostrar('respNome')">
              <span>Nome</span>
              <input [value]="f().respNome" (input)="definir('respNome', $event)" />
              @if (mostrar('respNome')) {
                <small>{{ erros()['respNome'] }}</small>
              }
            </label>
            <label class="ad-campo ad-c3" [class.erro]="mostrar('respEmail')">
              <span>E-mail</span>
              <input type="email" [value]="f().respEmail" (input)="definir('respEmail', $event)" />
              <small>{{ mostrar('respEmail') ? erros()['respEmail'] : 'O convite de acesso vai para este e-mail' }}</small>
            </label>
            <label class="ad-campo ad-c3">
              <span>Telefone / WhatsApp <span class="md-suave">(opcional)</span></span>
              <input [value]="f().respTelefone" inputmode="tel" (input)="digitarTelefone('respTelefone', $event)" />
            </label>
          </div>
        }
        @case (3) {
          <div class="ad-form">
            <p class="ad-secao">Plano</p>
            <div class="ad-planos" role="group" aria-label="Plano">
              @for (p of planos; track p.id) {
                <button type="button" [attr.aria-pressed]="f().plano === p.id" (click)="escolherPlano(p)">
                  <strong>{{ p.nome }}</strong>
                  <span>{{ p.limites.acessos }} acessos · {{ reais(p.precoSugerido) }}/mês</span>
                  <small>{{ p.publico }}</small>
                </button>
              }
            </div>
            <p class="ad-c6 md-suave" style="margin: 0">
              O plano define o que a empresa pode usar e os limites. Acessos e valor vêm do plano e podem ser ajustados
              (acesso extra ou desconto).
            </p>
            <label class="ad-campo ad-c2" [class.erro]="mostrar('limiteAtendentes')">
              <span>Acessos</span>
              <input type="number" min="1" max="500" [value]="f().limiteAtendentes" (input)="definirNumero('limiteAtendentes', $event)" />
              <small>{{
                mostrar('limiteAtendentes')
                  ? erros()['limiteAtendentes']
                  : extras() > 0
                    ? planoEscolhido().limites.acessos + ' do plano + ' + extras() + ' extra(s)'
                    : 'Contando gestor e supervisores'
              }}</small>
            </label>
            <label class="ad-campo ad-c2" [class.erro]="mostrar('valorMensal')">
              <span>Valor mensal (R$)</span>
              <input type="number" min="0" step="0.01" [value]="f().valorMensal" (input)="definirNumero('valorMensal', $event)" />
              <small>{{ mostrar('valorMensal') ? erros()['valorMensal'] : '0 = ainda não definido' }}</small>
            </label>
            <label class="ad-campo ad-c2" [class.erro]="mostrar('diaVencimento')">
              <span>Dia do vencimento</span>
              <input type="number" min="1" max="28" [value]="f().diaVencimento" (input)="definirNumero('diaVencimento', $event)" />
              <small>{{ mostrar('diaVencimento') ? erros()['diaVencimento'] : 'De 1 a 28' }}</small>
            </label>
            <label class="ad-opcao-linha">
              <input type="checkbox" [checked]="f().comecarEmTeste" (change)="alternarTeste($event)" />
              Começar com {{ config().diasTeste }} dias de teste grátis
            </label>
            <label class="ad-campo ad-c6">
              <span>Observações internas <span class="md-suave">(só a equipe MoonDesk vê)</span></span>
              <textarea rows="3" [value]="f().observacoes" (input)="definir('observacoes', $event)"></textarea>
            </label>
          </div>
        }
        @case (4) {
          <div class="ad-revisao">
            <section class="ad-cartao">
              <h2>Empresa</h2>
              <dl class="ad-dados">
                <dt>Nome</dt><dd>{{ f().nomeFantasia }}</dd>
                <dt>Razão social</dt><dd>{{ f().razaoSocial }}</dd>
                <dt>{{ brasil() ? 'CNPJ' : 'Documento' }}</dt><dd>{{ f().cnpj }}</dd>
                <dt>Segmento</dt><dd>{{ modelo()?.rotulo }}</dd>
                <dt>Local</dt><dd>{{ f().cidade }} · {{ f().estado }} · {{ f().pais }}</dd>
                @if (f().endereco) {
                  <dt>Endereço</dt><dd>{{ f().endereco }}</dd>
                }
                @if (f().telefone) {
                  <dt>Telefone</dt><dd>{{ f().telefone }}</dd>
                }
                @if (f().emailContato) {
                  <dt>E-mail</dt><dd>{{ f().emailContato }}</dd>
                }
              </dl>
            </section>
            <section class="ad-cartao">
              <h2>Responsável e contrato</h2>
              <dl class="ad-dados">
                <dt>Gestor</dt><dd>{{ f().respNome }}</dd>
                <dt>E-mail</dt><dd>{{ f().respEmail }}</dd>
                @if (f().respTelefone) {
                  <dt>Telefone</dt><dd>{{ f().respTelefone }}</dd>
                }
                <dt>Plano</dt><dd>{{ planoEscolhido().nome }}</dd>
                <dt>Acessos</dt><dd>até {{ f().limiteAtendentes }}</dd>
                <dt>Cobrança</dt><dd>{{ f().valorMensal > 0 ? reais(f().valorMensal) + ' todo dia ' + f().diaVencimento : 'a definir' }}</dd>
                <dt>Início</dt><dd>{{ f().comecarEmTeste ? config().diasTeste + ' dias de teste grátis' : 'Contrato ativo' }}</dd>
              </dl>
              <p class="md-suave" style="margin: 0">Ao criar, o convite vai para {{ f().respEmail }}.</p>
            </section>
          </div>
        }
      }

      <div class="ad-rodape-form">
        @if (passo() > 0) {
          <button type="button" class="md-btn" (click)="voltar()">Voltar</button>
        } @else {
          <a class="md-btn" routerLink="/admin/empresas">Cancelar</a>
        }
        @if (passo() < passos.length - 1) {
          <button type="button" class="md-btn primario" (click)="avancar()">Continuar</button>
        } @else {
          <button type="button" class="md-btn primario" [disabled]="salvando()" (click)="criar()">
            {{ salvando() ? 'Criando…' : 'Criar empresa e enviar convite' }}
          </button>
        }
      </div>
    </main>
  `,
})
export class NovaEmpresaComponent {
  private readonly store = inject(AdminStore);
  private readonly router = inject(Router);

  readonly config = this.store.config;
  readonly passos = PASSOS;
  readonly reais = reais;
  readonly paises = PAISES;
  readonly ufs = UFS;
  readonly segmentos = LISTA_SEGMENTOS;
  readonly planos = LISTA_PLANOS;

  readonly passo = signal(0);
  readonly tentou = signal(false);
  readonly buscandoCnpj = signal(false);
  /** Situação da busca do CEP. Com 'ok', estado e cidade ficam travados (vieram dos Correios). */
  readonly cepStatus = signal<'vazio' | 'buscando' | 'ok' | 'nao-encontrado' | 'falhou'>('vazio');
  readonly editarManual = signal(false);
  readonly travado = computed(() => this.brasil() && this.cepStatus() === 'ok' && !this.editarManual());
  readonly textoCep = computed(() => {
    switch (this.cepStatus()) {
      case 'buscando':
        return 'Buscando cidade e estado…';
      case 'ok':
        return 'CEP encontrado';
      case 'falhou':
        return 'Não consegui consultar agora. Preencha cidade e estado à mão.';
      case 'nao-encontrado':
        return 'CEP não encontrado. Confira os números ou preencha cidade e estado à mão.';
      default:
        return 'Cidade e estado são preenchidos pelo CEP';
    }
  });
  readonly avisoCnpj = signal('Digite o CNPJ e clique em Preencher para buscar os dados');

  readonly f = signal<Formulario>({
    pais: 'Brasil',
    cnpj: '',
    razaoSocial: '',
    nomeFantasia: '',
    segmento: '',
    cep: '',
    estado: '',
    cidade: '',
    endereco: '',
    telefone: '',
    emailContato: '',
    respNome: '',
    respEmail: '',
    respTelefone: '',
    plano: this.store.config().planoTeste,
    limiteAtendentes: PLANOS[this.store.config().planoTeste].limites.acessos,
    valorMensal: PLANOS[this.store.config().planoTeste].precoSugerido,
    diaVencimento: this.store.config().diaVencimentoPadrao,
    comecarEmTeste: true,
    observacoes: '',
  });

  readonly planoEscolhido = computed(() => PLANOS[this.f().plano]);
  readonly extras = computed(() => this.f().limiteAtendentes - this.planoEscolhido().limites.acessos);

  /** Escolher o plano preenche acessos e valor com os do plano. */
  escolherPlano(p: Plano): void {
    this.f.update((f) => ({ ...f, plano: p.id, limiteAtendentes: p.limites.acessos, valorMensal: p.precoSugerido }));
  }

  readonly brasil = computed(() => this.f().pais === 'Brasil');
  readonly cnpjOk = computed(() => cnpjValido(this.f().cnpj));
  readonly modelo = computed(() => {
    const s = this.f().segmento;
    return s ? this.config().segmentos[s] : null;
  });

  /** Erros do passo atual (campo → mensagem). */
  readonly erros = computed<Partial<Record<Campo, string>>>(() => {
    const f = this.f();
    const e: Partial<Record<Campo, string>> = {};
    switch (this.passo()) {
      case 0:
        if (!f.cnpj.trim()) e.cnpj = this.brasil() ? 'Informe o CNPJ' : 'Informe o documento';
        else if (this.brasil() && !cnpjValido(f.cnpj)) e.cnpj = 'CNPJ inválido. Confira os números.';
        else if (this.cnpjRepetido()) e.cnpj = 'Já existe uma empresa com este CNPJ';
        if (!f.razaoSocial.trim()) e.razaoSocial = 'Informe a razão social';
        if (!f.nomeFantasia.trim()) e.nomeFantasia = 'Informe o nome da empresa';
        if (!f.segmento) e.segmento = 'Escolha o segmento';
        break;
      case 1:
        if (this.brasil()) {
          if (soDigitos(f.cep).length !== 8) e.cep = 'Informe o CEP com 8 números';
          else if (this.cepStatus() === 'nao-encontrado' && !(f.estado.trim() && f.cidade.trim()))
            e.cep = 'CEP não encontrado. Confira os números ou preencha cidade e estado à mão.';
          else if (this.cepStatus() === 'buscando') e.cep = 'Aguarde a busca do CEP';
        }
        if (!f.estado.trim()) e.estado = 'Informe o estado';
        if (!f.cidade.trim()) e.cidade = 'Informe a cidade';
        if (f.emailContato.trim() && !emailValido(f.emailContato)) e.emailContato = 'E-mail inválido';
        break;
      case 2:
        if (!f.respNome.trim()) e.respNome = 'Informe o nome do responsável';
        if (!emailValido(f.respEmail)) e.respEmail = 'Informe um e-mail válido';
        break;
      case 3:
        if (!(f.limiteAtendentes >= 1 && f.limiteAtendentes <= 500)) e.limiteAtendentes = 'Entre 1 e 500';
        if (!(f.valorMensal >= 0)) e.valorMensal = 'Valor inválido';
        if (!(f.diaVencimento >= 1 && f.diaVencimento <= 28)) e.diaVencimento = 'Entre 1 e 28';
        break;
    }
    return e;
  });

  mostrar(c: Campo): boolean {
    return this.tentou() && !!this.erros()[c];
  }

  definir(c: Campo, ev: Event): void {
    const v = (ev.target as HTMLInputElement).value;
    this.f.update((f) => ({ ...f, [c]: v }));
    if (c === 'pais') {
      this.f.update((f) => ({ ...f, estado: '', cidade: '', cep: '' }));
      this.cepStatus.set('vazio');
    }
  }

  definirNumero(c: 'limiteAtendentes' | 'valorMensal' | 'diaVencimento', ev: Event): void {
    const n = Number((ev.target as HTMLInputElement).value);
    const v = !Number.isFinite(n) ? 0 : c === 'valorMensal' ? Math.round(n * 100) / 100 : Math.round(n);
    this.f.update((f) => ({ ...f, [c]: v }));
  }

  alternarTeste(ev: Event): void {
    const v = (ev.target as HTMLInputElement).checked;
    this.f.update((f) => ({ ...f, comecarEmTeste: v }));
  }

  escolherSegmento(s: Segmento): void {
    this.f.update((f) => ({ ...f, segmento: s }));
  }

  digitarCnpj(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const v = this.brasil() ? formatarCnpj(input.value) : input.value;
    input.value = v;
    this.f.update((f) => ({ ...f, cnpj: v }));
  }

  digitarTelefone(c: 'telefone' | 'respTelefone', ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const v = this.brasil() ? formatarTelefone(input.value) : input.value;
    input.value = v;
    this.f.update((f) => ({ ...f, [c]: v }));
  }

  async digitarCep(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const v = formatarCep(input.value);
    input.value = v;
    this.f.update((f) => ({ ...f, cep: v }));
    await this.buscarCep(v);
  }

  /** Consulta o CEP e preenche estado e cidade. Só aceita o resultado se o CEP ainda for o mesmo. */
  private async buscarCep(cep: string): Promise<void> {
    this.editarManual.set(false);
    if (soDigitos(cep).length !== 8) {
      this.cepStatus.set('vazio');
      return;
    }

    this.cepStatus.set('buscando');
    const dados = await consultarCep(cep);
    if (soDigitos(this.f().cep) !== soDigitos(cep)) return; // digitou outro CEP enquanto buscava

    if (dados === 'nao-encontrado') {
      this.cepStatus.set('nao-encontrado');
      this.f.update((f) => ({ ...f, estado: '', cidade: '' }));
    } else if (dados === null) {
      this.cepStatus.set('falhou');
    } else {
      this.cepStatus.set('ok');
      this.f.update((f) => ({
        ...f,
        estado: dados.estado,
        cidade: dados.cidade,
        endereco: f.endereco || dados.endereco,
      }));
    }
  }

  async buscarCnpj(): Promise<void> {
    this.buscandoCnpj.set(true);
    const dados = await consultarCnpj(this.f().cnpj);
    this.buscandoCnpj.set(false);
    if (dados === 'nao-encontrado') {
      this.avisoCnpj.set('A Receita não tem este CNPJ. Confira os números ou preencha os dados à mão.');
      return;
    }
    if (!dados) {
      this.avisoCnpj.set('A consulta de CNPJ está lenta ou fora do ar. Tente de novo em instantes ou preencha à mão.');
      return;
    }
    this.f.update((f) => ({
      ...f,
      razaoSocial: dados.razaoSocial || f.razaoSocial,
      nomeFantasia: f.nomeFantasia || dados.nomeFantasia,
      cep: dados.cep || f.cep,
      estado: dados.estado || f.estado,
      cidade: dados.cidade || f.cidade,
      endereco: dados.endereco || f.endereco,
      telefone: dados.telefone || f.telefone,
      emailContato: dados.email || f.emailContato,
    }));
    this.avisoCnpj.set('Dados preenchidos pela Receita. Confira antes de continuar.');
    if (this.f().cep) void this.buscarCep(this.f().cep);
  }

  avancar(): void {
    this.tentou.set(true);
    if (Object.keys(this.erros()).length) return;
    this.tentou.set(false);
    this.passo.update((p) => p + 1);
  }

  voltar(): void {
    this.tentou.set(false);
    this.passo.update((p) => Math.max(0, p - 1));
  }

  /** true enquanto grava no banco (evita criar duas vezes). */
  readonly salvando = signal(false);

  async criar(): Promise<void> {
    const f = this.f();
    if (!f.segmento || this.salvando()) return;
    this.salvando.set(true);
    const id = await this.store.criar({
      nomeFantasia: f.nomeFantasia.trim(),
      razaoSocial: f.razaoSocial.trim(),
      cnpj: this.brasil() ? soDigitos(f.cnpj) : f.cnpj.trim(),
      segmento: f.segmento,
      pais: f.pais,
      cep: f.cep,
      estado: f.estado.trim(),
      cidade: f.cidade.trim(),
      endereco: f.endereco.trim(),
      telefone: f.telefone,
      emailContato: f.emailContato.trim(),
      responsavel: { nome: f.respNome.trim(), email: f.respEmail.trim().toLowerCase(), telefone: f.respTelefone },
      plano: f.plano,
      recursosExtras: [],
      limiteAtendentes: f.limiteAtendentes,
      valorMensal: f.valorMensal,
      diaVencimento: f.diaVencimento,
      observacoes: f.observacoes.trim(),
      comecarEmTeste: f.comecarEmTeste,
    });
    this.salvando.set(false);
    if (id) void this.router.navigate(['/admin/empresas', id]);
  }

  private cnpjRepetido(): boolean {
    const d = this.brasil() ? soDigitos(this.f().cnpj) : this.f().cnpj.trim();
    return this.store.empresas().some((e) => e.cnpj === d);
  }
}
