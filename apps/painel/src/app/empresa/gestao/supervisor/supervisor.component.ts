import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ChamadosStore } from '../../../compartilhado/chamados.store';
import { ConfigStore } from '../../../compartilhado/config.store';
import { Chamado, Prioridade, ROTULO_PRIORIDADE } from '../../../compartilhado/models';
import { COR_FASE, calcularSla } from '../../../compartilhado/sla';
import { LuaComponent } from '../../../compartilhado/componentes/lua.component';
import { BotaoFlutuanteComponent } from '../../estrutura/botao-flutuante.component';
import { EspiarComponent } from './espiar.component';
import { FatiaGrafico, GraficoComponent, TipoGrafico } from './grafico.component';

type DadosGrafico = 'status' | 'fases' | 'atendentes' | 'setores' | 'prioridade' | 'motivos';

interface ConfigGrafico {
  dados: DadosGrafico;
  tipo: TipoGrafico;
}

const OPCOES_DADOS: { id: DadosGrafico; rotulo: string; circular: boolean }[] = [
  { id: 'status', rotulo: 'Status dos chamados', circular: true },
  { id: 'fases', rotulo: 'Fases do SLA', circular: true },
  { id: 'atendentes', rotulo: 'Chamados por atendente', circular: false },
  { id: 'setores', rotulo: 'Chamados por setor', circular: false },
  { id: 'prioridade', rotulo: 'Chamados por prioridade', circular: false },
  { id: 'motivos', rotulo: 'Motivos de fechamento', circular: false },
];

const OPCOES_TIPO: { id: TipoGrafico; rotulo: string }[] = [
  { id: 'rosca', rotulo: 'Rosca' },
  { id: 'pizza', rotulo: 'Pizza' },
  { id: 'barras', rotulo: 'Barras' },
];

const CHAVE_GRAFICOS = 'moondesk:graficos-supervisor';
const PADRAO: ConfigGrafico[] = [
  { dados: 'status', tipo: 'rosca' },
  { dados: 'atendentes', tipo: 'barras' },
];

function lerGraficos(): ConfigGrafico[] {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_GRAFICOS) ?? 'null') as ConfigGrafico[] | null;
    return Array.isArray(salvo) && salvo.length === 2 ? salvo : PADRAO;
  } catch {
    return PADRAO;
  }
}

/**
 * Modo supervisor: visão ao vivo de todos os chamados abertos e da equipe.
 * Pensado para ficar numa TV (botão de tela cheia).
 */
@Component({
  selector: 'md-supervisor',
  standalone: true,
  imports: [LuaComponent, GraficoComponent, EspiarComponent, BotaoFlutuanteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  templateUrl: './supervisor.component.html',
})
export class SupervisorComponent {
  readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);
  private readonly router = inject(Router);

  /** Se o plano (que chega da API) não tem o modo supervisor, volta para o Atendimento. */
  private readonly foraDoPlano = effect(() => {
    if (!this.config.tem('supervisor')) void this.router.navigateByUrl('/');
  });

  readonly setor = signal('');
  /** Chamado aberto na gaveta "espiar" (sem sair do painel). */
  readonly espiandoId = signal<string | null>(null);
  readonly telaCheia = signal(false);
  readonly opcoesDados = OPCOES_DADOS;
  readonly graficos = signal<ConfigGrafico[]>(lerGraficos());

  /** Chamados abertos, do mais urgente para o menos urgente. */
  readonly abertos = computed(() => {
    const agora = this.store.agora();
    const setor = this.setor();
    return this.store
      .chamados()
      .filter((c) => c.status !== 'resolvido' && (!setor || c.setor === setor))
      .map((c) => ({ c, sla: calcularSla(c, agora) }))
      .sort((a, b) => {
        const pa = a.sla.fase === 'pausado' ? -1 : a.sla.pct;
        const pb = b.sla.fase === 'pausado' ? -1 : b.sla.pct;
        return pb - pa;
      });
  });

  readonly numeros = computed(() => {
    const lista = this.abertos();
    const estourados = lista.filter((x) => x.sla.fase === 'nova').length;
    const contando = lista.filter((x) => x.sla.fase !== 'pausado').length;
    return {
      fila: lista.filter((x) => x.c.status === 'fila').length,
      atendimento: lista.filter((x) => x.c.status === 'em_atendimento').length,
      aguardando: lista.filter((x) => x.c.status === 'aguardando_cliente').length,
      estourados,
      perto: lista.filter((x) => x.sla.fase === 'crescente').length,
      slaPct: contando ? Math.round((1 - estourados / contando) * 100) : 100,
    };
  });

  readonly equipe = computed(() => {
    const setor = this.setor();
    const chamados = this.store.chamados();
    return this.config
      .equipeAtiva()
      .filter((a) => !setor || a.setores.includes(setor))
      .map((a) => {
        const meus = chamados.filter((c) => c.atendenteId === a.id && c.status !== 'resolvido');
        return {
          ...a,
          atendendo: meus.filter((c) => c.status === 'em_atendimento').length,
          aguardando: meus.filter((c) => c.status === 'aguardando_cliente').length,
        };
      })
      .sort((a, b) => Number(b.online) - Number(a.online) || b.atendendo - a.atendendo);
  });

  readonly aberto = computed(() => this.config.estaAberto(new Date(this.store.agora())));
  readonly relogio = computed(() =>
    new Date(this.store.agora()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  );
  readonly proximaAbertura = computed(() => this.config.textoProximaAbertura(new Date(this.store.agora())));

  // ------------------------------------------------------------ gráficos

  /** Pizza e rosca só para partes de um todo com poucas categorias; o resto vai em barras. */
  tiposPara(dados: DadosGrafico): { id: TipoGrafico; rotulo: string }[] {
    const circular = OPCOES_DADOS.find((o) => o.id === dados)?.circular ?? false;
    return circular ? OPCOES_TIPO : OPCOES_TIPO.filter((t) => t.id === 'barras');
  }

  mudarDados(i: number, e: Event): void {
    const dados = (e.target as HTMLSelectElement).value as DadosGrafico;
    this.atualizarGrafico(i, (g) => {
      const circular = OPCOES_DADOS.find((o) => o.id === dados)?.circular ?? false;
      return { dados, tipo: circular ? (g.tipo === 'barras' ? 'rosca' : g.tipo) : 'barras' };
    });
  }

  mudarTipo(i: number, e: Event): void {
    const tipo = (e.target as HTMLSelectElement).value as TipoGrafico;
    this.atualizarGrafico(i, (g) => ({ ...g, tipo }));
  }

  dadosDe(tipo: DadosGrafico): FatiaGrafico[] {
    const lista = this.abertos();
    const contar = (fn: (x: (typeof lista)[number]) => boolean) => lista.filter(fn).length;

    switch (tipo) {
      case 'status':
        return [
          { rotulo: 'Na fila', valor: contar((x) => x.c.status === 'fila'), cor: 'var(--md-graf-1)' },
          { rotulo: 'Em atendimento', valor: contar((x) => x.c.status === 'em_atendimento'), cor: 'var(--md-graf-2)' },
          { rotulo: 'Aguardando cliente', valor: contar((x) => x.c.status === 'aguardando_cliente'), cor: 'var(--md-graf-3)' },
        ];
      case 'fases':
        return [
          { rotulo: 'Lua cheia', valor: contar((x) => x.sla.fase === 'cheia'), cor: COR_FASE.cheia },
          { rotulo: 'Minguante', valor: contar((x) => x.sla.fase === 'minguante'), cor: COR_FASE.minguante },
          { rotulo: 'Meia-lua', valor: contar((x) => x.sla.fase === 'meia'), cor: COR_FASE.meia },
          { rotulo: 'Crescente final', valor: contar((x) => x.sla.fase === 'crescente'), cor: COR_FASE.crescente },
          { rotulo: 'Estourado', valor: contar((x) => x.sla.fase === 'nova'), cor: COR_FASE.nova },
          { rotulo: 'Pausado', valor: contar((x) => x.sla.fase === 'pausado'), cor: COR_FASE.pausado },
        ];
      case 'atendentes':
        return [
          ...this.equipe().map((a) => ({ rotulo: a.nome, valor: a.atendendo + a.aguardando, cor: 'var(--md-graf-1)' })),
          { rotulo: 'Na fila', valor: contar((x) => x.c.status === 'fila'), cor: 'var(--md-texto-suave)' },
        ];
      case 'setores':
        return this.config
          .setores()
          .filter((s) => !this.setor() || s.nome === this.setor())
          .map((s) => ({ rotulo: s.nome, valor: contar((x) => x.c.setor === s.nome), cor: 'var(--md-graf-1)' }));
      case 'motivos': {
        const resolvidos = this.store
          .chamados()
          .filter((c) => c.status === 'resolvido' && c.fechamento && (!this.setor() || c.setor === this.setor()));
        return this.config
          .motivosFechamento()
          .map((m) => ({ rotulo: m, valor: resolvidos.filter((c) => c.fechamento?.motivo === m).length, cor: 'var(--md-graf-2)' }))
          .filter((d) => d.valor > 0)
          .sort((a, b) => b.valor - a.valor);
      }
      case 'prioridade':
        return (['urgente', 'alta', 'media', 'baixa'] as Prioridade[]).map((p) => ({
          rotulo: ROTULO_PRIORIDADE[p],
          valor: contar((x) => x.c.prioridade === p),
          cor: 'var(--md-graf-1)',
        }));
    }
  }

  private atualizarGrafico(i: number, fn: (g: ConfigGrafico) => ConfigGrafico): void {
    this.graficos.update((l) => l.map((g, j) => (j === i ? fn(g) : g)));
    try {
      localStorage.setItem(CHAVE_GRAFICOS, JSON.stringify(this.graficos()));
    } catch {
      /* sem localStorage */
    }
  }

  // ------------------------------------------------------------ chamados

  cor(c: Chamado): string {
    return COR_FASE[calcularSla(c, this.store.agora()).fase];
  }

  quem(c: Chamado): string {
    if (c.status === 'fila') return 'Na fila';
    const nome = c.atendenteNome ?? '';
    return c.status === 'aguardando_cliente' ? `${nome} · aguardando cliente` : nome;
  }

  /** Pessoas ativas que atendem o setor (para o "Atribuir a…"). */
  pessoasDoSetor(setor: string) {
    return this.config.equipeAtiva().filter((a) => a.setores.includes(setor));
  }

  atribuir(c: Chamado, e: Event): void {
    const sel = e.target as HTMLSelectElement;
    if (!sel.value) return;
    this.store.transferir(c.id, c.setor, sel.value === '__fila' ? null : sel.value, '');
    sel.value = '';
  }

  abrirPorId(id: string): void {
    const c = this.store.chamados().find((x) => x.id === id);
    if (c) this.abrir(c);
  }

  abrir(c: Chamado): void {
    this.store.selecionar(c.id);
    if (document.fullscreenElement) void document.exitFullscreen();
    void this.router.navigateByUrl('/');
  }

  escolherSetor(e: Event): void {
    this.setor.set((e.target as HTMLSelectElement).value);
  }

  async alternarTelaCheia(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* navegador não permitiu */
    }
  }

  @HostListener('document:keydown.escape')
  fecharEspiar(): void {
    this.espiandoId.set(null);
  }

  @HostListener('document:fullscreenchange')
  aoMudarTelaCheia(): void {
    this.telaCheia.set(!!document.fullscreenElement);
  }
}
