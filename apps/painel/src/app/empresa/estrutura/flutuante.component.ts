import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { LuaComponent } from '../../compartilhado/componentes/lua.component';
import { FlutuanteService } from '../../compartilhado/flutuante.service';
import { Chamado } from '../../compartilhado/models';
import { calcularSla, formatarHora } from '../../compartilhado/sla';

/**
 * Conteúdo da janelinha flutuante. É renderizado no painel e movido para dentro
 * da janela Picture-in-Picture, então usa os mesmos dados (signals) do painel.
 */
@Component({
  selector: 'md-flutuante',
  standalone: true,
  imports: [LuaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host {
        display: none;
      }
    `,
  ],
  template: `
    @if (flut.aberta()) {
      <div #raiz class="md-flut" [class.alerta]="alerta()">
        <header class="md-flut-topo">
          <strong>moondesk</strong>
          <span class="md-flut-quem">{{ store.eu.nome }}</span>
        </header>

        <div class="md-flut-numeros">
          <button type="button" [class.ativo]="aba() === 'meus'" (click)="aba.set('meus'); aberto.set(null)">
            <b>{{ store.meus().length }}</b> meus
          </button>
          <button type="button" [class.ativo]="aba() === 'fila'" (click)="aba.set('fila'); aberto.set(null)">
            <b>{{ store.fila().length }}</b> fila
          </button>
          <span [class.urgente]="store.resumo().urgentes > 0"><b>{{ store.resumo().urgentes }}</b> perto de estourar</span>
        </div>

        @if (chamadoAberto(); as c) {
          <!-- Mini-chat do chamado escolhido -->
          <div class="md-flut-chat">
            <div class="md-flut-chat-topo">
              <button type="button" class="md-flut-voltar" (click)="aberto.set(null)" aria-label="Voltar para a lista">←</button>
              <md-lua [fase]="sla(c).fase" [tamanho]="18" />
              <span><strong>{{ c.contato.nome }}</strong> · #{{ c.protocolo }} · {{ sla(c).rotulo }}</span>
            </div>
            <div class="md-flut-msgs">
              @for (m of ultimas(c); track m.id) {
                <div class="md-flut-msg" [class.eu]="m.autor === 'atendente'" [class.sistema]="m.autor === 'sistema'">
                  {{ m.texto || '[anexo]' }} <small>{{ hora(m.criadaEm) }}</small>
                </div>
              }
            </div>
            @if (podeResponder(c)) {
              <div class="md-flut-resposta">
                <textarea
                  rows="2"
                  placeholder="Responder ao cliente…"
                  [value]="texto()"
                  (input)="texto.set(valor($event))"
                  (keydown.enter)="enviar(c, $event)"
                ></textarea>
                <button type="button" class="md-btn primario" [disabled]="!texto().trim()" (click)="enviar(c)">Enviar</button>
              </div>
            } @else if (c.status === 'fila') {
              <button type="button" class="md-btn primario md-flut-largo" (click)="store.assumir(c.id)">Assumir e responder</button>
            }
            <button type="button" class="md-btn md-flut-largo" (click)="abrirNoPainel(c)">Abrir no MoonDesk</button>
          </div>
        } @else {
          <ul class="md-flut-lista">
            @for (c of lista(); track c.id) {
              <li>
                <button type="button" (click)="abrir(c)">
                  <md-lua [fase]="sla(c).fase" [tamanho]="18" />
                  <span class="md-flut-nome">{{ c.contato.nome }}</span>
                  @if (c.naoLidas) {
                    <span class="md-flut-badge">{{ c.naoLidas }}</span>
                  }
                  <span class="md-flut-tempo">{{ sla(c).rotulo }}</span>
                </button>
              </li>
            } @empty {
              <li class="md-flut-vazio">{{ aba() === 'meus' ? 'Nenhum chamado com você.' : 'Fila vazia.' }}</li>
            }
          </ul>
          @if (store.fila().length > 0) {
            <button type="button" class="md-btn primario md-flut-largo" (click)="pegar()">Pegar o próximo</button>
          }
        }
      </div>
    }
  `,
})
export class FlutuanteComponent {
  readonly flut = inject(FlutuanteService);
  readonly store = inject(ChamadosStore);
  private readonly router = inject(Router);

  private readonly raiz = viewChild<ElementRef<HTMLElement>>('raiz');

  readonly aba = signal<'meus' | 'fila'>('meus');
  readonly aberto = signal<string | null>(null);
  readonly texto = signal('');
  readonly alerta = signal(false);

  readonly lista = computed(() => (this.aba() === 'meus' ? this.store.meus() : this.store.fila().slice(0, 12)));
  readonly chamadoAberto = computed(() => {
    const id = this.aberto();
    return id ? (this.store.chamados().find((c) => c.id === id) ?? null) : null;
  });

  constructor() {
    // Quando a janelinha abre, move o conteúdo para dentro dela
    effect(() => {
      const j = this.flut.janela();
      const el = this.raiz()?.nativeElement;
      if (j && el && el.ownerDocument !== j.document) j.document.body.append(el);
    });

    // Pisca a janelinha quando chega chamado na fila ou mensagem nova
    let antes = 0;
    effect(() => {
      const total = this.store.indicadores().naFila + this.store.meus().reduce((t, c) => t + (c.naoLidas ?? 0), 0);
      if (total > antes) {
        this.alerta.set(true);
        setTimeout(() => this.alerta.set(false), 1600);
      }
      antes = total;
    });
  }

  sla(c: Chamado) {
    return calcularSla(c, this.store.agora());
  }

  hora(d: Date): string {
    return formatarHora(d);
  }

  ultimas(c: Chamado) {
    return c.mensagens.slice(-6);
  }

  podeResponder(c: Chamado): boolean {
    return c.atendenteId === this.store.eu.id && (c.status === 'em_atendimento' || c.status === 'aguardando_cliente');
  }

  valor(e: Event): string {
    return (e.target as HTMLTextAreaElement).value;
  }

  abrir(c: Chamado): void {
    this.aberto.set(c.id);
    this.texto.set('');
    if (this.podeResponder(c)) this.store.selecionar(c.id); // zera as não lidas
  }

  pegar(): void {
    const proximo = this.store.fila()[0];
    if (!proximo) return;
    this.store.assumir(proximo.id);
    this.aba.set('meus');
    this.aberto.set(proximo.id);
  }

  enviar(c: Chamado, e?: Event): void {
    if (e instanceof KeyboardEvent && e.shiftKey) return; // Shift+Enter quebra linha
    e?.preventDefault();
    const t = this.texto().trim();
    if (!t) return;
    this.store.enviar(c.id, t);
    this.texto.set('');
  }

  abrirNoPainel(c: Chamado): void {
    this.store.selecionar(c.id);
    this.store.aba.set(c.status === 'fila' ? 'fila' : 'meus');
    void this.router.navigateByUrl('/');
    this.flut.focarPainel();
  }
}
