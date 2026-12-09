import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AuthService } from '../../compartilhado/auth.service';
import { PapelPlataforma, ROTULO_PAPEL_PLATAFORMA, dataBr } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

/** /admin/equipe — quem trabalha na MoonDesk. Só o Dono. */
@Component({
  selector: 'md-admin-equipe',
  host: { class: 'md-pagina' },
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Equipe MoonDesk <span>· {{ store.equipePlataforma().length }}</span></h1>
        <span class="md-espaco"></span>
        @if (!novo()) {
          <button type="button" class="md-btn primario" (click)="abrir()">Convidar pessoa</button>
        }
      </header>

      <div class="ad-grade">
        <section class="ad-cartao">
          <h2>Dono</h2>
          <p class="ad-vazio">Faz tudo: empresas, contratos, financeiro, comunicados, configurações e equipe.</p>
        </section>
        <section class="ad-cartao">
          <h2>Suporte</h2>
          <p class="ad-vazio">
            Vê as empresas e ajuda no dia a dia: dados, atendentes, frases, convites e relatórios. Não ativa, suspende nem
            cancela contratos, não muda limites e não vê o financeiro.
          </p>
        </section>
      </div>

      @if (novo(); as n) {
        <section class="ad-cartao" style="max-width: 760px">
          <h2>Convidar para a equipe MoonDesk</h2>
          <div class="ad-form" style="max-width: none">
            <label class="ad-campo ad-c2"><span>Nome</span><input [value]="n.nome" (input)="campo('nome', $event)" /></label>
            <label class="ad-campo ad-c2"><span>E-mail</span><input type="email" [value]="n.email" (input)="campo('email', $event)" /></label>
            <label class="ad-campo ad-c2">
              <span>Papel</span>
              <select (change)="campo('papel', $event)">
                <option value="suporte" [selected]="n.papel === 'suporte'">Suporte</option>
                <option value="dono" [selected]="n.papel === 'dono'">Dono</option>
              </select>
            </label>
          </div>
          @if (erro()) {
            <div class="ad-alerta perigo" role="alert">{{ erro() }}</div>
          }
          <div class="ad-acoes">
            <button type="button" class="md-btn primario pequeno" (click)="convidar()">Enviar convite</button>
            <button type="button" class="md-btn pequeno" (click)="novo.set(null)">Cancelar</button>
          </div>
        </section>
      }

      <div class="ad-tabela-caixa">
        <table class="ad-tabela">
          <thead>
            <tr><th>Pessoa</th><th>Papel</th><th>Situação</th><th>Desde</th><th><span class="sr-only">Ações</span></th></tr>
          </thead>
          <tbody>
            @for (m of store.equipePlataforma(); track m.id) {
              <tr style="cursor: default" [style.opacity]="m.ativo ? 1 : 0.55">
                <td>
                  <span class="ad-nome">{{ m.nome }}</span>
                  @if (m.id === meuId) {
                    <span class="md-suave"> (você)</span>
                  }
                  <span class="ad-sub">{{ m.email }}</span>
                </td>
                <td>
                  @if (m.id === meuId) {
                    {{ rotulo[m.papel] }}
                  } @else {
                    <label class="sr-only" [attr.for]="'pp-' + m.id">Papel de {{ m.nome }}</label>
                    <select class="ad-select-linha" [id]="'pp-' + m.id" (change)="mudarPapel(m.id, $event)">
                      <option value="suporte" [selected]="m.papel === 'suporte'">Suporte</option>
                      <option value="dono" [selected]="m.papel === 'dono'">Dono</option>
                    </select>
                  }
                </td>
                <td>
                  @if (!m.ativo) {
                    <span class="ad-situacao cancelada">Desativado</span>
                  } @else if (m.convitePendente) {
                    <span class="ad-situacao teste">Convite pendente</span>
                  } @else {
                    <span class="ad-situacao ativa">Ativo</span>
                  }
                </td>
                <td class="ad-num md-suave">{{ data(m.criadoEm) }}</td>
                <td>
                  @if (m.id !== meuId) {
                    <button type="button" class="md-btn pequeno" (click)="store.alternarAtivoPlataforma(m.id)">
                      {{ m.ativo ? 'Desativar' : 'Reativar' }}
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p class="md-suave">Ninguém da equipe MoonDesk lê as conversas das empresas, nem o Dono.</p>
    </main>
  `,
})
export class EquipePlataformaComponent {
  readonly store = inject(AdminStore);
  readonly meuId = inject(AuthService).perfil()?.id ?? '';
  readonly rotulo = ROTULO_PAPEL_PLATAFORMA;

  readonly novo = signal<{ nome: string; email: string; papel: PapelPlataforma } | null>(null);
  readonly erro = signal<string | null>(null);

  abrir(): void {
    this.erro.set(null);
    this.novo.set({ nome: '', email: '', papel: 'suporte' });
  }

  campo(c: 'nome' | 'email' | 'papel', ev: Event): void {
    const v = (ev.target as HTMLInputElement).value;
    this.novo.update((n) => (n ? { ...n, [c]: v } : n));
  }

  convidar(): void {
    const n = this.novo();
    if (!n) return;
    const erro = this.store.convidarPlataforma(n);
    this.erro.set(erro);
    if (!erro) this.novo.set(null);
  }

  mudarPapel(id: string, ev: Event): void {
    this.store.mudarPapelPlataforma(id, (ev.target as HTMLSelectElement).value as PapelPlataforma);
  }

  data(iso: string): string {
    return dataBr(iso);
  }
}
