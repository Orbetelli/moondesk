import { ChangeDetectionStrategy, Component, HostListener, inject, input, output, signal } from '@angular/core';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ConfigStore } from '../../compartilhado/config.store';
import { Chamado } from '../../compartilhado/models';

/** Janela de fechamento: o atendente escolhe o motivo antes de resolver. */
@Component({
  selector: 'md-resolver',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="md-sobreposicao centro" (click)="fechar.emit()">
      <div class="md-dialogo" role="dialog" aria-modal="true" aria-labelledby="md-rs-titulo" (click)="$event.stopPropagation()">
        <header class="md-gaveta-topo">
          <h2 id="md-rs-titulo" class="md-titulo">Resolver chamado #{{ chamado().protocolo }}</h2>
          <button type="button" class="md-icone-btn" (click)="fechar.emit()" aria-label="Fechar">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18"></path>
            </svg>
          </button>
        </header>

        <fieldset class="md-opcoes">
          <legend>Motivo do fechamento</legend>
          <div class="md-motivos">
            @for (m of config.motivosFechamento(); track m) {
              <label class="md-opcao" [class.marcada]="motivo() === m">
                <input type="radio" name="motivo" [checked]="motivo() === m" (change)="motivo.set(m)" />
                <span><strong>{{ m }}</strong></span>
              </label>
            }
          </div>
        </fieldset>

        <label class="md-campo">
          Comentário (opcional, só a equipe vê)
          <textarea rows="2" [value]="comentario()" (input)="comentario.set(valor($event))"></textarea>
        </label>

        @if ((chamado().agendadas ?? []).length > 0) {
          <p class="md-dica">
            Este chamado tem {{ (chamado().agendadas ?? []).length }} mensagem(ns) agendada(s). Elas serão enviadas mesmo assim.
          </p>
        }
        @if (erro()) {
          <p class="md-erro-caixa" role="alert">{{ erro() }}</p>
        }

        <footer class="md-dialogo-rodape">
          <button type="button" class="md-btn" (click)="fechar.emit()">Cancelar</button>
          <button type="button" class="md-btn primario" (click)="confirmar()">Resolver chamado</button>
        </footer>
      </div>
    </div>
  `,
})
export class ResolverComponent {
  private readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);

  readonly chamado = input.required<Chamado>();
  readonly fechar = output<void>();

  readonly motivo = signal<string | null>(null);
  readonly comentario = signal('');
  readonly erro = signal<string | null>(null);

  @HostListener('document:keydown.escape')
  aoEsc(): void {
    this.fechar.emit();
  }

  valor(e: Event): string {
    return (e.target as HTMLTextAreaElement).value;
  }

  confirmar(): void {
    const motivo = this.motivo();
    if (!motivo) {
      this.erro.set('Escolha o motivo do fechamento.');
      return;
    }
    this.store.resolver(this.chamado().id, motivo, this.comentario());
    this.fechar.emit();
  }
}