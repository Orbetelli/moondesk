import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, computed, inject, input, signal } from '@angular/core';
import { novoId } from '../../compartilhado/config.store';
import {
  Empresa,
  Fatura,
  FraseEmpresa,
  PapelEquipe,
  ROTULO_FATURA,
  ROTULO_PAPEL_EQUIPE,
  SituacaoFatura,
  VARIAVEIS_FRASE,
  dataBr,
  duracao,
  formatarCnpj,
  mesBr,
  reais,
  situacaoFatura,
} from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

// =====================================================================
// Aba "Atendentes" — equipe da empresa, respeitando o limite do contrato
// =====================================================================

@Component({
  selector: 'md-admin-empresa-equipe',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let e = empresa();
    <section class="ad-cartao">
      <h2>
        Equipe
        <span class="md-suave">· {{ e.atendentesAtivos }} de {{ e.limiteAtendentes }} acessos em uso</span>
        <span class="md-espaco"></span>
        @if (!novo()) {
          <button type="button" class="md-btn primario pequeno" [disabled]="cheio()" (click)="abrir()">Adicionar pessoa</button>
        }
      </h2>

      <div class="ad-uso" [class.cheio]="cheio()" style="max-width: 320px">
        <span class="ad-uso-barra" aria-hidden="true"><i [style.width.%]="uso()"></i></span>
      </div>
      @if (cheio() && !novo()) {
        <p class="ad-vazio">Limite atingido. Para adicionar mais gente, aumente o limite na aba Resumo.</p>
      }

      @if (novo(); as n) {
        <div class="ad-form" style="max-width: none">
          <label class="ad-campo ad-c2">
            <span>Nome</span>
            <input [value]="n.nome" (input)="campo('nome', $event)" />
          </label>
          <label class="ad-campo ad-c2">
            <span>E-mail</span>
            <input type="email" [value]="n.email" (input)="campo('email', $event)" />
          </label>
          <label class="ad-campo ad-c2">
            <span>Papel</span>
            <select (change)="campo('papel', $event)">
              @for (p of papeis; track p.valor) {
                <option [value]="p.valor" [selected]="n.papel === p.valor">{{ p.rotulo }}</option>
              }
            </select>
          </label>
        </div>
        @if (erro()) {
          <div class="ad-alerta perigo" role="alert">{{ erro() }}</div>
        }
        <div class="ad-acoes">
          <button type="button" class="md-btn primario pequeno" (click)="convidar()">Enviar convite</button>
          <button type="button" class="md-btn pequeno" (click)="novo.set(null)">Cancelar</button>
        </div>
      }

      <div class="ad-tabela-caixa">
        <table class="ad-tabela">
          <thead>
            <tr>
              <th>Pessoa</th>
              <th>Papel</th>
              <th>Situação</th>
              <th>Desde</th>
              <th><span class="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            @for (m of e.equipe; track m.id) {
              <tr style="cursor: default" [style.opacity]="m.ativo ? 1 : 0.55">
                <td>
                  <span class="ad-nome">{{ m.nome }}</span>
                  <span class="ad-sub">{{ m.email }}</span>
                </td>
                <td>
                  <label class="sr-only" [attr.for]="'papel-' + m.id">Papel de {{ m.nome }}</label>
                  <select class="ad-select-linha" [id]="'papel-' + m.id" (change)="mudarPapel(m.id, $event)">
                    @for (p of papeis; track p.valor) {
                      <option [value]="p.valor" [selected]="m.papel === p.valor">{{ p.rotulo }}</option>
                    }
                  </select>
                </td>
                <td>
                  @if (!m.ativo) {
                    <span class="ad-situacao cancelada">Desativado</span>
                  } @else if (m.convitePendente) {
                    <span class="ad-situacao teste">Convite pendente</span>
                  } @else {
                    <span class="ad-situacao ativa">Ativo</span>
                  }
                </td>
                <td class="ad-num md-suave">{{ data(m.criadoEm) }}</td>
                <td>
                  <div class="ad-acoes" style="justify-content: flex-end">
                    @if (m.convitePendente && m.ativo) {
                      <button type="button" class="md-btn pequeno" (click)="store.reenviarConviteMembro(e.id, m.id)">Reenviar</button>
                    }
                    <button type="button" class="md-btn pequeno" (click)="store.alternarMembroAtivo(e.id, m.id)">
                      {{ m.ativo ? 'Desativar' : 'Reativar' }}
                    </button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="md-suave">Ninguém na equipe ainda.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p class="ad-vazio">Pessoas desativadas não contam no limite e não entram mais no painel.</p>
    </section>
  `,
})
export class EquipeEmpresaComponent {
  readonly store = inject(AdminStore);
  readonly empresa = input.required<Empresa>();

  readonly papeis = (['atendente', 'supervisor', 'admin'] as PapelEquipe[]).map((valor) => ({
    valor,
    rotulo: ROTULO_PAPEL_EQUIPE[valor],
  }));
  readonly novo = signal<{ nome: string; email: string; papel: PapelEquipe } | null>(null);
  readonly erro = signal<string | null>(null);

  readonly cheio = computed(() => this.empresa().atendentesAtivos >= this.empresa().limiteAtendentes);
  readonly uso = computed(() =>
    Math.min(100, Math.round((this.empresa().atendentesAtivos / Math.max(this.empresa().limiteAtendentes, 1)) * 100)),
  );

  abrir(): void {
    this.erro.set(null);
    this.novo.set({ nome: '', email: '', papel: 'atendente' });
  }

  campo(c: 'nome' | 'email' | 'papel', ev: Event): void {
    const v = (ev.target as HTMLInputElement).value;
    this.novo.update((n) => (n ? { ...n, [c]: v } : n));
  }

  convidar(): void {
    const n = this.novo();
    if (!n) return;
    const erro = this.store.adicionarMembro(this.empresa().id, n);
    this.erro.set(erro);
    if (!erro) this.novo.set(null);
  }

  mudarPapel(membroId: string, ev: Event): void {
    this.store.mudarPapelMembro(this.empresa().id, membroId, (ev.target as HTMLSelectElement).value as PapelEquipe);
  }

  data(iso: string): string {
    return dataBr(iso);
  }
}

// =====================================================================
// Aba "Frases" — atalhos com "/" (a plataforma e o gestor/supervisor
// cadastram na mesma lista)
// =====================================================================

@Component({
  selector: 'md-admin-empresa-frases',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let e = empresa();
    <section class="ad-cartao">
      <h2>
        Frases prontas <span class="md-suave">· {{ e.frases.length }}</span>
        <span class="md-espaco"></span>
        @if (!edicao()) {
          <button type="button" class="md-btn primario pequeno" (click)="nova()">Nova frase</button>
        }
      </h2>
      <p class="ad-vazio">
        O atendente digita <code>/</code> + o comando no chat e a mensagem aparece pronta. A equipe da empresa vê e edita esta
        mesma lista em Configurações → Atalhos.
      </p>

      @if (edicao(); as f) {
        <div class="ad-form" style="max-width: none">
          <label class="ad-campo ad-c2">
            <span>Comando</span>
            <div class="ad-com-botao">
              <span class="ad-prefixo">/</span>
              <input [value]="f.comando" placeholder="bomdia" (input)="campo('comando', $event)" />
            </div>
          </label>
          <label class="ad-campo ad-c4">
            <span>Descrição <span class="md-suave">(opcional)</span></span>
            <input [value]="f.descricao" placeholder="Para que serve" (input)="campo('descricao', $event)" />
          </label>
          <label class="ad-campo ad-c6">
            <span>Mensagem</span>
            <textarea #texto rows="4" [value]="f.conteudo" (input)="campo('conteudo', $event)"></textarea>
          </label>
          <div class="ad-c6 ad-acoes" style="align-items: center">
            <span class="md-suave" style="font-size: 12px">Inserir:</span>
            @for (v of variaveis; track v) {
              <button type="button" class="ad-variavel" (click)="inserir(v)">{{ '{' + v + '}' }}</button>
            }
          </div>
        </div>
        @if (erro()) {
          <div class="ad-alerta perigo" role="alert">{{ erro() }}</div>
        }
        <div class="ad-acoes">
          <button type="button" class="md-btn primario pequeno" (click)="salvar()">Salvar frase</button>
          <button type="button" class="md-btn pequeno" (click)="edicao.set(null)">Cancelar</button>
        </div>
      }

      <div class="ad-tabela-caixa">
        <table class="ad-tabela">
          <thead>
            <tr>
              <th>Comando</th>
              <th>Mensagem</th>
              <th>Criada por</th>
              <th><span class="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            @for (f of e.frases; track f.id) {
              <tr style="cursor: default">
                <td>
                  <code class="ad-comando">/{{ f.comando }}</code>
                  @if (f.descricao) {
                    <span class="ad-sub">{{ f.descricao }}</span>
                  }
                </td>
                <td class="ad-frase-texto">{{ f.conteudo }}</td>
                <td class="md-suave">{{ f.criadaPor === 'plataforma' ? 'MoonDesk' : 'Empresa' }}</td>
                <td>
                  <div class="ad-acoes" style="justify-content: flex-end">
                    <button type="button" class="md-btn pequeno" (click)="editar(f)">Editar</button>
                    <button type="button" class="md-btn pequeno" (click)="store.removerFrase(e.id, f.id)">Remover</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="4" class="md-suave">Nenhuma frase cadastrada.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class FrasesEmpresaComponent {
  readonly store = inject(AdminStore);
  readonly empresa = input.required<Empresa>();
  @ViewChild('texto') texto?: ElementRef<HTMLTextAreaElement>;

  readonly variaveis = VARIAVEIS_FRASE;
  readonly edicao = signal<FraseEmpresa | null>(null);
  readonly erro = signal<string | null>(null);

  nova(): void {
    this.erro.set(null);
    this.edicao.set({ id: novoId(), comando: '', descricao: '', conteudo: '', criadaPor: 'plataforma' });
  }

  editar(f: FraseEmpresa): void {
    this.erro.set(null);
    this.edicao.set({ ...f });
  }

  campo(c: 'comando' | 'descricao' | 'conteudo', ev: Event): void {
    let v = (ev.target as HTMLInputElement).value;
    if (c === 'comando') {
      v = v.toLowerCase().replace(/^\//, '').replace(/[^a-z0-9_-]/g, '');
      (ev.target as HTMLInputElement).value = v;
    }
    this.edicao.update((f) => (f ? { ...f, [c]: v } : f));
  }

  /** Coloca a variável onde está o cursor da mensagem. */
  inserir(variavel: string): void {
    const f = this.edicao();
    if (!f) return;
    const trecho = `{${variavel}}`;
    const el = this.texto?.nativeElement;
    const ini = el?.selectionStart ?? f.conteudo.length;
    const fim = el?.selectionEnd ?? f.conteudo.length;
    const conteudo = f.conteudo.slice(0, ini) + trecho + f.conteudo.slice(fim);
    this.edicao.set({ ...f, conteudo });
    if (el) {
      el.value = conteudo;
      el.focus();
      el.setSelectionRange(ini + trecho.length, ini + trecho.length);
    }
  }

  salvar(): void {
    const f = this.edicao();
    if (!f) return;
    const erro = this.store.salvarFrase(this.empresa().id, f);
    this.erro.set(erro);
    if (!erro) this.edicao.set(null);
  }
}

// =====================================================================
// Aba "Relatório" — só números do atendimento, nunca o conteúdo dos chats
// =====================================================================

@Component({
  selector: 'md-admin-empresa-relatorio',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let e = empresa();
    @let m = e.metricas;
    <section class="ad-cartao">
      <h2>
        Relatório de atendimento <span class="md-suave">· últimos 30 dias</span>
        <span class="md-espaco"></span>
        <button type="button" class="md-btn pequeno" (click)="exportar()">Baixar planilha (CSV)</button>
      </h2>
      <p class="ad-vazio">
        Só números do atendimento. O conteúdo das conversas fica fechado para a plataforma (LGPD).
      </p>

      <div class="ad-numeros">
        <div class="ad-numero"><strong>{{ m.chamados }}</strong><span>Chamados</span></div>
        <div class="ad-numero"><strong>{{ m.resolvidos }}</strong><span>Resolvidos</span></div>
        <div class="ad-numero"><strong>{{ m.emAberto }}</strong><span>Em aberto</span></div>
        <div class="ad-numero"><strong>{{ tempo(m.primeiraRespostaMin) }}</strong><span>1ª resposta (média)</span></div>
        <div class="ad-numero"><strong>{{ tempo(m.resolucaoMin) }}</strong><span>Resolução (média)</span></div>
        <div class="ad-numero"><strong>{{ m.dentroDoSla === null ? '—' : m.dentroDoSla + '%' }}</strong><span>Dentro do SLA</span></div>
        <div class="ad-numero"><strong>{{ m.avaliacaoMedia === null ? '—' : m.avaliacaoMedia.toFixed(1) }}</strong><span>Avaliação média</span></div>
      </div>

      @if (m.chamados === 0) {
        <p class="ad-vazio">
          Ainda não há atendimentos registrados. Os números aparecem aqui quando a empresa começar a usar o WhatsApp no MoonDesk.
        </p>
      } @else {
        <div class="ad-grade">
          <div>
            <h3 class="ad-titulo-tabela">Por atendente</h3>
            <div class="ad-tabela-caixa">
              <table class="ad-tabela">
                <thead>
                  <tr><th>Atendente</th><th>Chamados</th><th>Resolvidos</th><th>1ª resposta</th></tr>
                </thead>
                <tbody>
                  @for (a of m.porAtendente; track a.nome) {
                    <tr style="cursor: default">
                      <td>{{ a.nome }}</td>
                      <td class="ad-num">{{ a.chamados }}</td>
                      <td class="ad-num">{{ a.resolvidos }}</td>
                      <td class="ad-num">{{ tempo(a.primeiraRespostaMin) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3 class="ad-titulo-tabela">Motivos de fechamento</h3>
            <div class="ad-tabela-caixa">
              <table class="ad-tabela">
                <thead>
                  <tr><th>Motivo</th><th>Quantidade</th></tr>
                </thead>
                <tbody>
                  @for (x of m.motivos; track x.motivo) {
                    <tr style="cursor: default">
                      <td>{{ x.motivo }}</td>
                      <td class="ad-num">{{ x.quantidade }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }
    </section>
  `,
})
export class RelatorioEmpresaComponent {
  readonly empresa = input.required<Empresa>();

  tempo(min: number | null): string {
    return duracao(min);
  }

  /** Planilha com os números (abre no Excel e no Google Sheets). */
  exportar(): void {
    const e = this.empresa();
    const m = e.metricas;
    const celula = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const linhas: (string | number | null)[][] = [
      ['Empresa', e.nomeFantasia],
      ['CNPJ', e.pais === 'Brasil' ? formatarCnpj(e.cnpj) : e.cnpj],
      ['Período', 'Últimos 30 dias'],
      [],
      ['Chamados', m.chamados],
      ['Resolvidos', m.resolvidos],
      ['Em aberto', m.emAberto],
      ['1ª resposta média (min)', m.primeiraRespostaMin],
      ['Resolução média (min)', m.resolucaoMin],
      ['Dentro do SLA (%)', m.dentroDoSla],
      ['Avaliação média', m.avaliacaoMedia],
      [],
      ['Atendente', 'Chamados', 'Resolvidos', '1ª resposta média (min)'],
      ...m.porAtendente.map((a) => [a.nome, a.chamados, a.resolvidos, a.primeiraRespostaMin]),
      [],
      ['Motivo de fechamento', 'Quantidade'],
      ...m.motivos.map((x) => [x.motivo, x.quantidade]),
      [],
      ['Dia', 'Chamados'],
      ...m.porDia.map((d) => [dataBr(d.dia), d.chamados]),
    ];
    // ";" e BOM para o Excel brasileiro abrir com acentos e colunas certas
    const csv = '﻿' + linhas.map((l) => l.map(celula).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-${e.nomeFantasia.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

// =====================================================================
// Aba "Financeiro" — valor, vencimento e faturas da empresa
// =====================================================================

@Component({
  selector: 'md-admin-empresa-financeiro',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let e = empresa();
    <div class="ad-grade">
      <section class="ad-cartao">
        <h2>Cobrança</h2>
        <div class="ad-linha-acao">
          <label class="ad-campo">
            <span>Valor mensal (R$)</span>
            <input type="number" min="0" step="0.01" [value]="e.valorMensal" (input)="valor.set(numero($event))" />
          </label>
          <label class="ad-campo">
            <span>Dia do vencimento</span>
            <input type="number" min="1" max="28" [value]="e.diaVencimento" (input)="dia.set(numero($event))" />
          </label>
          <button type="button" class="md-btn pequeno" (click)="salvar()">Salvar</button>
        </div>
        <p class="ad-vazio">
          @if (e.situacao === 'teste') {
            Em teste grátis: a primeira fatura é criada quando o contrato for ativado.
          } @else if (e.valorMensal <= 0) {
            Defina o valor para começar a gerar as faturas.
          } @else {
            A fatura de cada mês é criada sozinha, com vencimento todo dia {{ e.diaVencimento }}.
          }
        </p>
      </section>

      <section class="ad-cartao">
        <h2>Faturas <span class="md-suave">· {{ e.faturas.length }}</span></h2>
        @if (e.faturas.length === 0) {
          <p class="ad-vazio">Nenhuma fatura ainda.</p>
        } @else {
          <ul class="ad-lista">
            @for (f of e.faturas; track f.id) {
              <li>
                <span style="min-width: 70px">{{ mes(f.competencia) }}</span>
                <span class="ad-num">{{ reais(f.valor) }}</span>
                <span [class]="'ad-fatura ' + sit(f)">{{ rotulo[sit(f)] }}</span>
                <span class="md-espaco"></span>
                <span class="md-suave">{{ f.pagaEm ? 'paga em ' + data(f.pagaEm) : 'vence ' + data(f.vencimento) }}</span>
                @if (f.pagaEm) {
                  <button type="button" class="md-btn pequeno" (click)="store.desfazerPagamento(e.id, f.id)">Desfazer</button>
                } @else {
                  <button type="button" class="md-btn primario pequeno" (click)="store.marcarPaga(e.id, f.id)">Paga</button>
                }
              </li>
            }
          </ul>
        }
      </section>
    </div>
  `,
})
export class FinanceiroEmpresaComponent {
  readonly store = inject(AdminStore);
  readonly empresa = input.required<Empresa>();
  readonly rotulo = ROTULO_FATURA;
  readonly reais = reais;

  readonly valor = signal<number | null>(null);
  readonly dia = signal<number | null>(null);

  salvar(): void {
    const e = this.empresa();
    const valor = this.valor() ?? e.valorMensal;
    const dia = this.dia() ?? e.diaVencimento;
    if (valor < 0 || dia < 1 || dia > 28) {
      this.store.avisar('Confira o valor e o dia do vencimento (de 1 a 28).');
      return;
    }
    this.store.mudarCobranca(e.id, valor, dia);
    this.valor.set(null);
    this.dia.set(null);
  }

  sit(f: Fatura): SituacaoFatura {
    return situacaoFatura(f);
  }

  mes(c: string): string {
    return mesBr(c);
  }

  data(iso: string): string {
    return dataBr(iso);
  }

  numero(ev: Event): number {
    const n = Number((ev.target as HTMLInputElement).value);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }
}