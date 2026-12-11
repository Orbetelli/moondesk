import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../compartilhado/auth.service';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ConfigStore } from '../../compartilhado/config.store';
import { SomService } from '../../compartilhado/som.service';
import { TemaService } from '../../compartilhado/tema.service';
import { ChatComponent } from './chat.component';
import { ClienteComponent } from './cliente.component';
import { ListaChamadosComponent } from './lista-chamados.component';
import { NovoContatoComponent } from './novo-contato.component';
import { BotaoFlutuanteComponent } from '../estrutura/botao-flutuante.component';

const CHAVE_LARGURA = 'moondesk:largura-lista';

function lerLargura(padrao: number): number {
  try {
    const salvo = Number(localStorage.getItem(CHAVE_LARGURA));
    return salvo > 0 ? salvo : padrao;
  } catch {
    return padrao;
  }
}

@Component({
  selector: 'md-painel',
  standalone: true,
  imports: [ListaChamadosComponent, ChatComponent, ClienteComponent, NovoContatoComponent, BotaoFlutuanteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  templateUrl: './painel.component.html',
})
export class PainelComponent {
  readonly store = inject(ChamadosStore);
  readonly som = inject(SomService);
  readonly tema = inject(TemaService);
  readonly auth = inject(AuthService);

  private readonly config = inject(ConfigStore);

  readonly contatoAberto = signal(false);
  readonly aberto = computed(() => this.config.estaAberto(new Date(this.store.agora())));

  // Largura da lista de chamados (arrastando o divisor entre lista e chat)
  readonly padrao = 280;
  readonly minimo = 220;
  readonly maximo = 520;
  readonly larguraLista = signal(lerLargura(this.padrao));

  constructor() {
    // Abre direto na Fila quando não há nada em "Meus" e tem gente esperando
    if (this.store.aba() === 'meus' && this.store.meus().length === 0 && this.store.fila().length > 0) {
      this.store.aba.set('fila');
    }
  }

  definirLargura(px: number): void {
    const largura = Math.round(Math.min(this.maximo, Math.max(this.minimo, px)));
    this.larguraLista.set(largura);
    try {
      localStorage.setItem(CHAVE_LARGURA, String(largura));
    } catch {
      /* sem localStorage */
    }
  }

  arrastar(e: PointerEvent): void {
    e.preventDefault();
    const inicioX = e.clientX;
    const inicio = this.larguraLista();
    const mover = (ev: PointerEvent) => this.definirLargura(inicio + ev.clientX - inicioX);
    const soltar = () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      document.body.classList.remove('md-arrastando');
    };
    document.body.classList.add('md-arrastando');
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
  }

  teclado(e: KeyboardEvent): void {
    if (e.key === 'ArrowLeft') this.definirLargura(this.larguraLista() - 20);
    else if (e.key === 'ArrowRight') this.definirLargura(this.larguraLista() + 20);
    else return;
    e.preventDefault();
  }
}
