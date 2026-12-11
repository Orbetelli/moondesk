import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../compartilhado/auth.service';
import { ChamadosStore } from '../../../compartilhado/chamados.store';
import { ConfigStore } from '../../../compartilhado/config.store';
import { CadeadoComponent } from '../../../compartilhado/componentes/cadeado.component';
import { ChaveLimite, RECURSOS_PRONTOS, ROTULO_LIMITE, ROTULO_RECURSO, Recurso, textoLimite } from '../../../compartilhado/planos';

const SITUACAO: Record<'teste' | 'ativa' | 'suspensa', string> = {
  teste: 'Em teste grátis',
  ativa: 'Ativo',
  suspensa: 'Suspenso',
};

/** /conta — Minha conta (só o gestor): empresa, contrato e acesso do suporte MoonDesk. */
@Component({
  selector: 'md-conta',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  imports: [CadeadoComponent],
  template: `
    <main class="md-main md-main-rolavel">
      <header class="md-topo">
        <h1 class="md-titulo">Minha conta</h1>
      </header>

      <div class="md-perfil-grade">
        <section class="md-col md-cartao">
          <h2 class="md-subtitulo">Empresa</h2>
          <label class="md-campo">
            Nome que aparece no painel e nas mensagens
            <input [value]="nome()" maxlength="60" (input)="nome.set(valor($event))" />
          </label>
          <button type="button" class="md-btn" [disabled]="!nomeMudou()" (click)="salvarNome()">Salvar nome</button>
          <p class="md-dica">Para mudar CNPJ, razão social ou endereço, fale com a MoonDesk.</p>
        </section>

        <section class="md-col md-cartao">
          <h2 class="md-subtitulo">Contrato</h2>
          <dl class="md-conta-dados">
            <dt>Situação</dt>
            <dd>{{ situacao() }}</dd>
            @if (config.contrato().testeAte; as ate) {
              <dt>Teste até</dt>
              <dd>{{ data(ate) }}</dd>
            }
            <dt>Acessos em uso</dt>
            <dd>
              {{ config.acessosEmUso() }} de {{ config.contrato().limite }}
              <span class="md-conta-barra" aria-hidden="true"><i [style.width.%]="uso()"></i></span>
            </dd>
          </dl>
          @if (config.limiteAtingido()) {
            <p class="md-dica">Todos os acessos estão em uso. Para aumentar o limite, fale com a MoonDesk.</p>
          }
        </section>

        <section class="md-col md-cartao md-conta-plano">
          <h2 class="md-subtitulo">Plano {{ config.plano().nome }}</h2>
          <p class="md-suave">Suporte: {{ config.plano().suporte }}. Para trocar de plano, fale com a MoonDesk.</p>

          <h3 class="md-subtitulo">Uso</h3>
          <dl class="md-conta-dados">
            @for (u of usoPlano(); track u.chave) {
              <dt>{{ u.rotulo }}</dt>
              <dd>
                {{ u.usado }} de {{ u.limiteTexto }}
                @if (u.limite !== null) {
                  <span class="md-conta-barra" [class.cheia]="u.usado >= u.limite" aria-hidden="true">
                    <i [style.width.%]="u.pct"></i>
                  </span>
                }
              </dd>
            }
          </dl>

          <h3 class="md-subtitulo">O que o plano inclui</h3>
          <ul class="md-conta-recursos">
            @for (r of recursos; track r) {
              <li>
                @if (config.tem(r)) {
                  <span class="md-conta-tem" aria-label="Incluído">✓</span>
                  {{ rotuloRecurso[r] }}
                  @if (!prontos.includes(r)) {
                    <span class="md-suave">· em breve</span>
                  }
                } @else {
                  <span class="md-suave">{{ rotuloRecurso[r] }}</span>
                  <md-cadeado [recurso]="r" [curto]="true" />
                }
              </li>
            }
          </ul>
        </section>

        <section class="md-col md-cartao">
          <h2 class="md-subtitulo">Suporte MoonDesk</h2>
          <p class="md-suave">
            A equipe MoonDesk só entra no painel da sua empresa se você autorizar, por tempo limitado. Tudo fica
            registrado abaixo.
          </p>

          @if (suporteAtivo()) {
            <p class="md-conta-ativo" role="status">
              Acesso liberado até <b>{{ dataHora(config.suporte().ate!) }}</b>
            </p>
            <button type="button" class="md-btn" (click)="revogar()">Encerrar acesso agora</button>
          } @else {
            <label class="md-campo">
              Liberar acesso por
              <select (change)="horas.set(+valor($event))">
                <option value="1">1 hora</option>
                <option value="4" selected>4 horas</option>
                <option value="24">1 dia</option>
                <option value="72">3 dias</option>
              </select>
            </label>
            <button type="button" class="md-btn primario" (click)="autorizar()">Autorizar suporte</button>
          }

          @if (config.suporte().historico.length) {
            <h3 class="md-subtitulo" style="margin-top: 8px">Histórico</h3>
            <ul class="md-historico">
              @for (h of config.suporte().historico; track h.em.getTime()) {
                <li class="md-suave">{{ dataHora(h.em) }} — {{ h.texto }}</li>
              }
            </ul>
          }
        </section>
      </div>
    </main>
  `,
  styles: [
    `
      .md-conta-dados {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 8px 20px;
        margin: 0;
        font-size: 14px;
      }
      .md-conta-dados dt {
        color: var(--md-texto-suave);
      }
      .md-conta-dados dd {
        margin: 0;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .md-conta-barra {
        flex: 0 0 120px;
        height: 4px;
        border-radius: 2px;
        background: var(--md-linha);
        overflow: hidden;
      }
      .md-conta-barra i {
        display: block;
        height: 100%;
        background: var(--md-texto-medio);
      }
      .md-conta-barra.cheia i {
        background: var(--md-alarme);
      }
      .md-conta-recursos {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 6px;
        font-size: 14px;
      }
      .md-conta-recursos li {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .md-conta-tem {
        color: var(--md-cheia, var(--md-destaque));
        font-weight: 700;
      }
      .md-conta-ativo {
        margin: 0;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--md-elevado);
        border-left: 3px solid var(--md-minguante);
        font-size: 14px;
      }
    `,
  ],
})
export class ContaComponent {
  readonly config = inject(ConfigStore);
  private readonly auth = inject(AuthService);
  private readonly store = inject(ChamadosStore);

  readonly nome = signal(this.config.empresa());
  readonly nomeMudou = computed(() => this.nome().trim().length >= 2 && this.nome().trim() !== this.config.empresa());
  readonly horas = signal(4);
  readonly agora = signal(Date.now());

  readonly situacao = computed(() => SITUACAO[this.config.contrato().situacao]);

  readonly recursos = Object.keys(ROTULO_RECURSO) as Recurso[];
  readonly rotuloRecurso = ROTULO_RECURSO;
  readonly prontos = RECURSOS_PRONTOS;

  /** Uso dos limites que já existem no sistema. */
  readonly usoPlano = computed(() => {
    const usados: [ChaveLimite, number][] = [
      ['acessos', this.config.acessosEmUso()],
      ['setores', this.config.uso().setores],
      ['etiquetas', this.config.uso().etiquetas],
      ['atalhosEmpresa', this.config.uso().atalhosEmpresa],
      ['contatos', this.store.contatos().length],
    ];
    return usados.map(([chave, usado]) => {
      const limite = this.config.limite(chave);
      return {
        chave,
        rotulo: ROTULO_LIMITE[chave],
        usado,
        limite,
        limiteTexto: limite === null ? 'sem limite' : textoLimite(chave, limite),
        pct: limite ? Math.min(100, Math.round((usado / limite) * 100)) : 0,
      };
    });
  });
  readonly uso = computed(() => Math.min(100, Math.round((this.config.acessosEmUso() / this.config.contrato().limite) * 100)));
  readonly suporteAtivo = computed(() => {
    const ate = this.config.suporte().ate;
    return !!ate && ate.getTime() > this.agora();
  });

  constructor() {
    // Atualiza o "acesso liberado" quando o prazo acabar
    const timer = setInterval(() => this.agora.set(Date.now()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  salvarNome(): void {
    this.config.empresa.set(this.nome().trim());
    this.store.avisar('Nome da empresa atualizado.');
  }

  autorizar(): void {
    this.config.autorizarSuporte(this.horas(), this.auth.perfil()?.nome ?? 'Gestor');
    this.agora.set(Date.now());
    this.store.avisar('Suporte MoonDesk autorizado.');
  }

  revogar(): void {
    this.config.revogarSuporte(this.auth.perfil()?.nome ?? 'Gestor');
    this.store.avisar('Acesso do suporte encerrado.');
  }

  data(d: Date): string {
    return d.toLocaleDateString('pt-BR');
  }

  dataHora(d: Date): string {
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
