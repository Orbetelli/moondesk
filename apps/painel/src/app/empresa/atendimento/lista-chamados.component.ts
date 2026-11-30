import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { ChamadosStore, dataCurta } from '../../compartilhado/chamados.store';
import { Aba, Chamado } from '../../compartilhado/models';
import { COR_FASE, calcularSla, duracaoMin } from '../../compartilhado/sla';
import { LuaComponent } from '../../compartilhado/componentes/lua.component';

@Component({
  selector: 'md-lista-chamados',
  standalone: true,
  imports: [LuaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lista-chamados.component.html',
})
export class ListaChamadosComponent {
  readonly store = inject(ChamadosStore);
  readonly novoContato = output<void>();
  readonly dataCurta = dataCurta;

  readonly abas: { id: Aba; rotulo: string }[] = [
    { id: 'meus', rotulo: 'Meus' },
    { id: 'fila', rotulo: 'Fila' },
    { id: 'todos', rotulo: 'Todos' },
  ];

  readonly contagem = computed<Record<Aba, number>>(() => ({
    meus: this.store.meus().length,
    fila: this.store.fila().length,
    todos: this.store.todos().length,
  }));

  sla(c: Chamado) {
    return calcularSla(c, this.store.agora());
  }

  duracao(min: number): string {
    return duracaoMin(min);
  }

  cor(c: Chamado): string {
    return COR_FASE[this.sla(c).fase];
  }

  previa(c: Chamado): string {
    if (c.status === 'aguardando_cliente') return 'Aguardando retorno do cliente';
    const ultima = c.mensagens[c.mensagens.length - 1];
    if (!ultima) return c.assunto;
    return ultima.audio ? `Áudio ${ultima.audio} · ${ultima.texto}` : ultima.texto;
  }

  quem(c: Chamado): string {
    const nome = c.atendenteId === this.store.eu.id ? 'Você' : c.atendenteNome;
    switch (c.status) {
      case 'fila':
        return 'Na fila · sem atendente';
      case 'aguardando_cliente':
        return `${nome} · aguardando cliente`;
      case 'resolvido':
        return `${nome} · resolvido`;
      default:
        return `${nome} · em atendimento`;
    }
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}