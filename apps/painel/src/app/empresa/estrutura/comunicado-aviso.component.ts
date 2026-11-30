import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ROTULO_COMUNICADO, comunicadoNoAr } from '../../plataforma/estrutura/admin.dados';
import { AdminStore } from '../../plataforma/estrutura/admin.store';
import { AuthService } from '../../compartilhado/auth.service';

const CHAVE = 'moondesk:comunicados-fechados';

function lerFechados(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Comunicados da MoonDesk no painel da empresa (canto da tela).
 * Por enquanto lê os comunicados do navegador; depois virão da API.
 */
@Component({
  selector: 'md-comunicado-aviso',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (atual(); as c) {
      <aside [class]="'md-comunicado ' + c.tipo" role="status" aria-live="polite">
        <div class="md-comunicado-topo">
          <span class="md-comunicado-tipo">{{ rotulo[c.tipo] }} · MoonDesk</span>
          @if (pendentes().length > 1) {
            <span class="md-comunicado-qtd">+{{ pendentes().length - 1 }}</span>
          }
          <button type="button" class="md-comunicado-fechar" aria-label="Fechar comunicado" (click)="fechar(c.id)">×</button>
        </div>
        <strong>{{ c.titulo }}</strong>
        <p>{{ c.texto }}</p>
      </aside>
    }
  `,
  styles: [
    `
      .md-comunicado {
        position: fixed;
        right: 16px;
        bottom: 16px;
        z-index: 35;
        width: min(360px, calc(100vw - 32px));
        background: var(--md-superficie);
        border: 1px solid var(--md-linha);
        border-left: 3px solid var(--md-destaque);
        border-radius: 12px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
        font-size: 13px;
      }
      .md-comunicado.manutencao {
        border-left-color: var(--md-minguante);
      }
      .md-comunicado.importante {
        border-left-color: var(--md-alarme);
      }
      .md-comunicado p {
        margin: 0;
        color: var(--md-texto-medio);
        white-space: pre-wrap;
        line-height: 1.45;
      }
      .md-comunicado-topo {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .md-comunicado-tipo {
        flex: 1;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--md-texto-suave);
      }
      .md-comunicado-qtd {
        font-size: 11px;
        color: var(--md-texto-suave);
      }
      .md-comunicado-fechar {
        border: 0;
        background: none;
        color: var(--md-texto-suave);
        font-size: 20px;
        line-height: 1;
        cursor: pointer;
        padding: 0 2px;
      }
      .md-comunicado-fechar:hover {
        color: var(--md-texto);
      }
    `,
  ],
})
export class ComunicadoAvisoComponent {
  private readonly admin = inject(AdminStore);
  private readonly auth = inject(AuthService);
  readonly rotulo = ROTULO_COMUNICADO;
  private readonly fechados = signal<string[]>(lerFechados());

  readonly pendentes = computed(() => {
    const fechados = new Set(this.fechados());
    const gestor = this.auth.papel() === 'admin';
    const empresaId = this.auth.perfil()?.empresa_id ?? '';
    return this.admin
      .comunicados()
      .filter(comunicadoNoAr)
      .filter((c) => !fechados.has(c.id))
      .filter((c) => c.publico === 'todos' || gestor)
      .filter((c) => c.empresas === 'todas' || c.empresas.includes(empresaId));
  });
  readonly atual = computed(() => this.pendentes()[0] ?? null);

  fechar(id: string): void {
    const lista = [...this.fechados(), id].slice(-200);
    this.fechados.set(lista);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(lista));
    } catch {
      /* navegador sem localStorage */
    }
  }
}