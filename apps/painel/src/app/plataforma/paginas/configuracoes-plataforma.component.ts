import { LISTA_PLANOS, planoValido } from '../../compartilhado/planos';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ConfigPlataforma, LISTA_SEGMENTOS, Segmento } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

type CampoNumero = 'diasTeste' | 'limitePadrao' | 'valorPadrao' | 'diaVencimentoPadrao' | 'alertaTesteDias' | 'alertaConviteDias';

/** /admin/configuracoes — padrões da plataforma e modelos de cada segmento. Só o Dono. */
@Component({
  selector: 'md-admin-configuracoes',
  host: { class: 'md-pagina' },
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Configurações da plataforma</h1>
        <span class="md-espaco"></span>
        @if (alterado()) {
          <button type="button" class="md-btn" (click)="descartar()">Descartar</button>
        }
        <button type="button" class="md-btn primario" [disabled]="!alterado() || !!erro()" (click)="salvar()">Salvar</button>
      </header>
      @if (erro()) {
        <div class="ad-alerta perigo" role="alert">{{ erro() }}</div>
      }

      <div class="ad-grade">
        <section class="ad-cartao">
          <h2>Novas empresas</h2>
          <div class="ad-form" style="grid-template-columns: repeat(2, 1fr)">
            <label class="ad-campo">
              <span>Dias de teste grátis</span>
              <input type="number" min="1" max="90" [value]="c().diasTeste" (input)="numero('diasTeste', $event)" />
            </label>
            <label class="ad-campo">
              <span>Plano do teste grátis</span>
              <select (change)="escolherPlanoTeste($event)">
                @for (p of planos; track p.id) {
                  <option [value]="p.id" [selected]="p.id === c().planoTeste">{{ p.nome }}</option>
                }
              </select>
              <small>Já vem escolhido na Nova empresa; acessos e valor vêm do plano.</small>
            </label>
            <label class="ad-campo">
              <span>Dia de vencimento padrão</span>
              <input type="number" min="1" max="28" [value]="c().diaVencimentoPadrao" (input)="numero('diaVencimentoPadrao', $event)" />
            </label>
          </div>
        </section>

        <section class="ad-cartao">
          <h2>Alertas e automações</h2>
          <div class="ad-form" style="grid-template-columns: repeat(2, 1fr)">
            <label class="ad-campo">
              <span>Avisar fim do teste com</span>
              <input type="number" min="1" max="30" [value]="c().alertaTesteDias" (input)="numero('alertaTesteDias', $event)" />
              <small>dias de antecedência</small>
            </label>
            <label class="ad-campo">
              <span>Convite parado há mais de</span>
              <input type="number" min="1" max="30" [value]="c().alertaConviteDias" (input)="numero('alertaConviteDias', $event)" />
              <small>dias</small>
            </label>
            <label class="ad-opcao-linha">
              <input type="checkbox" [checked]="c().suspenderAoVencer" (change)="alternarSuspender($event)" />
              Suspender a empresa sozinho quando o teste grátis acabar
            </label>
          </div>
        </section>
      </div>

      <section class="ad-cartao">
        <h2>
          Modelos por segmento
          <span class="md-suave">· o que cada empresa nova já recebe</span>
          <span class="md-espaco"></span>
          <button type="button" class="md-btn pequeno" (click)="store.restaurarModelos(); descartar()">Restaurar originais</button>
        </h2>

        <div class="ad-segmentos" role="group" aria-label="Segmento">
          @for (s of segmentos; track s.valor) {
            <button type="button" [attr.aria-pressed]="seg() === s.valor" (click)="seg.set(s.valor)">{{ s.rotulo }}</button>
          }
        </div>

        @let m = c().segmentos[seg()];
        <div class="ad-grade">
          <div class="ad-campo">
            <span>Setores</span>
            <div class="ad-acoes">
              @for (x of m.setores; track x; let i = $index) {
                <span class="ad-chip">{{ x }} <button type="button" [attr.aria-label]="'Remover ' + x" (click)="remover('setores', i)">×</button></span>
              }
            </div>
            <div class="ad-com-botao">
              <input #novoSetor placeholder="Novo setor" (keydown.enter)="adicionar('setores', novoSetor)" />
              <button type="button" class="md-btn pequeno" (click)="adicionar('setores', novoSetor)">Adicionar</button>
            </div>
          </div>
          <div class="ad-campo">
            <span>Motivos de fechamento</span>
            <div class="ad-acoes">
              @for (x of m.motivos; track x; let i = $index) {
                <span class="ad-chip">{{ x }} <button type="button" [attr.aria-label]="'Remover ' + x" (click)="remover('motivos', i)">×</button></span>
              }
            </div>
            <div class="ad-com-botao">
              <input #novoMotivo placeholder="Novo motivo" (keydown.enter)="adicionar('motivos', novoMotivo)" />
              <button type="button" class="md-btn pequeno" (click)="adicionar('motivos', novoMotivo)">Adicionar</button>
            </div>
          </div>
        </div>

        <div class="ad-campo">
          <span>Frases prontas</span>
          <ul class="ad-lista">
            @for (a of m.atalhos; track a.comando; let i = $index) {
              <li>
                <code class="ad-comando">{{ a.comando }}</code>
                <span class="ad-frase-texto" style="flex: 1">{{ a.conteudo }}</span>
                <button type="button" class="md-btn pequeno" (click)="removerFrase(i)">Remover</button>
              </li>
            } @empty {
              <li class="md-suave">Nenhuma frase neste modelo.</li>
            }
          </ul>
          <div class="ad-form" style="max-width: none">
            <label class="ad-campo ad-c2">
              <span class="sr-only">Comando</span>
              <input #cmd placeholder="/comando" />
            </label>
            <label class="ad-campo ad-c4">
              <span class="sr-only">Mensagem</span>
              <input #txt placeholder="Mensagem (pode usar {cliente_nome}, {protocolo}...)" />
            </label>
          </div>
          <div class="ad-acoes">
            <button type="button" class="md-btn pequeno" (click)="adicionarFrase(cmd, txt)">Adicionar frase</button>
          </div>
        </div>
        <p class="ad-vazio">Mudanças aqui valem para as próximas empresas. As que já existem não mudam.</p>
      </section>
    </main>
  `,
})
export class ConfiguracoesPlataformaComponent {
  readonly store = inject(AdminStore);
  readonly segmentos = LISTA_SEGMENTOS;

  /** Rascunho: só vai para a plataforma quando clicar em Salvar. */
  readonly c = signal<ConfigPlataforma>(structuredClone(this.store.config()));
  readonly seg = signal<Segmento>('varejo');
  readonly alterado = computed(() => JSON.stringify(this.c()) !== JSON.stringify(this.store.config()));

  readonly erro = computed(() => {
    const c = this.c();
    if (!(c.diasTeste >= 1 && c.diasTeste <= 90)) return 'Dias de teste: entre 1 e 90.';
    if (!(c.limitePadrao >= 1 && c.limitePadrao <= 500)) return 'Limite padrão: entre 1 e 500.';
    if (!(c.valorPadrao >= 0)) return 'Valor padrão inválido.';
    if (!(c.diaVencimentoPadrao >= 1 && c.diaVencimentoPadrao <= 28)) return 'Dia de vencimento: entre 1 e 28.';
    if (!(c.alertaTesteDias >= 1 && c.alertaTesteDias <= 30)) return 'Aviso do teste: entre 1 e 30 dias.';
    if (!(c.alertaConviteDias >= 1 && c.alertaConviteDias <= 30)) return 'Aviso de convite: entre 1 e 30 dias.';
    return null;
  });

  readonly planos = LISTA_PLANOS;

  escolherPlanoTeste(ev: Event): void {
    const v = (ev.target as HTMLSelectElement).value;
    if (planoValido(v)) this.c.update((c) => ({ ...c, planoTeste: v }));
  }

  numero(campo: CampoNumero, ev: Event): void {
    const n = Number((ev.target as HTMLInputElement).value);
    const v = !Number.isFinite(n) ? 0 : campo === 'valorPadrao' ? Math.round(n * 100) / 100 : Math.round(n);
    this.c.update((c) => ({ ...c, [campo]: v }));
  }

  alternarSuspender(ev: Event): void {
    const v = (ev.target as HTMLInputElement).checked;
    this.c.update((c) => ({ ...c, suspenderAoVencer: v }));
  }

  adicionar(lista: 'setores' | 'motivos', input: HTMLInputElement): void {
    const v = input.value.trim();
    if (!v) return;
    this.mudarModelo((m) => (m[lista].includes(v) ? m : { ...m, [lista]: [...m[lista], v] }));
    input.value = '';
  }

  remover(lista: 'setores' | 'motivos', i: number): void {
    this.mudarModelo((m) => ({ ...m, [lista]: m[lista].filter((_, j) => j !== i) }));
  }

  adicionarFrase(cmd: HTMLInputElement, txt: HTMLInputElement): void {
    const comando = '/' + cmd.value.trim().toLowerCase().replace(/^\//, '').replace(/[^a-z0-9_-]/g, '');
    const conteudo = txt.value.trim();
    if (comando.length < 3 || !conteudo) return;
    this.mudarModelo((m) =>
      m.atalhos.some((a) => a.comando === comando) ? m : { ...m, atalhos: [...m.atalhos, { comando, conteudo }] },
    );
    cmd.value = '';
    txt.value = '';
  }

  removerFrase(i: number): void {
    this.mudarModelo((m) => ({ ...m, atalhos: m.atalhos.filter((_, j) => j !== i) }));
  }

  salvar(): void {
    if (this.erro()) return;
    this.store.salvarConfig(this.c());
  }

  descartar(): void {
    this.c.set(structuredClone(this.store.config()));
  }

  private mudarModelo(fn: (m: ConfigPlataforma['segmentos'][Segmento]) => ConfigPlataforma['segmentos'][Segmento]): void {
    const s = this.seg();
    this.c.update((c) => ({ ...c, segmentos: { ...c.segmentos, [s]: fn(c.segmentos[s]) } }));
  }
}
