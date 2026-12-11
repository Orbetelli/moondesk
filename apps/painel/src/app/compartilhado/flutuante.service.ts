import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ChamadosStore } from './chamados.store';
import { TemaService } from './tema.service';

/** API do Chrome/Edge (Document Picture-in-Picture). Ainda não está nos tipos do TypeScript. */
interface DocumentPictureInPicture {
  requestWindow(opcoes?: { width?: number; height?: number }): Promise<Window>;
}
declare global {
  interface Window {
    documentPictureInPicture?: DocumentPictureInPicture;
  }
}

/**
 * Modo flutuante: uma janelinha que fica por cima de qualquer programa
 * (Picture-in-Picture de documento). Funciona no Chrome e no Edge do computador.
 * Onde não existe, oferece as notificações do sistema.
 */
@Injectable({ providedIn: 'root' })
export class FlutuanteService {
  private readonly store = inject(ChamadosStore);
  private readonly tema = inject(TemaService);

  /** O navegador tem Picture-in-Picture de documento? */
  readonly suportado = typeof window !== 'undefined' && 'documentPictureInPicture' in window;

  /** Janela flutuante aberta (ou null). */
  readonly janela = signal<Window | null>(null);
  readonly aberta = computed(() => !!this.janela());

  /** Notificações do sistema (alternativa para Firefox/Safari, ou com a aba escondida). */
  readonly permissaoNotificacao = signal<NotificationPermission | 'indisponivel'>(
    typeof Notification === 'undefined' ? 'indisponivel' : Notification.permission,
  );

  constructor() {
    // A janelinha acompanha o tema claro/escuro do painel
    effect(() => {
      void this.tema.tema();
      const j = this.janela();
      if (j) untracked(() => this.copiarClasses(j));
    });

    // Avisa (notificação do sistema) quando chega chamado na fila ou mensagem nova,
    // se a aba do MoonDesk não está visível e a janelinha não está aberta.
    let filaAntes = 0;
    let naoLidasAntes = 0;
    effect(() => {
      const fila = this.store.indicadores().naFila;
      const naoLidas = this.store.meus().reduce((t, c) => t + (c.naoLidas ?? 0), 0);
      untracked(() => {
        if (fila > filaAntes) this.notificar('Novo chamado na fila', `${fila} esperando atendimento.`);
        else if (naoLidas > naoLidasAntes) this.notificar('Mensagem nova', 'Um cliente respondeu um dos seus chamados.');
        filaAntes = fila;
        naoLidasAntes = naoLidas;
      });
    });
  }

  async abrir(): Promise<void> {
    const api = window.documentPictureInPicture;
    if (!api || this.janela()) return;

    const j = await api.requestWindow({ width: 360, height: 560 });
    j.document.title = 'MoonDesk · flutuante';

    // Leva os estilos do painel para a janelinha
    for (const el of Array.from(document.head.querySelectorAll('style, link[rel="stylesheet"]'))) {
      j.document.head.appendChild(el.cloneNode(true));
    }
    this.copiarClasses(j);
    j.document.body.classList.add('md-flut-corpo');

    j.addEventListener('pagehide', () => this.janela.set(null));
    this.janela.set(j);
  }

  fechar(): void {
    this.janela()?.close();
    this.janela.set(null);
  }

  alternar(): void {
    if (this.aberta()) this.fechar();
    else void this.abrir();
  }

  /** Traz a aba do MoonDesk para frente (usado ao clicar "Abrir no MoonDesk"). */
  focarPainel(): void {
    window.focus();
  }

  async pedirNotificacoes(): Promise<void> {
    if (typeof Notification === 'undefined') return;
    this.permissaoNotificacao.set(await Notification.requestPermission());
  }

  private notificar(titulo: string, corpo: string): void {
    if (this.aberta() || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if (document.visibilityState === 'visible' && document.hasFocus()) return;
    const n = new Notification(titulo, { body: corpo, tag: 'moondesk' });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  }

  private copiarClasses(j: Window): void {
    j.document.documentElement.className = document.documentElement.className;
  }
}
