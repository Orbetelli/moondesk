import { ChangeDetectionStrategy, Component, ElementRef, HostListener, ViewChild, computed, effect, inject, signal, untracked } from '@angular/core';
import { ChamadosStore, dataCurta } from '../../compartilhado/chamados.store';
import { ConfigStore } from '../../compartilhado/config.store';
import { Anexo, Atalho, Chamado, Etiqueta, Prioridade, ROTULO_PRIORIDADE } from '../../compartilhado/models';
import { COR_FASE, calcularSla, formatarHora, duracaoMin } from '../../compartilhado/sla';
import { LuaComponent } from '../../compartilhado/componentes/lua.component';
import { ResolverComponent } from './resolver.component';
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
const MIN = 60_000;

/** Date → valor de <input type="datetime-local"> no horário local. */
function paraInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function proximaHoraCheia(): Date {
  const d = new Date(Date.now() + 60 * MIN);
  d.setMinutes(0, 0, 0);
  return d;
}

function amanhaAs(hora: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hora, 0, 0, 0);
  return d;
}

@Component({
  selector: 'md-chat',
  standalone: true,
  imports: [LuaComponent, TransferirComponent, ResolverComponent],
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
  @ViewChild('ancoraEtiquetas') private ancoraEtiquetas?: ElementRef<HTMLElement>;

  /** Fecha o menu de etiquetas ao clicar fora dele ou apertar Esc. */
  @HostListener('document:click', ['$event'])
  aoClicarFora(e: MouseEvent): void {
    if (!this.etiquetasAbertas()) return;
    const ancora = this.ancoraEtiquetas?.nativeElement;
    if (ancora && !e.composedPath().includes(ancora)) this.etiquetasAbertas.set(false);
  }

  @HostListener('document:keydown.escape')
  aoEsc(): void {
    this.etiquetasAbertas.set(false);
  }
  readonly transferirAberto = signal(false);
  readonly anexo = signal<Anexo | null>(null);
  readonly resolverAberto = signal(false);
  readonly lembreteAberto = signal(false);
  readonly lembreteNota = signal('');
  readonly lembretePara = signal('');
  readonly agendarAberto = signal(false);
  readonly agendarPara = signal('');
  readonly erroAgendar = signal<string | null>(null);
  readonly dataCurta = dataCurta;
  readonly minimoInput = () => paraInput(new Date(Date.now() + MIN));

  readonly opcoesLembrete: { rotulo: string; quando: () => Date }[] = [
    { rotulo: 'Em 30 minutos', quando: () => new Date(Date.now() + 30 * MIN) },
    { rotulo: 'Em 1 hora', quando: () => new Date(Date.now() + 60 * MIN) },
    { rotulo: 'Em 3 horas', quando: () => new Date(Date.now() + 180 * MIN) },
    { rotulo: 'Amanhã às 9h', quando: () => amanhaAs(9) },
  ];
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

    // Fecha os menus ao trocar de chamado. Só começa em nota interna quando
    // o supervisor está acompanhando o chamado de outra pessoa. Chamado da
    // fila (ainda sem dono) começa em mensagem, para a 1ª resposta ir ao cliente.
    effect(() => {
      void this.store.selecionadoId(); // só reage à troca de chamado
      const c = untracked(() => this.store.selecionado());
      this.modo.set(c && untracked(() => this.supervisionando(c)) ? 'nota' : 'mensagem');
      this.etiquetasAbertas.set(false);
      this.transferirAberto.set(false);
      this.resolverAberto.set(false);
      this.lembreteAberto.set(false);
      this.agendarAberto.set(false);
    });

    // Quando o chamado aberto passa a ser meu (assumi da fila, ou o
    // supervisor assumiu), a caixa volta para mensagem ao cliente.
    let anterior: { id: string | null; meu: boolean } = { id: null, meu: false };
    effect(() => {
      const c = this.store.selecionado();
      const agora = { id: c?.id ?? null, meu: !!c && this.meu(c) };
      if (agora.id === anterior.id && agora.meu && !anterior.meu) this.modo.set('mensagem');
      anterior = agora;
    });
  }

  sla(c: Chamado) {
    return calcularSla(c, this.store.agora());
  }

  duracao(min: number): string {
    return duracaoMin(min);
  }

  cor(c: Chamado): string {
    return COR_FASE[this.sla(c).fase];
  }

  meu(c: Chamado): boolean {
    return c.atendenteId === this.store.eu.id && (c.status === 'em_atendimento' || c.status === 'aguardando_cliente');
  }

  /** Supervisor/gestor olhando um chamado em andamento que está com outra pessoa. */
  supervisionando(c: Chamado): boolean {
    return this.store.souSupervisor() && !this.meu(c) && (c.status === 'em_atendimento' || c.status === 'aguardando_cliente');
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

  // ---------------------------------------------------------- lembretes

  abrirLembrete(): void {
    this.lembreteNota.set('');
    this.lembretePara.set(paraInput(proximaHoraCheia()));
    this.lembreteAberto.set(!this.lembreteAberto());
  }

  marcarLembrete(c: Chamado, quando: Date): void {
    if (quando.getTime() <= Date.now()) return;
    this.store.definirLembrete(c.id, quando, this.lembreteNota());
    this.lembreteAberto.set(false);
  }

  marcarLembretePersonalizado(c: Chamado): void {
    const quando = new Date(this.lembretePara());
    if (Number.isNaN(quando.getTime())) return;
    this.marcarLembrete(c, quando);
  }

  adiarLembrete(c: Chamado, minutos: number): void {
    this.store.definirLembrete(c.id, new Date(Date.now() + minutos * MIN), c.lembrete?.nota ?? '');
  }

  // ---------------------------------------------------------- agendadas

  abrirAgendar(): void {
    this.erroAgendar.set(null);
    this.agendarPara.set(paraInput(proximaHoraCheia()));
    this.agendarAberto.set(!this.agendarAberto());
  }

  confirmarAgendar(c: Chamado): void {
    const texto = this.texto().trim();
    const quando = new Date(this.agendarPara());
    if (!texto) return this.erroAgendar.set('Escreva a mensagem antes de agendar.');
    if (Number.isNaN(quando.getTime()) || quando.getTime() < Date.now() + MIN) {
      return this.erroAgendar.set('Escolha um horário no futuro.');
    }
    this.store.agendar(c.id, texto, quando);
    this.texto.set('');
    this.agendarAberto.set(false);
    this.erroAgendar.set(null);
  }

  valorInput(e: Event): string {
    return (e.target as HTMLInputElement).value;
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
