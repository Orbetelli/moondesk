import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { dataHoraBr } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

/** /admin/registro — tudo o que a equipe MoonDesk fez, mais recente primeiro. */
@Component({
  selector: 'md-admin-registro',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Registro de ações <span>· {{ lista().length }}</span></h1>
      </header>

      <div class="ad-filtros">
        <label class="sr-only" for="ad-busca-registro">Buscar no registro</label>
        <input
          id="ad-busca-registro"
          type="search"
          placeholder="Buscar por empresa, ação ou pessoa"
          [value]="busca()"
          (input)="busca.set(valor($event))"
        />
      </div>

      <div class="ad-tabela-caixa">
        <table class="ad-tabela">
          <thead>
            <tr>
              <th>Quando</th>
              <th>Quem</th>
              <th>Empresa</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            @for (r of lista(); track r.id) {
              <tr style="cursor: default">
                <td class="ad-num">{{ dataHora(r.em) }}</td>
                <td>{{ r.por }}</td>
                <td>
                  @if (r.empresaId) {
                    <a class="ad-nome" [routerLink]="['/admin/empresas', r.empresaId]">{{ r.empresaNome }}</a>
                  } @else {
                    —
                  }
                </td>
                <td>{{ r.acao }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="4" class="md-suave">Nada encontrado.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </main>
  `,
})
export class RegistroComponent {
  private readonly store = inject(AdminStore);
  readonly busca = signal('');

  readonly lista = computed(() => {
    const t = this.busca().trim().toLowerCase();
    const todos = this.store.registro();
    if (!t) return todos;
    return todos.filter((r) => [r.por, r.empresaNome ?? '', r.acao].join(' ').toLowerCase().includes(t));
  });

  dataHora(iso: string): string {
    return dataHoraBr(iso);
  }

  valor(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }
}
