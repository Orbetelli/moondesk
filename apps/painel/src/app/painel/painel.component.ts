import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AuthService } from '../core/auth.service';
import { ChamadosStore } from '../core/chamados.store';
import { SomService } from '../core/som.service';
import { TemaService } from '../core/tema.service';
import { ChatComponent } from './chat.component';
import { ListaChamadosComponent } from './lista-chamados.component';
import { NovoContatoComponent } from './novo-contato.component';

@Component({
  selector: 'md-painel',
  standalone: true,
  imports: [ListaChamadosComponent, ChatComponent, NovoContatoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  templateUrl: './painel.component.html',
})
export class PainelComponent {
  readonly store = inject(ChamadosStore);
  readonly som = inject(SomService);
  readonly tema = inject(TemaService);
  readonly auth = inject(AuthService);

  readonly contatoAberto = signal(false);
}