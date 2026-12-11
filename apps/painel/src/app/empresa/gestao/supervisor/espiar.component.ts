import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { ChamadosStore } from '../../../compartilhado/chamados.store';
import { ConfigStore } from '../../../compartilhado/config.store';
import { LuaComponent } from '../../../compartilhado/componentes/lua.component';
import { calcularSla, formatarHora } from '../../../compartilhado/sla';

interface Linha {
  id: string;
  tipo: 'contato' | 'atendente' | 'sistema' | 'nota';
  quem: string;
  texto: string;
  hora: string;
  quando: number;
}

/**
 * Gaveta do Modo supervisor: espiar um chamado sem sair do painel.
 * Mostra as últimas mensagens e notas, deixa nota interna, atribui e assume.
 */
@Component({
  selector: 'md-espiar',
  standalone: true,
  imports: [LuaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host {
        position: fixed;
        z-index: 40;
        top: 12px;
        right: 12px;
        bottom: 12px;
        width: min(420px, calc(100vw - 24px));
        display: flex;
      }
      .md-espiar {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-height: 0;
        background: var(--md-superficie);
        border: 1px solid var(--md-linha);
        border-radius: 14px;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
        overflow: hidden;
      }
      .md-espiar-topo {
        display: flex;
        gap: 10px;
        align-items: flex-start;
        padding: 14px 16px;
        border-bottom: 1px solid var(--md-linha);
      }
      .md-espiar-topo div {
        flex: 1;
        min-width: 0;
      }
      .md-espiar-topo strong {
        display: block;
        font: 600 15px Sora, sans-serif;
      }
      .md-espiar-topo small {
        color: var(--md-texto-suave);
        font-size: 12px;
      }
      .md-espiar-acoes {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 10px 16px;
        border-bottom: 1px solid var(--md-linha);
      }
      .md-espiar-acoes select {
        min-height: 36px;
        background: var(--md-fundo);
        border: 1px solid var(--md-borda);
        border-radius: 10px;
        padding: 0 10px;
        color: inherit;
      }
      .md-espiar-conversa {
        flex: 1;
        overflow-y: auto;
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .md-espiar-msg {
        max-width: 85%;
        padding: 8px 10px;
        border-radius: 10px;
        background: var(--md-fundo);
        font-size: 13px;
        white-space: pre-wrap;
      }
      .md-espiar-msg.atendente {
        align-self: flex-end;
        background: color-mix(in srgb, var(--md-destaque) 22%, var(--md-fundo));
      }
      .md-espiar-msg.nota {
        align-self: stretch;
        max-width: none;
        border: 1px dashed var(--md-borda);
        background: transparent;
      }
      .md-espiar-msg.sistema {
        align-self: center;
        color: var(--md-texto-suave);
        font-size: 12px;
      }
      .md-espiar-msg small {
        display: block;
        margin-top: 2px;
        color: var(--md-texto-suave);
        font-size: 11px;
      }
      .md-espiar-nota {
        display: flex;
        gap: 8px;
        padding: 12px 16px;
        border-top: 1px solid var(--md-linha);
      }
      .md-espiar-nota textarea {
        flex: 1;
        min-height: 40px;
        max-height: 120px;
        resize: vertical;
        background: var(--md-fundo);
        border: 1px dashed var(--md-borda);
        border-radius: 10px;
        padding: 8px 10px;
        color: inherit;
        font: inherit;
        font-size: 13px;
      }
    `,
  ],
  template: `
    @if (chamado(); as c) {
      <aside class="md-espiar" role="dialog" [attr.aria-label]="'Espiar chamado de ' + c.contato.nome">
        <header class="md-espiar-topo">
          <md-lua [fase]="sla()!.fase" [tamanho]="28" />
          <div>
            <strong>{{ c.contato.nome }}</strong>
            <small>#{{ c.protocolo }} · {{ c.setor }} · {{ situacao() }} · {{ sla()!.rotulo }}</small>
          </div>
          <button type="button" class="md-icone-btn" aria-label="Fechar" title="Fechar" (click)="fechar.emit()">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18"></path>
            </svg>
          </button>
        </header>

        <div class="md-espiar-acoes">
          <label>
            <span class="sr-only">Atribuir a</span>
            <select (change)="atribuir($event)" [disabled]="c.status === 'resolvido'">
              <option value="" disabled [selected]="true">Atribuir a…</option>
              <option value="__fila">Fila de {{ c.setor }}</option>
              @for (a of pessoas(); track a.id) {
                <option [value]="a.id" [disabled]="a.id === c.atendenteId">{{ a.nome }}{{ a.id === c.atendenteId ? ' (atual)' : '' }}</option>
              }
            </select>
          </label>
          @if (c.atendenteId !== store.eu.id && c.status !== 'resolvido') {
            <button type="button" class="md-btn" (click)="assumir()">Assumir</button>
          }
          <button type="button" class="md-btn primario" (click)="abrir.emit()">Abrir no Atendimento</button>
        </div>

        <div class="md-espiar-conversa" aria-live="polite">
          @for (l of linhas(); track l.id) {
            <div class="md-espiar-msg" [class.atendente]="l.tipo === 'atendente'" [class.nota]="l.tipo === 'nota'" [class.sistema]="l.tipo === 'sistema'">
              @if (l.tipo === 'nota') {
                <strong>Nota interna · </strong>
              }
              {{ l.texto }}
              <small>{{ l.quem }} · {{ l.hora }}</small>
            </div>
          } @empty {
            <p class="md-espiar-msg sistema">Sem mensagens ainda.</p>
          }
        </div>

        @if (c.status !== 'resolvido') {
          <div class="md-espiar-nota">
            <label class="sr-only" for="md-espiar-nota">Nota interna</label>
            <textarea
              id="md-espiar-nota"
              placeholder="Nota interna para a equipe (o cliente não vê)…"
              [value]="nota()"
              (input)="nota.set(valor($event))"
              (keydown.enter)="enviarNota($event)"
            ></textarea>
            <button type="button" class="md-btn" [disabled]="!nota().trim()" (click)="enviarNota()">Enviar nota</button>
          </div>
        }
      </aside>
    }
  `,
})
export class EspiarComponent {
  readonly store = inject(ChamadosStore);
  private readonly config = inject(ConfigStore);

  readonly chamadoId = input.required<string>();
  readonly fechar = output<void>();
  readonly abrir = output<void>();

  readonly nota = signal('');

  readonly chamado = computed(() => this.store.chamados().find((c) => c.id === this.chamadoId()) ?? null);
  readonly sla = computed(() => {
    const c = this.chamado();
    return c ? calcularSla(c, this.store.agora()) : null;
  });

  /** Pessoas ativas do setor do chamado. */
  readonly pessoas = computed(() => {
    const setor = this.chamado()?.setor;
    return this.config.equipeAtiva().filter((a) => !setor || a.setores.includes(setor));
  });

  /** Últimas 30 mensagens e notas, em ordem de tempo. */
  readonly linhas = computed<Linha[]>(() => {
    const c = this.chamado();
    if (!c) return [];
    const msgs: Linha[] = c.mensagens.map((m) => ({
      id: m.id,
      tipo: m.autor,
      quem: m.autor === 'contato' ? c.contato.nome : (m.autorNome ?? 'Sistema'),
      texto: m.texto || (m.anexo ? `[anexo] ${m.anexo.nome}` : m.audio ? `[áudio ${m.audio}]` : ''),
      hora: formatarHora(m.criadaEm),
      quando: m.criadaEm.getTime(),
    }));
    const notas: Linha[] = c.notas.map((n) => ({
      id: n.id,
      tipo: 'nota',
      quem: n.autorNome,
      texto: n.texto,
      hora: formatarHora(n.criadaEm),
      quando: n.criadaEm.getTime(),
    }));
    return [...msgs, ...notas].sort((a, b) => a.quando - b.quando).slice(-30);
  });

  situacao(): string {
    const c = this.chamado();
    if (!c) return '';
    if (c.status === 'fila') return 'na fila';
    if (c.status === 'resolvido') return 'resolvido';
    const quem = c.atendenteId === this.store.eu.id ? 'com você' : `com ${c.atendenteNome}`;
    return c.status === 'aguardando_cliente' ? `${quem} · aguardando cliente` : quem;
  }

  valor(e: Event): string {
    return (e.target as HTMLTextAreaElement).value;
  }

  atribuir(e: Event): void {
    const c = this.chamado();
    const sel = e.target as HTMLSelectElement;
    if (!c || !sel.value) return;
    this.store.transferir(c.id, c.setor, sel.value === '__fila' ? null : sel.value, '');
    sel.value = '';
  }

  assumir(): void {
    const c = this.chamado();
    if (c) this.store.assumir(c.id);
  }

  enviarNota(e?: Event): void {
    if (e instanceof KeyboardEvent && e.shiftKey) return; // Shift+Enter quebra linha
    e?.preventDefault();
    const c = this.chamado();
    const texto = this.nota().trim();
    if (!c || !texto) return;
    this.store.adicionarNota(c.id, texto);
    this.nota.set('');
  }
}
