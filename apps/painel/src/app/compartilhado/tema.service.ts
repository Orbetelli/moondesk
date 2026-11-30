import { Injectable, effect, signal } from '@angular/core';

export type Tema = 'escuro' | 'claro';

@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly chave = 'moondesk:tema';
  readonly tema = signal<Tema>(this.ler());

  constructor() {
    effect(() => {
      const t = this.tema();
      const html = document.documentElement;
      html.classList.toggle('tema-escuro', t === 'escuro');
      html.classList.toggle('tema-claro', t === 'claro');
      try {
        localStorage.setItem(this.chave, t);
      } catch {
        /* navegador sem localStorage */
      }
    });
  }

  alternar(): void {
    this.tema.update((t) => (t === 'escuro' ? 'claro' : 'escuro'));
  }

  private ler(): Tema {
    try {
      return localStorage.getItem(this.chave) === 'claro' ? 'claro' : 'escuro';
    } catch {
      return 'escuro';
    }
  }
}