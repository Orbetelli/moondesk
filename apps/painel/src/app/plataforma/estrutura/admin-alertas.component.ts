import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Alerta } from './admin.dados';
import { AdminStore } from './admin.store';

/**
 * Sino de alertas do ADM.
 * - Ao abrir o /admin, se houver alertas novos, sobe um pop-up.
 * - O sino mostra quantos alertas existem e abre a lista completa.
 */
@Component({
  selector: 'md-admin-sino',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="md-nav-btn ad-sino"
      [class.ativo]="listaAberta()"
      [attr.aria-label]="'Alertas: ' + store.alertas().length"
      title="Alertas"
      (click)="listaAberta.set(!listaAberta())"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"></path>
      </svg>
      @if (store.alertas().length) {
        <span class="ad-sino-qtd" [class.urgente]="temUrgente()">{{ store.alertas().length }}</span>
      }
    </button>

    @if (popupAberto() && store.alertasNovos().length) {
      <div class="ad-fundo" (click)="fecharPopup()"></div>
      <section class="ad-popup" role="alertdialog" aria-modal="true" aria-labelledby="ad-popup-titulo">
        <h2 id="ad-popup-titulo">
          <span class="ad-popup-icone" aria-hidden="true">!</span>
          {{ store.alertasNovos().length === 1 ? 'Um alerta precisa da sua atenção' : store.alertasNovos().length + ' alertas precisam da sua atenção' }}
        </h2>
        <ul class="ad-alertas">
          @for (a of store.alertasNovos(); track a.chave) {
            <li [class]="'ad-alerta-item ' + a.nivel">
              <div>
                <strong>{{ a.empresaNome }}</strong>
                <span>{{ a.texto }}</span>
              </div>
              <a class="md-btn pequeno" [routerLink]="['/admin/empresas', a.empresaId]" (click)="fecharPopup()">Abrir</a>
            </li>
          }
        </ul>
        <div class="ad-acoes" style="justify-content: flex-end">
          <button type="button" class="md-btn primario" (click)="fecharPopup()">Entendi</button>
        </div>
      </section>
    }

    @if (listaAberta()) {
      <div class="ad-fundo transparente" (click)="listaAberta.set(false)"></div>
      <section class="ad-gaveta" aria-label="Todos os alertas">
        <h2>Alertas <span class="md-suave">· {{ store.alertas().length }}</span></h2>
        @if (store.alertas().length === 0) {
          <p class="ad-vazio">Tudo em dia. Nenhum alerta agora.</p>
        } @else {
          <ul class="ad-alertas">
            @for (a of store.alertas(); track a.chave) {
              <li [class]="'ad-alerta-item ' + a.nivel">
                <div>
                  <strong>{{ a.empresaNome }}</strong>
                  <span>{{ a.texto }}</span>
                </div>
                <a class="md-btn pequeno" [routerLink]="['/admin/empresas', a.empresaId]" (click)="listaAberta.set(false)">Abrir</a>
              </li>
            }
          </ul>
        }
      </section>
    }
  `,
})
export class AdminSinoComponent {
  readonly store = inject(AdminStore);
  readonly popupAberto = signal(true);
  readonly listaAberta = signal(false);

  temUrgente(): boolean {
    return this.store.alertas().some((a: Alerta) => a.nivel === 'urgente');
  }

  /** Fecha o pop-up e marca os alertas como vistos (eles continuam no sino). */
  fecharPopup(): void {
    this.store.marcarVistos(this.store.alertasNovos().map((a) => a.chave));
    this.popupAberto.set(false);
  }
}