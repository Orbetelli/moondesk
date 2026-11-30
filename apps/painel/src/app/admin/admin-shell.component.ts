import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AdminStore } from './admin.store';

/**
 * Estrutura do painel da plataforma (/admin): menu próprio + página atual.
 * Os estilos de todo o /admin ficam aqui (ViewEncapsulation.None), para não
 * depender de mais um arquivo no styles.scss.
 */
@Component({
  selector: 'md-admin-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="md-app">
      <nav class="md-nav" aria-label="Menu da plataforma">
        <svg class="md-logo" width="40" height="40" viewBox="0 0 72 72" role="img" aria-label="MoonDesk">
          <defs>
            <mask id="md-logo-mascara-admin">
              <rect width="72" height="72" fill="#fff"></rect>
              <circle cx="47" cy="26" r="22" fill="#000"></circle>
            </mask>
          </defs>
          <circle cx="34" cy="36" r="24" mask="url(#md-logo-mascara-admin)" [style.fill]="'var(--md-destaque)'"></circle>
        </svg>
        <span class="ad-selo" title="Painel da plataforma">ADM</span>

        <a class="md-nav-btn" routerLink="/admin" routerLinkActive="ativo" [routerLinkActiveOptions]="{ exact: true }" aria-label="Visão geral" title="Visão geral">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <rect x="3" y="3" width="7" height="9" rx="1.5"></rect><rect x="14" y="3" width="7" height="5" rx="1.5"></rect>
            <rect x="14" y="12" width="7" height="9" rx="1.5"></rect><rect x="3" y="16" width="7" height="5" rx="1.5"></rect>
          </svg>
        </a>
        <a class="md-nav-btn" routerLink="/admin/empresas" routerLinkActive="ativo" aria-label="Empresas" title="Empresas">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M15 9h4a2 2 0 0 1 2 2v10M9 7h2M9 11h2M9 15h2"></path>
          </svg>
        </a>
        <a class="md-nav-btn" routerLink="/admin/nova-empresa" routerLinkActive="ativo" aria-label="Nova empresa" title="Nova empresa">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="9"></circle><path d="M12 8v8M8 12h8"></path>
          </svg>
        </a>
        <a class="md-nav-btn" routerLink="/admin/registro" routerLinkActive="ativo" aria-label="Registro de ações" title="Registro de ações">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path>
          </svg>
        </a>

        <div class="md-nav-rodape">
          @if (temEmpresa()) {
            <a class="md-nav-btn" routerLink="/" aria-label="Ir para o atendimento" title="Ir para o atendimento">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"></path>
              </svg>
            </a>
          }
          <span class="md-avatar" [title]="auth.perfil()?.nome ?? ''">{{ inicial() }}</span>
          <button type="button" class="md-nav-btn" aria-label="Sair" title="Sair" (click)="sair()">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"></path>
            </svg>
          </button>
        </div>
      </nav>

      <router-outlet />

      @if (store.aviso(); as aviso) {
        <div class="md-aviso" role="status"><span class="ponto"></span>{{ aviso }}</div>
      }
    </div>
  `,
  styles: [
    `
      .ad-selo {
        font: 700 9px/1 Sora, sans-serif;
        letter-spacing: 0.08em;
        color: var(--md-sobre-destaque);
        background: var(--md-destaque);
        border-radius: 4px;
        padding: 3px 5px;
        margin: -2px 0 8px;
      }

      .ad-main {
        flex: 1;
        min-width: 0;
        overflow-y: auto;
        padding: 20px 28px 40px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .ad-topo {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .ad-topo h1 {
        margin: 0;
        font: 600 20px Sora, sans-serif;
      }
      .ad-topo h1 span {
        color: var(--md-texto-suave);
        font-size: 15px;
        font-weight: 500;
      }
      .ad-topo .ad-voltar {
        color: var(--md-texto-suave);
        text-decoration: none;
        font-size: 13px;
      }
      .ad-topo .ad-voltar:hover {
        color: var(--md-texto);
      }

      /* números da visão geral */
      .ad-numeros {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 1px;
        background: var(--md-linha);
        border: 1px solid var(--md-linha);
        border-radius: 12px;
        overflow: hidden;
      }
      .ad-numero {
        background: var(--md-superficie);
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .ad-numero strong {
        font: 600 24px Sora, sans-serif;
        font-variant-numeric: tabular-nums;
      }
      .ad-numero span {
        color: var(--md-texto-suave);
        font-size: 12px;
      }

      .ad-grade {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
        gap: 16px;
        align-items: start;
      }
      .ad-cartao {
        background: var(--md-superficie);
        border: 1px solid var(--md-linha);
        border-radius: 12px;
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
      }
      .ad-cartao h2 {
        margin: 0;
        font: 600 14px Sora, sans-serif;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .ad-cartao h2 .md-suave {
        font-weight: 400;
      }
      .ad-vazio {
        color: var(--md-texto-suave);
        font-size: 13px;
        margin: 0;
      }

      .ad-lista {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
      }
      .ad-lista li {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 0;
        border-top: 1px solid var(--md-linha);
        font-size: 13px;
      }
      .ad-lista li:first-child {
        border-top: 0;
      }
      .ad-lista a {
        color: var(--md-texto);
        text-decoration: none;
        font-weight: 500;
      }
      .ad-lista a:hover {
        text-decoration: underline;
      }

      /* situação */
      .ad-situacao {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        white-space: nowrap;
      }
      .ad-situacao::before {
        content: '';
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: currentColor;
      }
      .ad-situacao.ativa {
        color: var(--md-lua-cheia);
      }
      .ad-situacao.teste {
        color: var(--md-luna-texto);
      }
      .ad-situacao.suspensa {
        color: var(--md-alarme);
      }
      .ad-situacao.cancelada {
        color: var(--md-texto-suave);
      }

      /* tabela de empresas */
      .ad-filtros {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        align-items: center;
      }
      .ad-filtros input,
      .ad-filtros select {
        min-height: 40px;
        background: var(--md-fundo);
        border: 1px solid var(--md-borda);
        border-radius: 10px;
        padding: 0 12px;
        font-size: 14px;
        color: var(--md-texto);
      }
      .ad-filtros input {
        flex: 1 1 260px;
      }
      .ad-tabela-caixa {
        background: var(--md-superficie);
        border: 1px solid var(--md-linha);
        border-radius: 12px;
        overflow-x: auto;
      }
      .ad-tabela {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .ad-tabela th {
        text-align: left;
        font-weight: 500;
        color: var(--md-texto-suave);
        font-size: 12px;
        padding: 10px 14px;
        border-bottom: 1px solid var(--md-linha);
        white-space: nowrap;
      }
      .ad-tabela td {
        padding: 11px 14px;
        border-top: 1px solid var(--md-linha);
        vertical-align: middle;
      }
      .ad-tabela tbody tr {
        cursor: pointer;
      }
      .ad-tabela tbody tr:hover td {
        background: var(--md-elevado);
      }
      .ad-tabela .ad-nome {
        font-weight: 500;
      }
      .ad-tabela .ad-sub {
        display: block;
        color: var(--md-texto-suave);
        font-size: 12px;
        margin-top: 2px;
      }
      .ad-num {
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      /* barra de uso de atendentes */
      .ad-uso {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 110px;
      }
      .ad-uso-barra {
        flex: 1;
        height: 4px;
        border-radius: 2px;
        background: var(--md-linha);
        overflow: hidden;
      }
      .ad-uso-barra i {
        display: block;
        height: 100%;
        border-radius: 2px;
        background: var(--md-texto-medio);
      }
      .ad-uso.cheio .ad-uso-barra i {
        background: var(--md-minguante);
      }

      /* formulário */
      .ad-passos {
        display: flex;
        gap: 6px;
        list-style: none;
        margin: 0;
        padding: 0;
        flex-wrap: wrap;
      }
      .ad-passos li {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        color: var(--md-texto-suave);
        padding: 6px 12px 6px 6px;
        border-radius: 999px;
      }
      .ad-passos li b {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        font-size: 11px;
        border: 1px solid var(--md-borda);
      }
      .ad-passos li.atual {
        color: var(--md-texto);
        background: var(--md-elevado);
      }
      .ad-passos li.atual b {
        background: var(--md-destaque);
        color: var(--md-sobre-destaque);
        border-color: transparent;
      }
      .ad-passos li.feito b {
        border-color: var(--md-lua-cheia);
        color: var(--md-lua-cheia);
      }

      .ad-form {
        max-width: 760px;
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        gap: 14px 16px;
      }
      .ad-form .ad-c2 {
        grid-column: span 2;
      }
      .ad-form .ad-c3 {
        grid-column: span 3;
      }
      .ad-form .ad-c4 {
        grid-column: span 4;
      }
      .ad-form .ad-c6 {
        grid-column: span 6;
      }
      @media (max-width: 720px) {
        .ad-form .ad-c2,
        .ad-form .ad-c3,
        .ad-form .ad-c4 {
          grid-column: span 6;
        }
      }
      .ad-campo {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 13px;
        min-width: 0;
      }
      .ad-campo > span {
        color: var(--md-texto-medio);
        font-weight: 500;
      }
      .ad-campo input,
      .ad-campo select,
      .ad-campo textarea {
        min-height: 42px;
        background: var(--md-fundo);
        border: 1px solid var(--md-borda);
        border-radius: 10px;
        padding: 0 12px;
        font-size: 14px;
        color: var(--md-texto);
        width: 100%;
        box-sizing: border-box;
      }
      .ad-campo textarea {
        padding: 10px 12px;
        resize: vertical;
        line-height: 1.5;
      }
      .ad-campo.erro input {
        border-color: var(--md-alarme);
      }
      .ad-campo small {
        color: var(--md-texto-suave);
        font-size: 12px;
      }
      .ad-campo.erro small {
        color: var(--md-alarme);
      }
      .ad-com-botao {
        display: flex;
        gap: 8px;
      }
      .ad-com-botao input {
        flex: 1;
      }
      .ad-secao {
        grid-column: span 6;
        margin: 8px 0 -4px;
        font: 600 13px Sora, sans-serif;
        color: var(--md-texto-medio);
        padding-top: 12px;
        border-top: 1px solid var(--md-linha);
      }
      .ad-secao:first-child {
        border-top: 0;
        padding-top: 0;
        margin-top: 0;
      }

      .ad-segmentos {
        grid-column: span 6;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
        gap: 8px;
      }
      .ad-segmentos button {
        min-height: 44px;
        border: 1px solid var(--md-borda);
        border-radius: 10px;
        background: transparent;
        color: var(--md-texto);
        font-size: 13px;
        cursor: pointer;
      }
      .ad-segmentos button:hover {
        background: var(--md-elevado);
      }
      .ad-segmentos button[aria-pressed='true'] {
        border-color: var(--md-destaque);
        background: var(--md-elevado);
        font-weight: 600;
      }

      .ad-modelo {
        grid-column: span 6;
        border: 1px dashed var(--md-borda);
        border-radius: 10px;
        padding: 12px 14px;
        font-size: 13px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ad-modelo code {
        font-size: 12px;
        background: var(--md-elevado);
        border-radius: 4px;
        padding: 1px 5px;
      }

      .ad-opcao-linha {
        grid-column: span 6;
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        cursor: pointer;
      }
      .ad-opcao-linha input {
        width: 18px;
        height: 18px;
        accent-color: var(--md-destaque);
      }

      .ad-rodape-form {
        max-width: 760px;
        display: flex;
        gap: 10px;
        justify-content: flex-end;
        padding-top: 8px;
        border-top: 1px solid var(--md-linha);
      }
      .ad-rodape-form .md-btn:first-child {
        margin-right: auto;
      }

      /* revisão e detalhe */
      .ad-dados {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 8px 20px;
        margin: 0;
        font-size: 13px;
      }
      .ad-dados dt {
        color: var(--md-texto-suave);
      }
      .ad-dados dd {
        margin: 0;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .ad-revisao {
        max-width: 760px;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 16px;
      }
      .ad-acoes {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .ad-alerta {
        font-size: 13px;
        border-radius: 10px;
        padding: 10px 12px;
        background: var(--md-elevado);
        border-left: 3px solid var(--md-minguante);
      }
      .ad-alerta.perigo {
        border-left-color: var(--md-alarme);
      }
      .ad-linha-acao {
        display: flex;
        gap: 8px;
        align-items: flex-end;
        flex-wrap: wrap;
      }
      .ad-linha-acao .ad-campo {
        flex: 1 1 160px;
      }
      .ad-link {
        background: none;
        border: 0;
        padding: 0;
        color: var(--md-texto-medio);
        text-decoration: underline;
        font-size: 12px;
        cursor: pointer;
      }
      .ad-link:hover {
        color: var(--md-texto);
      }
      .ad-campo input[readonly],
      .ad-campo select:disabled {
        opacity: 0.75;
        cursor: default;
      }
      .ad-registro-quando {
        color: var(--md-texto-suave);
        font-size: 12px;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
        min-width: 92px;
      }
    `,
  ],
})
export class AdminShellComponent {
  readonly auth = inject(AuthService);
  readonly store = inject(AdminStore);
  private readonly router = inject(Router);

  readonly inicial = computed(() => (this.auth.perfil()?.nome ?? '?').trim().charAt(0).toUpperCase());
  readonly temEmpresa = computed(() => !!this.auth.perfil()?.empresa_id);

  async sair(): Promise<void> {
    await this.auth.sair();
    await this.router.navigateByUrl('/entrar');
  }
}