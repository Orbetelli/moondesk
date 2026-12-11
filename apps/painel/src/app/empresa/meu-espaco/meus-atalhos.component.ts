import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../compartilhado/auth.service';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ConfigStore, novoId } from '../../compartilhado/config.store';
import { Atalho } from '../../compartilhado/models';

interface Rascunho {
  id: string;
  comando: string;
  descricao: string;
  conteudo: string;
}

const VARIAVEIS = ['{saudacao}', '{cliente_nome}', '{atendente}', '{empresa}', '{protocolo}', '{link_rastreio}'];

/**
 * "Meus atalhos" no Meu perfil: qualquer pessoa (inclusive atendente)
 * cria, edita e apaga os próprios atalhos "Só eu".
 */
@Component({
  selector: 'md-meus-atalhos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .md-meus-atalhos-lista {
        list-style: none;
        margin: 0 0 12px;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .md-meus-atalhos-lista li {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border: 1px solid var(--md-linha);
        border-radius: 10px;
      }
      .md-meus-atalhos-lista code {
        color: var(--md-destaque-texto, var(--md-destaque));
        font-weight: 600;
      }
      .md-meus-atalhos-lista span {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--md-texto-suave);
        font-size: 13px;
      }
      .md-meus-atalhos-form {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .md-meus-atalhos-vars {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .md-meus-atalhos-acoes {
        display: flex;
        gap: 8px;
      }
    `,
  ],
  template: `
    <section class="md-col md-cartao">
      <h2 class="md-subtitulo">Meus atalhos</h2>
      <p class="md-dica">Atalhos que só você vê. No chat, digite <strong>/</strong> e o nome do atalho.</p>

      @if (meus().length > 0) {
        <ul class="md-meus-atalhos-lista">
          @for (a of meus(); track a.id) {
            <li>
              <code>/{{ a.comando }}</code>
              <span>{{ a.descricao || a.conteudo }}</span>
              <button type="button" class="md-btn pequeno" (click)="editar(a)">Editar</button>
              <button type="button" class="md-icone-btn" [attr.aria-label]="'Apagar /' + a.comando" title="Apagar" (click)="apagar(a)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                </svg>
              </button>
            </li>
          }
        </ul>
      }

      @if (rascunho(); as r) {
        <form class="md-meus-atalhos-form" (submit)="salvar($event)">
          <label class="md-campo">
            Comando
            <input type="text" placeholder="ex.: prazo" [value]="r.comando" (input)="mudar('comando', $event)" maxlength="30" />
          </label>
          <label class="md-campo">
            Descrição (opcional)
            <input type="text" placeholder="Aparece na lista ao digitar /" [value]="r.descricao" (input)="mudar('descricao', $event)" />
          </label>
          <label class="md-campo">
            Texto
            <textarea rows="3" [value]="r.conteudo" (input)="mudar('conteudo', $event)"></textarea>
          </label>
          <div class="md-meus-atalhos-vars" aria-label="Variáveis">
            @for (v of variaveis; track v) {
              <button type="button" class="md-chip acao" (click)="inserir(v)">{{ v }}</button>
            }
          </div>
          @if (erro()) {
            <p class="md-erro-caixa" role="alert">{{ erro() }}</p>
          }
          <div class="md-meus-atalhos-acoes">
            <button type="submit" class="md-btn primario">Salvar atalho</button>
            <button type="button" class="md-btn" (click)="rascunho.set(null)">Cancelar</button>
          </div>
        </form>
      } @else {
        <button type="button" class="md-btn" (click)="novo()">Novo atalho</button>
      }
    </section>
  `,
})
export class MeusAtalhosComponent {
  private readonly auth = inject(AuthService);
  private readonly config = inject(ConfigStore);
  private readonly store = inject(ChamadosStore);

  readonly variaveis = VARIAVEIS;
  readonly rascunho = signal<Rascunho | null>(null);
  readonly erro = signal<string | null>(null);

  /** Só os atalhos pessoais de quem está logado. */
  readonly meus = computed(() => {
    const id = this.auth.perfil()?.id;
    return this.config.atalhos().filter((a) => a.escopo === 'pessoal' && a.dono === id);
  });

  novo(): void {
    this.erro.set(null);
    this.rascunho.set({ id: novoId(), comando: '', descricao: '', conteudo: '' });
  }

  editar(a: Atalho): void {
    this.erro.set(null);
    this.rascunho.set({ id: a.id, comando: a.comando, descricao: a.descricao, conteudo: a.conteudo });
  }

  mudar(campo: keyof Rascunho, e: Event): void {
    let v = (e.target as HTMLInputElement | HTMLTextAreaElement).value;
    if (campo === 'comando') v = v.toLowerCase().replace(/[^a-z0-9_-]/g, '');
    this.rascunho.update((r) => (r ? { ...r, [campo]: v } : r));
  }

  inserir(variavel: string): void {
    this.rascunho.update((r) => (r ? { ...r, conteudo: (r.conteudo ? r.conteudo + ' ' : '') + variavel } : r));
  }

  salvar(e: Event): void {
    e.preventDefault();
    const r = this.rascunho();
    if (!r) return;
    if (!r.comando) return this.erro.set('Informe o comando, por exemplo: prazo');
    if (!r.conteudo.trim()) return this.erro.set('Escreva o texto do atalho.');
    // Não pode repetir um atalho que a pessoa já enxerga (da empresa, do setor ou dela)
    const repetido = this.config.atalhosVisiveis().some((x) => x.id !== r.id && x.comando === r.comando);
    if (repetido) return this.erro.set(`Já existe um atalho /${r.comando} que você usa.`);

    this.config.salvarAtalho({
      id: r.id,
      comando: r.comando,
      descricao: r.descricao.trim(),
      conteudo: r.conteudo.trim(),
      escopo: 'pessoal',
    });
    this.rascunho.set(null);
    this.store.avisar(`Atalho /${r.comando} salvo.`);
  }

  apagar(a: Atalho): void {
    this.config.removerAtalho(a.id);
    if (this.rascunho()?.id === a.id) this.rascunho.set(null);
    this.store.avisar(`Atalho /${a.comando} apagado.`);
  }
}
