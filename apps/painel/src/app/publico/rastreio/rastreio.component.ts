import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ConfigStore } from '../../compartilhado/config.store';
import { TemaService } from '../../compartilhado/tema.service';

interface Etapa {
  titulo: string;
  texto: string;
  estado: 'feita' | 'atual' | 'futura';
}

/**
 * Página pública que o cliente abre pelo link: /r/MD4821
 * Mostra só o andamento, sem conversa nem dados internos.
 */
@Component({
  selector: 'md-rastreio',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rastreio.component.html',
})
export class RastreioComponent {
  private readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);
  readonly tema = inject(TemaService); // aplica o tema salvo

  /** Código que vem na rota /r/:codigo (acompanha a troca de código na mesma aba). */
  private readonly rota = inject(ActivatedRoute);
  private readonly codigo = toSignal(this.rota.paramMap.pipe(map((p) => p.get('codigo') ?? '')), {
    initialValue: this.rota.snapshot.paramMap.get('codigo') ?? '',
  });

  readonly chamado = computed(() => this.store.buscarPorCodigo(this.codigo()));

  readonly etapas = computed<Etapa[]>(() => {
    const c = this.chamado();
    if (!c) return [];
    const ordem = c.status === 'fila' ? 0 : c.status === 'resolvido' ? 3 : c.status === 'aguardando_cliente' ? 2 : 1;
    const estado = (i: number): Etapa['estado'] => (i < ordem ? 'feita' : i === ordem ? 'atual' : 'futura');
    const primeiroNome = c.atendenteNome?.split(' ')[0];
    const etapas: Etapa[] = [
      { titulo: 'Recebido', texto: 'Seu chamado entrou na nossa fila.', estado: estado(0) },
      {
        titulo: 'Em atendimento',
        texto: primeiroNome ? `${primeiroNome} está cuidando do seu chamado.` : 'Um atendente vai cuidar do seu chamado.',
        estado: estado(1),
      },
      {
        titulo: 'Aguardando você',
        texto: 'Respondemos no WhatsApp e estamos esperando seu retorno.',
        estado: c.status === 'aguardando_cliente' ? 'atual' : ordem > 2 ? 'feita' : 'futura',
      },
      { titulo: 'Resolvido', texto: 'Tudo certo! Se precisar, é só chamar de novo.', estado: estado(3) },
    ];
    return etapas.filter((e) => e.titulo !== 'Aguardando você' || c.status === 'aguardando_cliente');
  });

  atualizado(): string {
    const c = this.chamado();
    const d = c?.atualizadoEm ?? c?.mensagens[c.mensagens.length - 1]?.criadaEm ?? c?.slaInicio;
    return d ? d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  }
}
