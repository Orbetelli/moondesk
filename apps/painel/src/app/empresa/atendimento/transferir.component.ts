import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ConfigStore } from '../../compartilhado/config.store';
import { Chamado } from '../../compartilhado/models';

/** Janela para passar o chamado a outro atendente ou devolver à fila de um setor. */
@Component({
  selector: 'md-transferir',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './transferir.component.html',
})
export class TransferirComponent implements OnInit {
  private readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);

  readonly chamado = input.required<Chamado>();
  readonly fechar = output<void>();

  readonly setor = signal('');
  readonly atendenteId = signal<string | null>(null); // null = fila do setor
  readonly nota = signal('');

  /** Atendentes ativos do setor escolhido, menos quem já está com o chamado. */
  readonly atendentes = computed(() =>
    this.config
      .equipeAtiva()
      .filter((a) => a.setores.includes(this.setor()) && a.id !== this.chamado().atendenteId)
      .sort((a, b) => Number(b.online) - Number(a.online)),
  );

  ngOnInit(): void {
    this.setor.set(this.chamado().setor);
  }

  @HostListener('document:keydown.escape')
  aoEsc(): void {
    this.fechar.emit();
  }

  escolherSetor(e: Event): void {
    this.setor.set((e.target as HTMLSelectElement).value);
    this.atendenteId.set(null);
  }

  valor(e: Event): string {
    return (e.target as HTMLTextAreaElement).value;
  }

  confirmar(): void {
    this.store.transferir(this.chamado().id, this.setor(), this.atendenteId(), this.nota());
    this.fechar.emit();
  }
}