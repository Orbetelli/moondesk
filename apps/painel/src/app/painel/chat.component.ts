import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ChamadosStore } from '../core/chamados.store';
import { ConfigStore } from '../core/config.store';
import { Anexo, Atalho, Chamado, Etiqueta, Prioridade, ROTULO_PRIORIDADE } from '../core/models';
import { COR_FASE, calcularSla, formatarHora } from '../core/sla';
import { LuaComponent } from './lua.component';
import { TransferirComponent } from './transferir.component';

interface ItemLinha {
  id: string;
  tipo: 'contato' | 'atendente' | 'sistema' | 'nota';
  texto: string;
  autor?: string;
  audio?: string;
  anexo?: Anexo;
  hora: string;
  quando: number;
}

const LIMITE_ANEXO = 16 * 1024 * 1024; // 16 MB, limite de mídia do WhatsApp

@Component({
  selector: 'md-chat',
  standalone: true,
  imports: [LuaComponent, TransferirComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chat.component.html',
})
export class ChatComponent {
  readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);

  @ViewChild('rolagem') rolagem?: ElementRef<HTMLDivElement>;
  @ViewChild('campo') campo?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('arquivo') arquivo?: ElementRef<HTMLInputElement>;

  readonly texto = signal('');
  readonly modo = signal<'mensagem' | 'nota'>('mensagem');
  readonly etiquetasAbertas = signal(false);
  readonly transferirAberto = signal(false);
  readonly anexo = signal<Anexo | null>(null);
  readonly erroAnexo = signal<string | null>(null);

  readonly prioridades: { valor: Prioridade; rotulo: string }[] = (
    ['baixa', 'media', 'alta', 'urgente'] as Prioridade[]
  ).map((valor) => ({ valor, rotulo: ROTULO_PRIORIDADE[valor] }));

  /** Lista de atalhos ao digitar "/" no começo da mensagem. */
  readonly sugestoes = computed<Atalho[]>(() => {
    const t = this.texto();
    if (this.modo() !== 'mensagem' || !t.startsWith('/') || t.includes(' ')) return [];
    const q = t.slice(1).toLowerCase();
    return this.store.atalhos().filter((a) => a.comando.startsWith(q)).slice(0, 6);
  });

  constructor() {
    // Rola para o fim quando troca de chamado ou chega mensagem/nota
    effect(() => {
      const c = this.store.selecionado();
      void c?.mensagens.length;
      void c?.notas.length;
      setTimeout(() => {
        const el = this.rolagem?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
      });
    });

    // Fecha os menus ao trocar de chamado
    effect(() => {
      void this.store.selecionadoId();
      this.etiquetasAbertas.set(false);
      this.transferirAberto.set(false);
    });
  }

  sla(c: Chamado) {
    return calcularSla(c, this.store.agora());
  }

  cor(c: Chamado): string {
    return COR_FASE[this.sla(c).fase];
  }

  meu(c: Chamado): boolean {
    return c.atendenteId === this.store.eu.id && (c.status === 'em_atendimento' || c.status === 'aguardando_cliente');
  }

  etiquetasDo(c: Chamado): Etiqueta[] {
    return c.etiquetas.map((id) => this.config.etiqueta(id)).filter((e): e is Etiqueta => !!e);
  }

  linhaDoTempo(c: Chamado): ItemLinha[] {
    const msgs: ItemLinha[] = c.mensagens.map((m) => ({
      id: m.id,
      tipo: m.autor,
      texto: m.texto,
      audio: m.audio,
      anexo: m.anexo,
      hora: formatarHora(m.criadaEm),
      quando: m.criadaEm.getTime(),
    }));
    const notas: ItemLinha[] = c.notas.map((n) => ({
      id: n.id,
      tipo: 'nota',
      texto: n.texto,
      autor: n.autorNome,
      hora: formatarHora(n.criadaEm),
      quando: n.criadaEm.getTime(),
    }));
    return [...msgs, ...notas].sort((a, b) => a.quando - b.quando);
  }

  mudarPrioridade(c: Chamado, e: Event): void {
    this.store.definirPrioridade(c.id, (e.target as HTMLSelectElement).value as Prioridade);
  }

  async copiarRastreio(c: Chamado): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.store.linkRastreio(c));
      this.store.avisar('Link de rastreio copiado. Cole na conversa ou use o atalho /rastreio.');
    } catch {
      this.store.avisar(this.store.linkRastreio(c));
    }
  }

  // --------------------------------------------------------- compositor

  digitar(e: Event): void {
    this.texto.set((e.target as HTMLTextAreaElement).value);
  }

  teclado(e: KeyboardEvent, c: Chamado): void {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const primeira = this.sugestoes()[0];
      if (primeira) this.usarAtalho(primeira, c);
      else this.enviar(c);
    } else if (e.key === 'Escape' && this.texto().startsWith('/')) {
      this.texto.set('');
    }
  }

  usarAtalho(a: Atalho, c: Chamado): void {
    this.texto.set(this.store.renderizarAtalho(a, c));
    setTimeout(() => this.campo?.nativeElement.focus());
  }

  escolherArquivo(): void {
    this.arquivo?.nativeElement.click();
  }

  arquivoEscolhido(e: Event): void {
    const input = e.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;

    if (arquivo.size > LIMITE_ANEXO) {
      this.erroAnexo.set('O arquivo passa de 16 MB, o limite do WhatsApp.');
      return;
    }
    this.removerAnexo();
    this.erroAnexo.set(null);
    this.anexo.set({
      nome: arquivo.name,
      tipo: arquivo.type.startsWith('image/') ? 'imagem' : 'documento',
      url: URL.createObjectURL(arquivo),
      tamanho: arquivo.size,
    });
  }

  removerAnexo(): void {
    const a = this.anexo();
    if (a) URL.revokeObjectURL(a.url);
    this.anexo.set(null);
  }

  podeEnviar(): boolean {
    return !!this.texto().trim() || (this.modo() === 'mensagem' && !!this.anexo());
  }

  enviar(c: Chamado): void {
    if (!this.podeEnviar()) return;
    const t = this.texto().trim();
    if (this.modo() === 'nota') {
      this.store.adicionarNota(c.id, t);
    } else {
      this.store.enviar(c.id, t, this.anexo() ?? undefined);
      this.anexo.set(null); // a URL continua viva para a mensagem enviada
    }
    this.texto.set('');
    this.erroAnexo.set(null);
  }

  tamanho(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
  }
}