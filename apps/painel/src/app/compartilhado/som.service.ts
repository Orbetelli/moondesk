import { Injectable, signal } from '@angular/core';

type TipoSom = 'mensagem' | 'alerta';

/**
 * Som de notificação gerado no navegador (sem arquivo de áudio).
 * Obs.: o navegador só libera som depois que o usuário interagiu com a página.
 */
@Injectable({ providedIn: 'root' })
export class SomService {
  private readonly chave = 'moondesk:som';
  private ctx: AudioContext | null = null;
  readonly ligado = signal<boolean>(this.ler());

  alternar(): void {
    const novo = !this.ligado();
    this.ligado.set(novo);
    try {
      localStorage.setItem(this.chave, novo ? '1' : '0');
    } catch {
      /* sem localStorage */
    }
    if (novo) this.tocar('mensagem');
  }

  tocar(tipo: TipoSom = 'mensagem'): void {
    if (!this.ligado()) return;
    try {
      this.ctx ??= new AudioContext();
      const ctx = this.ctx;
      if (ctx.state === 'suspended') void ctx.resume();

      // "plim" suave para mensagem; três notas mais firmes para alerta de SLA
      const notas: [number, number][] =
        tipo === 'mensagem'
          ? [[880, 0], [1318.5, 0.14]]
          : [[988, 0], [740, 0.16], [988, 0.32]];

      for (const [freq, atraso] of notas) {
        const osc = ctx.createOscillator();
        const ganho = ctx.createGain();
        const t = ctx.currentTime + atraso;
        osc.type = 'sine';
        osc.frequency.value = freq;
        ganho.gain.setValueAtTime(0.0001, t);
        ganho.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
        ganho.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        osc.connect(ganho);
        ganho.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.75);
      }
    } catch {
      /* navegador sem Web Audio */
    }
  }

  private ler(): boolean {
    try {
      return localStorage.getItem(this.chave) !== '0';
    } catch {
      return true;
    }
  }
}