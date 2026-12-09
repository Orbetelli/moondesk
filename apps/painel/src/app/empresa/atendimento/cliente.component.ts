import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ConfigStore } from '../../compartilhado/config.store';
import { Chamado, Contato } from '../../compartilhado/models';

const ROTULO_STATUS: Record<Chamado['status'], string> = {
  fila: 'Na fila',
  em_atendimento: 'Em atendimento',
  aguardando_cliente: 'Aguardando cliente',
  resolvido: 'Resolvido',
};

/** Coluna ao lado do chat com tudo sobre o cliente do chamado aberto. */
@Component({
  selector: 'md-cliente',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      flex: 0 0 300px;
      min-width: 0;
      min-height: 0;
      display: flex;
      margin-left: 12px;
    }

    .md-cliente {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
      background: var(--md-superficie);
      border: 1px solid var(--md-linha);
      border-radius: 12px;
    }

    .md-cliente-topo {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 10px 14px 16px;
    }

    .md-cliente-topo .md-avatar {
      flex: none;
      width: 36px;
      height: 36px;
      font-size: 14px;
    }

    .md-cliente-topo .md-icone-btn {
      flex: none;
      width: 32px;
      height: 32px;
    }

    .md-cliente-quem {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .md-cliente-quem strong {
      font-size: 14px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .md-cliente-quem .md-contador {
      font-size: 12px;
      color: var(--md-texto-suave);
    }

    .md-cliente-numeros {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border-top: 1px solid var(--md-linha);
      border-bottom: 1px solid var(--md-linha);
    }

    .md-cliente-numeros > div {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 10px 12px 10px 16px;
    }

    .md-cliente-numeros > div + div {
      border-left: 1px solid var(--md-linha);
    }

    .md-cliente-numeros .md-contador {
      font-size: 16px;
      font-weight: 600;
    }

    .md-cliente-numeros .md-numero-rotulo {
      font-size: 11px;
      color: var(--md-texto-suave);
    }

    .md-cliente-corpo {
      flex: 1;
      overflow-y: auto;
      padding: 0 16px 12px;
    }

    .md-cliente-secao {
      padding: 14px 0;
    }

    .md-cliente-secao + .md-cliente-secao {
      border-top: 1px solid var(--md-linha);
    }

    .md-cliente-titulo {
      margin: 0 0 10px;
      font: 600 11px Inter, system-ui, sans-serif;
      color: var(--md-texto-suave);
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    .md-cliente-dados {
      margin: 0;
      display: grid;
      grid-template-columns: 64px minmax(0, 1fr);
      gap: 6px 10px;
      font-size: 13px;
    }

    .md-cliente-dados dt {
      color: var(--md-texto-suave);
    }

    .md-cliente-dados dd {
      margin: 0;
      word-break: break-word;
    }

    .md-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .md-cliente .md-chip {
      min-height: 24px;
      padding: 0 8px;
      font-size: 11px;
    }

    .md-cliente-obs {
      box-sizing: border-box;
      width: 100%;
      min-height: 64px;
      resize: vertical;
      background: transparent;
      border: 1px solid var(--md-linha);
      border-radius: 8px;
      padding: 8px 10px;
      font: 13px/1.5 Inter, system-ui, sans-serif;
      color: var(--md-texto);
    }

    .md-cliente-obs:focus {
      outline: none;
      border-color: var(--md-destaque);
    }

    .md-cliente-historico {
      list-style: none;
      margin: 0 -8px;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .md-cliente-historico button {
      box-sizing: border-box;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 8px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--md-texto);
      text-align: left;
      font: 12px Inter, system-ui, sans-serif;
      cursor: pointer;
    }

    .md-cliente-historico button:hover:not(:disabled),
    .md-cliente-historico button.atual {
      background: var(--md-elevado);
    }

    .md-cliente-historico button.atual {
      cursor: default;
    }

    .md-cliente-hist-linha {
      display: flex;
      justify-content: space-between;
      color: var(--md-texto-suave);
    }

    .md-cliente-hist-assunto {
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .md-cliente-hist-status {
      color: var(--md-texto-suave);
    }

    .md-cliente-hist-status[data-status='resolvido'] {
      color: var(--md-lua-cheia);
    }

    @media (max-width: 1300px) {
      :host {
        flex-basis: 260px;
      }
    }

    /* Até 1200px (notebook e celular): vira gaveta por cima do chat */
    @media (max-width: 1200px) {
      :host {
        position: fixed;
        z-index: 30;
        top: 12px;
        right: 12px;
        bottom: 12px;
        width: min(340px, calc(100vw - 24px));
        margin-left: 0;
        border-radius: 12px;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
      }
    }
  `],
  template: `
    @if (store.selecionado(); as c) {
      <aside class="md-cliente" aria-label="Painel do cliente">
        <header class="md-cliente-topo">
          <span class="md-avatar" aria-hidden="true">{{ inicial(c.contato) }}</span>
          <div class="md-cliente-quem">
            <strong>{{ c.contato.nome }}</strong>
            <span class="md-contador">{{ telefone(c.contato.telefone) }}</span>
          </div>
          <button type="button" class="md-icone-btn" (click)="store.alternarPainelCliente()" aria-label="Fechar painel do cliente">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18"></path>
            </svg>
          </button>
        </header>

        <div class="md-cliente-numeros">
          <div>
            <span class="md-contador">{{ historico().length }}</span>
            <span class="md-numero-rotulo">chamados</span>
          </div>
          <div>
            <span class="md-contador">{{ resolvidos() }}</span>
            <span class="md-numero-rotulo">resolvidos</span>
          </div>
          <div>
            <span class="md-contador">{{ desde(c.contato) }}</span>
            <span class="md-numero-rotulo">cliente desde</span>
          </div>
        </div>

        <div class="md-cliente-corpo">
          @if (c.contato.email || c.contato.empresa) {
            <section class="md-cliente-secao">
              <h3 class="md-cliente-titulo">Contato</h3>
              <dl class="md-cliente-dados">
                @if (c.contato.email) {
                  <dt>E-mail</dt>
                  <dd>{{ c.contato.email }}</dd>
                }
                @if (c.contato.empresa) {
                  <dt>Empresa</dt>
                  <dd>{{ c.contato.empresa }}</dd>
                }
              </dl>
            </section>
          }

          <section class="md-cliente-secao">
            <h3 class="md-cliente-titulo">Etiquetas</h3>
            <span class="md-chips">
              @for (e of config.etiquetas(); track e.id) {
                <button
                  type="button"
                  class="md-chip alternavel"
                  [class.ligado]="(c.contato.etiquetas ?? []).includes(e.id)"
                  [attr.aria-pressed]="(c.contato.etiquetas ?? []).includes(e.id)"
                  (click)="alternarEtiqueta(c.contato, e.id)"
                >
                  <span class="md-chip-ponto" [attr.data-cor]="e.cor"></span>{{ e.nome }}
                </button>
              }
            </span>
          </section>

          <section class="md-cliente-secao">
            <h3 class="md-cliente-titulo"><label for="md-cliente-obs">Observações</label></h3>
            <textarea
              id="md-cliente-obs"
              class="md-cliente-obs"
              rows="3"
              placeholder="Ex.: prefere contato à tarde"
              [value]="c.contato.observacoes ?? ''"
              (change)="salvarObservacoes(c.contato, $event)"
            ></textarea>
          </section>

          <section class="md-cliente-secao">
            <h3 class="md-cliente-titulo">Histórico</h3>
            <ul class="md-cliente-historico">
              @for (h of historico(); track h.id) {
                <li>
                  <button type="button" [class.atual]="h.id === c.id" (click)="store.selecionar(h.id)" [disabled]="h.id === c.id">
                    <span class="md-cliente-hist-linha">
                      <span class="md-contador">#{{ h.protocolo }}</span>
                      <span class="md-cliente-hist-data">{{ data(h.slaInicio) }}</span>
                    </span>
                    <span class="md-cliente-hist-assunto">{{ h.assunto }}</span>
                    <span class="md-cliente-hist-status" [attr.data-status]="h.status">
                      {{ status(h) }}
                      @if (h.fechamento) {
                        · {{ h.fechamento.motivo }}
                      }
                    </span>
                  </button>
                </li>
              }
            </ul>
          </section>
        </div>
      </aside>
    }
    `,
})
export class ClienteComponent {
  readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);

  readonly historico = computed(() => {
    const c = this.store.selecionado();
    return c ? this.store.chamadosDoContato(c.contato.id) : [];
  });

  readonly resolvidos = computed(() => this.historico().filter((h) => h.status === 'resolvido').length);

  inicial(c: Contato): string {
    return c.nome.trim().charAt(0).toUpperCase();
  }

  telefone(t: string): string {
    const d = t.replace(/\D/g, '');
    if (d.length === 13) return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 9)}-${d.slice(9)}`;
    if (d.length === 12) return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 8)}-${d.slice(8)}`;
    return t;
  }

  desde(c: Contato): string {
    return c.criadoEm ? c.criadoEm.toLocaleDateString('pt-BR', { month: '2-digit', year: '2-digit' }) : '—';
  }

  status(c: Chamado): string {
    return ROTULO_STATUS[c.status];
  }

  data(d: Date): string {
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  }

  alternarEtiqueta(contato: Contato, id: string): void {
    const atuais = contato.etiquetas ?? [];
    this.store.atualizarContato({
      ...contato,
      etiquetas: atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id],
    });
  }

  salvarObservacoes(contato: Contato, e: Event): void {
    const texto = (e.target as HTMLTextAreaElement).value.trim();
    if (texto === (contato.observacoes ?? '')) return;
    this.store.atualizarContato({ ...contato, observacoes: texto || undefined });
  }
}
