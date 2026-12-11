#!/usr/bin/env bash
# MoonDesk — Planos: catálogo, contrato com plano no Admin, cadeado e limites no painel, plano vindo da API
set -e
if [ ! -f nx.json ]; then echo "Rode na pasta do projeto (onde fica o nx.json)."; exit 1; fi
BACKUP=".backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP/apps/painel/src/app/compartilhado" "apps/painel/src/app/compartilhado"; cp 'apps/painel/src/app/compartilhado/planos.ts' "$BACKUP/apps/painel/src/app/compartilhado/planos.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/compartilhado/planos.ts' <<'__MOONDESK_FIM__'
// Catálogo dos planos do MoonDesk.
// Fonte única do que cada plano tem e até onde vai: o /admin usa para criar e
// trocar contratos, e o painel da empresa usa para mostrar o cadeado e travar
// os limites. Quando a API passar a conferir os planos, este arquivo vai para
// uma lib compartilhada do Nx (libs/planos) e a API importa o mesmo catálogo.

export type PlanoId = 'minguante' | 'nova' | 'crescente' | 'cheia';

/** Recursos que nem todo plano tem. O que não está aqui, todo plano tem. */
export type Recurso =
  | 'supervisor'
  | 'statusAtendente'
  | 'chatEquipe'
  | 'graficosTv'
  | 'modoAprendiz'
  | 'slaEtiqueta'
  | 'slaCliente'
  | 'carteira'
  | 'horarioPorSetor'
  | 'rastreioLogo'
  | 'relatorioCompleto'
  | 'exportarCsv'
  | 'relatorioAgendado'
  | 'appDesktop'
  | 'appMobile'
  | 'lunaResumo'
  | 'lunaSugestao'
  | 'api'
  | 'implantacaoGuiada';

export const ROTULO_RECURSO: Record<Recurso, string> = {
  supervisor: 'Modo supervisor (espiar, atribuir, assumir)',
  statusAtendente: 'Status do atendente',
  chatEquipe: 'Chat da equipe e "Pedir ajuda"',
  graficosTv: 'Gráficos personalizados e tela cheia para TV',
  modoAprendiz: 'Modo aprendiz (resposta com aprovação)',
  slaEtiqueta: 'SLA especial por etiqueta',
  slaCliente: 'SLA especial por cliente',
  carteira: 'Carteira de clientes e recompra',
  horarioPorSetor: 'Horário diferente por setor',
  rastreioLogo: 'Rastreio com a logo da empresa',
  relatorioCompleto: 'Relatório completo e por atendente',
  exportarCsv: 'Exportar planilha (CSV)',
  relatorioAgendado: 'Relatório agendado por e-mail',
  appDesktop: 'App desktop "sempre no topo"',
  appMobile: 'App mobile com notificação',
  lunaResumo: 'IA Luna: resumo do chamado',
  lunaSugestao: 'IA Luna: sugestão de resposta',
  api: 'Integração por API e webhooks',
  implantacaoGuiada: 'Implantação guiada por videochamada',
};

/** Recursos que já existem no sistema (os outros aparecem como "em breve"). */
export const RECURSOS_PRONTOS: Recurso[] = ['supervisor', 'graficosTv', 'slaEtiqueta', 'slaCliente'];

/** null = sem limite. */
export interface Limites {
  acessos: number;
  numerosWhatsapp: number;
  setores: number | null;
  historicoMeses: number | null;
  contatos: number | null;
  pedidosMes: number | null;
  produtos: number | null;
  atalhosEmpresa: number | null;
  etiquetas: number | null;
  agendadasMes: number | null;
  armazenamentoGb: number;
  relatorioDias: number | null;
}

export type ChaveLimite = keyof Limites;

export const ROTULO_LIMITE: Record<ChaveLimite, string> = {
  acessos: 'Acessos',
  numerosWhatsapp: 'Números de WhatsApp',
  setores: 'Setores',
  historicoMeses: 'Histórico de conversas',
  contatos: 'Contatos salvos',
  pedidosMes: 'Pedidos com Pix por mês',
  produtos: 'Produtos no catálogo',
  atalhosEmpresa: 'Atalhos da empresa',
  etiquetas: 'Etiquetas',
  agendadasMes: 'Mensagens agendadas por mês',
  armazenamentoGb: 'Armazenamento de anexos',
  relatorioDias: 'Período dos relatórios',
};

export interface Plano {
  id: PlanoId;
  nome: string;
  ordem: number; // 1 = o mais simples
  precoSugerido: number; // R$/mês
  publico: string;
  suporte: string;
  limites: Limites;
  recursos: Recurso[];
}

const NOVA: Recurso[] = [
  'supervisor',
  'statusAtendente',
  'chatEquipe',
  'graficosTv',
  'slaEtiqueta',
  'carteira',
  'rastreioLogo',
  'relatorioCompleto',
];
const CRESCENTE: Recurso[] = [
  ...NOVA,
  'modoAprendiz',
  'slaCliente',
  'horarioPorSetor',
  'exportarCsv',
  'appDesktop',
  'lunaResumo',
  'implantacaoGuiada',
];
const CHEIA: Recurso[] = [...CRESCENTE, 'relatorioAgendado', 'appMobile', 'lunaSugestao', 'api'];

export const PLANOS: Record<PlanoId, Plano> = {
  minguante: {
    id: 'minguante',
    nome: 'Lua Minguante',
    ordem: 1,
    precoSugerido: 69,
    publico: 'Revendedora, autônomo, negócio de 1 ou 2 pessoas',
    suporte: 'E-mail, 5x2 comercial',
    limites: {
      acessos: 2,
      numerosWhatsapp: 1,
      setores: 1,
      historicoMeses: 6,
      contatos: 1000,
      pedidosMes: 100,
      produtos: 50,
      atalhosEmpresa: 20,
      etiquetas: 10,
      agendadasMes: 30,
      armazenamentoGb: 1,
      relatorioDias: 7,
    },
    recursos: [],
  },
  nova: {
    id: 'nova',
    nome: 'Lua Nova',
    ordem: 2,
    precoSugerido: 179,
    publico: 'Loja pequena com equipe',
    suporte: 'WhatsApp, 5x2 comercial',
    limites: {
      acessos: 6,
      numerosWhatsapp: 1,
      setores: 3,
      historicoMeses: 12,
      contatos: 5000,
      pedidosMes: 500,
      produtos: 300,
      atalhosEmpresa: 100,
      etiquetas: 30,
      agendadasMes: 300,
      armazenamentoGb: 5,
      relatorioDias: 90,
    },
    recursos: NOVA,
  },
  crescente: {
    id: 'crescente',
    nome: 'Lua Crescente',
    ordem: 3,
    precoSugerido: 349,
    publico: 'Empresa com setores e turnos',
    suporte: '24h',
    limites: {
      acessos: 12,
      numerosWhatsapp: 2,
      setores: 10,
      historicoMeses: 24,
      contatos: 20000,
      pedidosMes: null,
      produtos: null,
      atalhosEmpresa: null,
      etiquetas: null,
      agendadasMes: null,
      armazenamentoGb: 20,
      relatorioDias: 365,
    },
    recursos: CRESCENTE,
  },
  cheia: {
    id: 'cheia',
    nome: 'Lua Cheia',
    ordem: 4,
    precoSugerido: 649,
    publico: 'Operação grande ou com vários números',
    suporte: '24h com contato direto',
    limites: {
      acessos: 25,
      numerosWhatsapp: 5,
      setores: null,
      historicoMeses: null,
      contatos: null,
      pedidosMes: null,
      produtos: null,
      atalhosEmpresa: null,
      etiquetas: null,
      agendadasMes: null,
      armazenamentoGb: 50,
      relatorioDias: null,
    },
    recursos: CHEIA,
  },
};

export const LISTA_PLANOS: Plano[] = Object.values(PLANOS).sort((a, b) => a.ordem - b.ordem);

export const ID_PLANOS = LISTA_PLANOS.map((p) => p.id);

export function planoValido(v: unknown): v is PlanoId {
  return typeof v === 'string' && (ID_PLANOS as string[]).includes(v);
}

/** O plano mais simples que tem o recurso (para o "Disponível no plano…"). */
export function planoMinimo(recurso: Recurso): Plano {
  return LISTA_PLANOS.find((p) => p.recursos.includes(recurso)) ?? PLANOS.cheia;
}

/** O que o contrato da empresa libera: o plano + os recursos avulsos + acessos extras. */
export interface Contrato {
  plano: PlanoId;
  recursosExtras: Recurso[];
  /** Limite de acessos efetivo (do plano + extras). */
  limiteAcessos: number;
}

export function temRecurso(c: Contrato, r: Recurso): boolean {
  return PLANOS[c.plano].recursos.includes(r) || c.recursosExtras.includes(r);
}

export function limiteDe(c: Contrato, chave: ChaveLimite): number | null {
  return chave === 'acessos' ? c.limiteAcessos : PLANOS[c.plano].limites[chave];
}

/** Texto do limite: "6", "Sem limite", "6 meses", "1 GB". */
export function textoLimite(chave: ChaveLimite, v: number | null): string {
  if (v === null) return 'Sem limite';
  switch (chave) {
    case 'historicoMeses':
      return v % 12 === 0 ? `${v / 12} ${v === 12 ? 'ano' : 'anos'}` : `${v} meses`;
    case 'armazenamentoGb':
      return `${v} GB`;
    case 'relatorioDias':
      return v >= 365 ? `${Math.round(v / 365)} ${v < 730 ? 'ano' : 'anos'}` : v % 30 === 0 ? `${v / 30} meses` : `${v} dias`;
    default:
      return v.toLocaleString('pt-BR');
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/compartilhado/planos.ts'
mkdir -p "$BACKUP/apps/painel/src/app/compartilhado/componentes" "apps/painel/src/app/compartilhado/componentes"; cp 'apps/painel/src/app/compartilhado/componentes/cadeado.component.ts' "$BACKUP/apps/painel/src/app/compartilhado/componentes/cadeado.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/compartilhado/componentes/cadeado.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Recurso, planoMinimo } from '../planos';

/**
 * Selo de recurso fora do plano: cadeado + "Plano Lua Nova".
 * Uso: <md-cadeado recurso="slaEtiqueta" />
 */
@Component({
  selector: 'md-cadeado',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="md-cadeado" [title]="'Disponível a partir do plano ' + plano().nome">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" rx="2"></rect>
        <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
      </svg>
      {{ curto() ? plano().nome : 'Disponível no plano ' + plano().nome }}
    </span>
  `,
  styles: [
    `
      .md-cadeado {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 8px;
        border-radius: 999px;
        border: 1px dashed var(--md-borda, currentColor);
        color: var(--md-texto-suave);
        font-size: 12px;
        font-weight: 500;
        white-space: nowrap;
      }
    `,
  ],
})
export class CadeadoComponent {
  readonly recurso = input.required<Recurso>();
  /** true = só o nome do plano ("Lua Nova"). */
  readonly curto = input(false);
  readonly plano = computed(() => planoMinimo(this.recurso()));
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/compartilhado/componentes/cadeado.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/compartilhado" "apps/painel/src/app/compartilhado"; cp 'apps/painel/src/app/compartilhado/config.store.ts' "$BACKUP/apps/painel/src/app/compartilhado/config.store.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/compartilhado/config.store.ts' <<'__MOONDESK_FIM__'
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { ChaveLimite, PLANOS, PlanoId, ROTULO_LIMITE, Recurso, limiteDe, planoValido, temRecurso } from './planos';
import { Atalho, Atendente, Contato, Cor, Etiqueta, HorarioDia, OrigemSla, Papel, PoliticaSla, Prioridade, Setor, SlaEspecial } from './models';

function paraMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Promessa que alguém libera depois (marca se já foi liberada). */
function novaEspera(): { promessa: Promise<void>; liberar: () => void; pronta: boolean } {
  const espera = { pronta: false, liberar: () => undefined as void, promessa: Promise.resolve() };
  espera.promessa = new Promise<void>((ok) => {
    espera.liberar = () => {
      espera.pronta = true;
      ok();
    };
  });
  return espera;
}

export function novoId(): string {
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Configurações da empresa (setores, etiquetas, SLA, horário, equipe e atalhos).
 * Por enquanto em memória; depois vira chamadas à API.
 */
@Injectable({ providedIn: 'root' })
export class ConfigStore {
  private readonly auth = inject(AuthService);

  /** Nome da empresa. Vem do banco depois do login (GET /empresa). */
  readonly empresa = signal('');

  /**
   * Contrato da empresa com a MoonDesk: vem da tabela `contratos` (GET /empresa, só leitura).
   * Sem a migration 003 na API, fica no Lua Cheia (nada travado).
   */
  readonly contrato = signal<{
    situacao: 'teste' | 'ativa' | 'suspensa';
    limite: number;
    desde: Date;
    testeAte: Date | null;
    plano: PlanoId;
    recursosExtras: Recurso[];
  }>({
    situacao: 'ativa',
    limite: PLANOS.cheia.limites.acessos,
    desde: new Date(),
    testeAte: null,
    plano: 'cheia',
    recursosExtras: [],
  });

  /** O plano do contrato (nome, limites e recursos). */
  readonly plano = computed(() => PLANOS[this.contrato().plano]);

  /** O plano (ou um avulso do contrato) libera este recurso? */
  tem(r: Recurso): boolean {
    const c = this.contrato();
    return temRecurso({ plano: c.plano, recursosExtras: c.recursosExtras, limiteAcessos: c.limite }, r);
  }

  /** Limite do plano (null = sem limite). Acessos = o do contrato, com os extras. */
  limite(chave: ChaveLimite): number | null {
    const c = this.contrato();
    return limiteDe({ plano: c.plano, recursosExtras: c.recursosExtras, limiteAcessos: c.limite }, chave);
  }

  /** Já usou tudo o que o plano permite? */
  cheio(chave: ChaveLimite, usado: number): boolean {
    const l = this.limite(chave);
    return l !== null && usado >= l;
  }

  /** "O Lua Minguante permite até 10 etiquetas. Para mais, troque de plano." */
  textoLimite(chave: ChaveLimite): string {
    const l = this.limite(chave);
    return `O ${this.plano().nome} permite até ${l} ${ROTULO_LIMITE[chave].toLowerCase()}. Para mais, fale com a MoonDesk sobre trocar de plano.`;
  }

  /** Quanto de cada limite a empresa usa (o que fica neste store). */
  readonly uso = computed(() => ({
    setores: this.setores().length,
    etiquetas: this.etiquetas().length,
    atalhosEmpresa: this.atalhos().filter((a) => a.escopo !== 'pessoal').length,
  }));

  /** Primeira carga da empresa e do contrato depois do login (os guards esperam por ela). */
  private carga = novaEspera();

  /** Espera a empresa e o contrato chegarem da API (usado pelos guards). */
  aguardarEmpresa(): Promise<void> {
    return this.carga.promessa;
  }

  /** Acesso do suporte MoonDesk ao painel da empresa: só com autorização do gestor, por tempo limitado. */
  readonly suporte = signal<{ ate: Date | null; historico: { em: Date; texto: string }[] }>({ ate: null, historico: [] });

  readonly setores = signal<Setor[]>([
    { id: 's1', nome: 'Suporte', cor: 'blue' },
    { id: 's2', nome: 'Vendas', cor: 'green' },
  ]);

  readonly etiquetas = signal<Etiqueta[]>([
    { id: 'e1', nome: 'Cliente VIP', cor: 'purple' },
    { id: 'e2', nome: 'Atacado', cor: 'teal' },
    { id: 'e3', nome: 'Troca', cor: 'orange' },
    { id: 'e4', nome: 'Financeiro', cor: 'yellow' },
    { id: 'e5', nome: 'Reclamação', cor: 'red' },
  ]);

  readonly politicas = signal<PoliticaSla[]>([
    { prioridade: 'baixa', primeiraRespostaMin: 60, resolucaoMin: 1440 },
    { prioridade: 'media', primeiraRespostaMin: 30, resolucaoMin: 480 },
    { prioridade: 'alta', primeiraRespostaMin: 15, resolucaoMin: 240 },
    { prioridade: 'urgente', primeiraRespostaMin: 5, resolucaoMin: 60 },
  ]);

  readonly usaHorarioComercial = signal(true);

  readonly horarios = signal<HorarioDia[]>([
    { dia: 1, nome: 'Segunda', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 2, nome: 'Terça', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 3, nome: 'Quarta', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 4, nome: 'Quinta', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 5, nome: 'Sexta', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 6, nome: 'Sábado', aberto: true, inicio: '09:00', fim: '13:00' },
    { dia: 0, nome: 'Domingo', aberto: false, inicio: '09:00', fim: '13:00' },
  ]);

  /** Equipe da empresa. Vem do banco depois do login (ids reais dos perfis). */
  readonly equipe = signal<Atendente[]>([]);

  constructor() {
    // Ao entrar (ou trocar de usuário), busca empresa e equipe no banco
    effect(() => {
      const perfil = this.auth.perfil();
      if (perfil) {
        // Uma espera por usuário: a do login, ou uma nova se trocou de usuário
        if (this.carga.pronta) this.carga = novaEspera();
        const espera = this.carga;
        void this.carregarEmpresa(perfil.id).finally(() => espera.liberar());
      } else {
        // Saiu: não deixa a equipe e o nome da empresa para o próximo usuário
        this.empresa.set('');
        this.equipe.set([]);
        this.contrato.update((c) => ({ ...c, plano: 'cheia', recursosExtras: [], limite: PLANOS.cheia.limites.acessos }));
      }
    });
  }

  private async carregarEmpresa(meuId: string): Promise<void> {
    try {
      const r = await this.auth.chamar<{
        nome: string;
        equipe: { id: string; nome: string; email: string; papel: Papel; online: boolean; setores: string[] }[];
        contrato?: {
          plano: string;
          recursosExtras: string[];
          limiteAtendentes: number;
          situacao: string;
          testeAte: string | null;
        } | null;
      }>('GET', '/empresa');
      if (r.nome) this.empresa.set(r.nome);
      if (r.contrato && planoValido(r.contrato.plano)) {
        const c = r.contrato;
        this.contrato.update((atual) => ({
          ...atual,
          plano: c.plano as PlanoId,
          recursosExtras: c.recursosExtras as Recurso[],
          limite: c.limiteAtendentes,
          situacao: c.situacao === 'teste' || c.situacao === 'suspensa' ? c.situacao : 'ativa',
          testeAte: c.testeAte ? new Date(c.testeAte + 'T12:00:00') : null,
        }));
      }
      this.equipe.set(
        r.equipe.map((m) => ({
          id: m.id,
          nome: m.nome,
          email: m.email,
          papel: m.papel,
          setores: m.setores,
          ativo: true,
          online: m.id === meuId || m.online,
        })),
      );
    } catch {
      /* API fora do ar: o painel segue com o que já tem */
    }
  }

  readonly atalhos = signal<Atalho[]>([
    {
      id: 'a1',
      comando: 'bomdia',
      descricao: 'Saudação com o nome do cliente',
      conteudo: '{saudacao}, {cliente_nome}! Aqui é o {atendente} da {empresa}. Já estou verificando o seu chamado #{protocolo}.',
      escopo: 'empresa',
    },
    {
      id: 'a2',
      comando: 'rastreio',
      descricao: 'Link para acompanhar o chamado',
      conteudo: 'Você pode acompanhar seu chamado por aqui: {link_rastreio}',
      escopo: 'empresa',
    },
    {
      id: 'a3',
      comando: 'pix',
      descricao: 'Chave Pix e dados de pagamento',
      conteudo: 'Nossa chave Pix é o CNPJ 00.000.000/0001-00 ({empresa}). Assim que pagar, me envie o comprovante por aqui.',
      escopo: 'setor',
      setor: 'Vendas',
    },
    {
      id: 'a4',
      comando: 'obrigado',
      descricao: 'Encerramento cordial',
      conteudo: 'Obrigado pelo contato, {cliente_nome}! Qualquer coisa é só chamar.',
      escopo: 'empresa',
    },
  ]);

  readonly motivosFechamento = signal<string[]>([
    'Dúvida respondida',
    'Problema resolvido',
    'Troca ou devolução',
    'Venda realizada',
    'Cliente sem retorno',
    'Engano ou spam',
    'Outro',
  ]);

  adicionarMotivo(motivo: string): void {
    const m = motivo.trim();
    if (!m || this.motivosFechamento().some((x) => x.toLowerCase() === m.toLowerCase())) return;
    this.motivosFechamento.update((l) => [...l, m]);
  }

  removerMotivo(motivo: string): void {
    this.motivosFechamento.update((l) => l.filter((x) => x !== motivo));
  }

  readonly equipeAtiva = computed(() => this.equipe().filter((a) => a.ativo && !a.convitePendente));

  // ------------------------------------------------- fora do horário

  readonly foraHorarioAtivo = signal(true);
  readonly mensagemForaHorario = signal(
    'Olá! No momento estamos fora do horário de atendimento. Voltamos {proxima_abertura}. ' +
      'Sua mensagem já está na fila e vamos responder assim que abrirmos. Equipe {empresa}',
  );

  /** A empresa está aberta neste momento? */
  estaAberto(quando: Date = new Date()): boolean {
    const h = this.horarios().find((x) => x.dia === quando.getDay());
    if (!h?.aberto) return false;
    const agora = quando.getHours() * 60 + quando.getMinutes();
    return agora >= paraMinutos(h.inicio) && agora < paraMinutos(h.fim);
  }

  /** Próximo momento em que a empresa abre (null se nenhum dia está aberto). */
  proximaAbertura(depoisDe: Date = new Date()): Date | null {
    for (let i = 0; i <= 7; i++) {
      const dia = new Date(depoisDe);
      dia.setDate(depoisDe.getDate() + i);
      const h = this.horarios().find((x) => x.dia === dia.getDay());
      if (!h?.aberto) continue;
      const [hh, mm] = h.inicio.split(':').map(Number);
      dia.setHours(hh, mm, 0, 0);
      if (dia > depoisDe) return dia;
    }
    return null;
  }

  /** "hoje às 08:00", "amanhã às 08:00" ou "na segunda às 08:00". */
  textoProximaAbertura(depoisDe: Date = new Date()): string {
    const d = this.proximaAbertura(depoisDe);
    if (!d) return 'em breve';
    const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const hoje = new Date(depoisDe);
    hoje.setHours(0, 0, 0, 0);
    const alvo = new Date(d);
    alvo.setHours(0, 0, 0, 0);
    const dias = Math.round((alvo.getTime() - hoje.getTime()) / 86_400_000);
    if (dias === 0) return `hoje às ${hora}`;
    if (dias === 1) return `amanhã às ${hora}`;
    const nome = this.horarios().find((x) => x.dia === d.getDay())?.nome.toLowerCase() ?? '';
    return `${nome === 'sábado' || nome === 'domingo' ? 'no' : 'na'} ${nome} às ${hora}`;
  }

  renderizarForaHorario(quando: Date = new Date()): string {
    const valores: Record<string, string> = {
      proxima_abertura: this.textoProximaAbertura(quando),
      empresa: this.empresa(),
    };
    return this.mensagemForaHorario().replace(/\{(\w+)\}/g, (trecho, chave: string) => valores[chave] ?? trecho);
  }

  politicaDe(p: Prioridade): PoliticaSla {
    return this.politicas().find((x) => x.prioridade === p) ?? { prioridade: p, primeiraRespostaMin: 30, resolucaoMin: 480 };
  }

  /**
   * SLA especial de um contato: o dele primeiro; senão, o mais apertado entre as etiquetas dele.
   * null = usa o SLA normal da prioridade.
   */
  slaDoContato(contato: Contato): OrigemSla | null {
    if (contato.slaEspecial && this.tem('slaCliente')) return { ...contato.slaEspecial, origem: 'contato', rotulo: 'Cliente' };
    if (!this.tem('slaEtiqueta')) return null;
    const comSla = (contato.etiquetas ?? [])
      .map((id) => this.etiqueta(id))
      .filter((e): e is Etiqueta & { sla: SlaEspecial } => !!e?.sla)
      .sort((a, b) => a.sla.resolucaoMin - b.sla.resolucaoMin);
    const e = comSla[0];
    return e ? { ...e.sla, origem: 'etiqueta', rotulo: e.nome } : null;
  }

  definirSlaEtiqueta(id: string, sla: SlaEspecial | null): void {
    this.etiquetas.update((l) => l.map((e) => (e.id === id ? { ...e, sla } : e)));
  }

  etiqueta(id: string): Etiqueta | undefined {
    return this.etiquetas().find((e) => e.id === id);
  }

  // ------------------------------------------------------------ atalhos

  /** Atalhos que quem está logado enxerga: os pessoais só aparecem para o dono. */
  readonly atalhosVisiveis = computed(() => {
    const meuId = this.auth.perfil()?.id;
    return this.atalhos().filter((a) => a.escopo !== 'pessoal' || (!!meuId && a.dono === meuId));
  });

  /** Devolve a mensagem de erro, ou null quando salvou. Atalhos "Só eu" não contam no limite do plano. */
  salvarAtalho(a: Atalho): string | null {
    // "Só eu" fica com o dono = quem salvou; nos outros escopos não há dono
    a = a.escopo === 'pessoal' ? { ...a, dono: a.dono ?? this.auth.perfil()?.id } : { ...a, dono: undefined };
    const antes = this.atalhos().find((x) => x.id === a.id);
    const passaAContar = a.escopo !== 'pessoal' && (!antes || antes.escopo === 'pessoal');
    if (passaAContar && this.cheio('atalhosEmpresa', this.uso().atalhosEmpresa)) return this.textoLimite('atalhosEmpresa');
    this.atalhos.update((l) => (l.some((x) => x.id === a.id) ? l.map((x) => (x.id === a.id ? a : x)) : [...l, a]));
    return null;
  }

  removerAtalho(id: string): void {
    this.atalhos.update((l) => l.filter((x) => x.id !== id));
  }

  // ---------------------------------------------------------------- SLA

  definirPolitica(p: Prioridade, campo: 'primeiraRespostaMin' | 'resolucaoMin', valor: number): void {
    if (!Number.isFinite(valor) || valor <= 0) return;
    this.politicas.update((l) => l.map((x) => (x.prioridade === p ? { ...x, [campo]: Math.round(valor) } : x)));
  }

  definirHorario(dia: number, mudanca: Partial<HorarioDia>): void {
    this.horarios.update((l) => l.map((h) => (h.dia === dia ? { ...h, ...mudanca } : h)));
  }

  // ------------------------------------------------- setores e etiquetas

  /** Devolve a mensagem de erro, ou null quando adicionou. */
  adicionarSetor(nome: string, cor: Cor): string | null {
    if (!nome.trim()) return 'Informe o nome do setor.';
    if (this.setores().some((s) => s.nome.toLowerCase() === nome.trim().toLowerCase())) return 'Já existe um setor com esse nome.';
    if (this.cheio('setores', this.setores().length)) return this.textoLimite('setores');
    this.setores.update((l) => [...l, { id: novoId(), nome: nome.trim(), cor }]);
    return null;
  }

  renomearSetor(id: string, nome: string): void {
    const antigo = this.setores().find((s) => s.id === id)?.nome;
    if (!antigo || !nome.trim()) return;
    this.setores.update((l) => l.map((s) => (s.id === id ? { ...s, nome: nome.trim() } : s)));
    this.equipe.update((l) => l.map((a) => ({ ...a, setores: a.setores.map((s) => (s === antigo ? nome.trim() : s)) })));
  }

  removerSetor(id: string): void {
    const nome = this.setores().find((s) => s.id === id)?.nome;
    this.setores.update((l) => l.filter((s) => s.id !== id));
    this.equipe.update((l) => l.map((a) => ({ ...a, setores: a.setores.filter((s) => s !== nome) })));
  }

  /** Devolve a mensagem de erro, ou null quando adicionou. */
  adicionarEtiqueta(nome: string, cor: Cor): string | null {
    if (!nome.trim()) return 'Informe o nome da etiqueta.';
    if (this.etiquetas().some((e) => e.nome.toLowerCase() === nome.trim().toLowerCase())) return 'Já existe uma etiqueta com esse nome.';
    if (this.cheio('etiquetas', this.etiquetas().length)) return this.textoLimite('etiquetas');
    this.etiquetas.update((l) => [...l, { id: novoId(), nome: nome.trim(), cor }]);
    return null;
  }

  removerEtiqueta(id: string): void {
    this.etiquetas.update((l) => l.filter((e) => e.id !== id));
  }

  // -------------------------------------------------------------- equipe

  /** Pessoas ativas contam no limite do contrato (convites pendentes também). */
  readonly acessosEmUso = computed(() => this.equipe().filter((a) => a.ativo).length);
  readonly limiteAtingido = computed(() => this.acessosEmUso() >= this.contrato().limite);

  /** Retorna false quando o limite do contrato já foi atingido. */
  convidar(nome: string, email: string, papel: Papel, setores: string[]): boolean {
    if (this.limiteAtingido()) return false;
    if (papel === 'supervisor' && !this.tem('supervisor')) return false;
    this.equipe.update((l) => [
      ...l,
      { id: novoId(), nome: nome.trim(), email: email.trim(), papel, setores, ativo: true, online: false, convitePendente: true },
    ]);
    return true;
  }

  autorizarSuporte(horas: number, por: string): void {
    const ate = new Date(Date.now() + horas * 3_600_000);
    const dias = horas / 24;
    const quando = horas >= 24 ? `${dias} ${dias === 1 ? 'dia' : 'dias'}` : `${horas} ${horas === 1 ? 'hora' : 'horas'}`;
    this.suporte.update((s) => ({
      ate,
      historico: [{ em: new Date(), texto: `${por} autorizou o suporte MoonDesk por ${quando}` }, ...s.historico],
    }));
  }

  revogarSuporte(por: string): void {
    this.suporte.update((s) => ({
      ate: null,
      historico: [{ em: new Date(), texto: `${por} encerrou o acesso do suporte MoonDesk` }, ...s.historico],
    }));
  }

  atualizarAtendente(id: string, mudanca: Partial<Atendente>): void {
    this.equipe.update((l) => l.map((a) => (a.id === id ? { ...a, ...mudanca } : a)));
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/compartilhado/config.store.ts'
mkdir -p "$BACKUP/apps/painel/src/app/compartilhado" "apps/painel/src/app/compartilhado"; cp 'apps/painel/src/app/compartilhado/chamados.store.ts' "$BACKUP/apps/painel/src/app/compartilhado/chamados.store.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/compartilhado/chamados.store.ts' <<'__MOONDESK_FIM__'
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { AuthService } from './auth.service';
import { ConfigStore, novoId } from './config.store';
import { Aba, Anexo, Atalho, Chamado, Contato, Mensagem, OrigemSla, Prioridade, Usuario } from './models';
import { calcularSla } from './sla';
import { SomService } from './som.service';

const MIN = 60_000;

function lerPreferencia(chave: string, padrao: boolean): boolean {
  try {
    const v = localStorage.getItem(chave);
    return v === null ? padrao : v === '1';
  } catch {
    return padrao;
  }
}

/** "hoje 15:30", "amanhã 09:00" ou "30/11 09:00" */
export function dataCurta(d: Date): string {
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const alvo = new Date(d);
  alvo.setHours(0, 0, 0, 0);
  const dias = Math.round((alvo.getTime() - hoje.getTime()) / 86_400_000);
  if (dias === 0) return `hoje ${hora}`;
  if (dias === 1) return `amanhã ${hora}`;
  return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hora}`;
}

function minutosDepois(m: number): Date {
  return new Date(Date.now() + m * MIN);
}

/**
 * Estado do painel. Começa vazio até ligar na API;
 * depois as ações viram chamadas à API e o Socket.io alimenta os signals.
 */
function telaEstreita(): boolean {
  try {
    return window.matchMedia('(max-width: 1200px)').matches;
  } catch {
    return false;
  }
}

@Injectable({ providedIn: 'root' })
export class ChamadosStore {
  private readonly som = inject(SomService);
  private readonly config = inject(ConfigStore);

  private readonly auth = inject(AuthService);

  /** Quem está logado (id real do perfil no banco). */
  get eu(): Usuario {
    const p = this.auth.perfil();
    return { id: p?.id ?? '', nome: p?.nome.split(' ')[0] ?? 'Você' };
  }

  /** Nome de quem está logado como aparece na equipe (o mesmo usado em transferências e no supervisor). */
  private get euNomeEquipe(): string {
    const p = this.auth.perfil();
    return this.config.equipe().find((a) => a.id === p?.id)?.nome ?? p?.nome ?? 'Você';
  }

  readonly agora = signal(Date.now());
  readonly chamados = signal<Chamado[]>([]);
  readonly contatos = signal<Contato[]>(contatosUnicos(this.chamados()));
  readonly selecionadoId = signal<string | null>(null);
  readonly aba = signal<Aba>('meus');
  readonly busca = signal('');
  readonly aviso = signal<string | null>(null);

  /** Coluna "Painel do cliente" ao lado do chat (preferência salva). */
  // Em telas até 1200px o painel do cliente é uma gaveta por cima do chat: começa fechado
  readonly painelCliente = signal<boolean>(
    !telaEstreita() && lerPreferencia('moondesk:painel-cliente', true),
  );

  /** Atalhos que este atendente pode usar: da empresa, dos setores dele e os pessoais. */
  readonly atalhos = computed(() => {
    const meusSetores = this.config.equipe().find((a) => a.id === this.eu.id)?.setores ?? [];
    return this.config
      .atalhosVisiveis()
      .filter((a) => a.escopo !== 'setor' || (a.setor !== undefined && meusSetores.includes(a.setor)));
  });

  private readonly ativos = computed(() => this.chamados().filter((c) => c.status !== 'resolvido'));

  readonly meus = computed(() =>
    this.filtrar(
      this.chamados().filter(
        (c) => c.atendenteId === this.eu.id && (c.status === 'em_atendimento' || c.status === 'aguardando_cliente'),
      ),
    ).sort((a, b) => Number(!!b.lembrete?.disparado) - Number(!!a.lembrete?.disparado)),
  );

  /** Fila ordenada pela fase da lua: quem está mais perto de estourar vem primeiro. */
  readonly fila = computed(() => {
    const agora = this.agora();
    return this.filtrar(this.chamados().filter((c) => c.status === 'fila')).sort(
      (a, b) => calcularSla(b, agora).pct - calcularSla(a, agora).pct,
    );
  });

  /** Supervisor e gestor podem agir em qualquer chamado. */
  readonly souSupervisor = computed(() => this.auth.pode().supervisor);

  /**
   * Aba "Todos": supervisor/gestor veem tudo; o atendente vê os chamados
   * dos setores dele (e os que estão com ele).
   */
  readonly todos = computed(() => {
    if (this.souSupervisor()) return this.filtrar(this.chamados());
    const eu = this.eu.id;
    const meusSetores = this.config.equipe().find((a) => a.id === eu)?.setores ?? [];
    return this.filtrar(this.chamados().filter((c) => c.atendenteId === eu || meusSetores.includes(c.setor)));
  });

  /** Pode transferir, etiquetar e mudar prioridade: é dele, está na fila, ou é supervisor. */
  podeMexer(c: Chamado): boolean {
    if (c.status === 'resolvido') return false;
    return this.souSupervisor() || c.status === 'fila' || c.atendenteId === this.eu.id;
  }

  readonly listaAtual = computed(() => {
    const listas: Record<Aba, Chamado[]> = { meus: this.meus(), fila: this.fila(), todos: this.todos() };
    return listas[this.aba()];
  });

  readonly selecionado = computed(() => this.chamados().find((c) => c.id === this.selecionadoId()) ?? null);

  /** Resumo para a área central quando nenhum chamado está aberto. */
  readonly resumo = computed(() => {
    const agora = this.agora();
    const meus = this.meus();
    const aguardando = meus.filter((c) => c.status === 'aguardando_cliente').length;
    const proximo = this.fila()[0] ?? null;
    const urgentes = [...meus, ...this.fila()].filter((c) => {
      const f = calcularSla(c, agora).fase;
      return f === 'crescente' || f === 'nova';
    }).length;
    return {
      meus: meus.length - aguardando,
      aguardando,
      fila: this.fila().length,
      urgentes,
      proximo,
      proximoSla: proximo ? calcularSla(proximo, agora) : null,
    };
  });

  readonly indicadores = computed(() => {
    const agora = this.agora();
    const ativos = this.ativos();
    const estourados = ativos.filter((c) => calcularSla(c, agora).fase === 'nova').length;
    return {
      slaPct: ativos.length ? Math.round((1 - estourados / ativos.length) * 100) : 100,
      naFila: this.chamados().filter((c) => c.status === 'fila').length,
      estourados,
    };
  });

  constructor() {
    setInterval(() => this.agora.set(Date.now()), 15_000);
    setInterval(() => this.verificarHorarios(), 5_000);
    this.selecionadoId.set(this.meus()[0]?.id ?? null);

    // Trocou de usuário (saiu, ou entrou outra pessoa): limpa tudo o que era do anterior
    let anterior: string | null | undefined;
    effect(() => {
      const atual = this.auth.perfil()?.id ?? null;
      untracked(() => {
        if (anterior !== undefined && anterior !== atual) this.limpar();
        anterior = atual;
      });
    });

    // Mudou o SLA de uma etiqueta ou a política de SLA: vale para os chamados abertos
    effect(() => {
      this.config.etiquetas();
      this.config.politicas();
      untracked(() => this.recalcularAbertos());
    });
  }

  /** Esvazia chamados, contatos e seleção (usado ao trocar de usuário). */
  limpar(): void {
    this.chamados.set([]);
    this.contatos.set([]);
    this.selecionadoId.set(null);
    this.aba.set('meus');
    this.busca.set('');
    this.aviso.set(null);
  }

  // ----------------------------------------------------------- chamados

  selecionar(id: string): void {
    this.selecionadoId.set(id);
    this.atualizar(id, (c) => ({ ...c, naoLidas: 0 }));
  }

  assumir(id: string): void {
    this.atualizar(id, (c) => {
      // Supervisor assumindo o chamado de outra pessoa: fica registrado numa nota
      const deOutro = c.atendenteId && c.atendenteId !== this.eu.id;
      const notas = deOutro
        ? [...c.notas, { id: novoId(), autorNome: this.eu.nome, texto: `Assumiu o chamado (estava com ${c.atendenteNome}).`, criadaEm: new Date() }]
        : c.notas;
      return { ...c, status: 'em_atendimento', atendenteId: this.eu.id, atendenteNome: this.euNomeEquipe, notas };
    });
    this.aba.set('meus');
    this.selecionar(id);
  }

  pegarProximo(): void {
    const proximo = this.fila()[0];
    if (proximo) this.assumir(proximo.id);
  }

  alternarAguardando(id: string): void {
    const c = this.buscar(id);
    if (!c) return;
    if (c.status === 'aguardando_cliente') {
      this.retomar(id);
      return;
    }
    this.atualizar(id, (x) => ({ ...x, status: 'aguardando_cliente', pausadoEm: new Date() }));
  }

  receberMensagem(id: string, texto: string): void {
    const c = this.buscar(id);
    if (!c) return;
    if (c.status === 'aguardando_cliente') this.retomar(id);

    const msg: Mensagem = { id: novoId(), autor: 'contato', texto, criadaEm: new Date() };
    const aberto = this.selecionadoId() === id;
    this.atualizar(id, (x) => ({
      ...x,
      status: x.status === 'resolvido' ? 'fila' : x.status,
      mensagens: [...x.mensagens, msg],
      naoLidas: aberto ? 0 : x.naoLidas + 1,
    }));

    this.som.tocar('mensagem');
    this.avisar(`${c.contato.nome.split(' ')[0]} respondeu. O SLA voltou a contar.`);
  }

  enviar(id: string, texto: string, anexo?: Anexo): void {
    const msg: Mensagem = { id: novoId(), autor: 'atendente', autorNome: this.eu.nome, texto, anexo, criadaEm: new Date() };
    this.atualizar(id, (c) => ({ ...c, mensagens: [...c.mensagens, msg] }));
  }

  adicionarNota(id: string, texto: string): void {
    this.atualizar(id, (c) => ({
      ...c,
      notas: [...c.notas, { id: novoId(), autorNome: this.eu.nome, texto, criadaEm: new Date() }],
    }));
  }

  resolver(id: string, motivo: string, comentario = ''): void {
    this.atualizar(id, (c) => ({
      ...c,
      status: 'resolvido',
      pausadoEm: null,
      lembrete: null,
      fechamento: { motivo, comentario: comentario.trim() || undefined, em: new Date(), porNome: this.eu.nome },
    }));
    this.selecionadoId.set(this.meus()[0]?.id ?? id);
    this.avisar('Chamado resolvido.');
  }

  // ------------------------------------------------ agendadas e lembretes

  agendar(id: string, texto: string, enviarEm: Date): void {
    this.atualizar(id, (c) => ({
      ...c,
      agendadas: [...(c.agendadas ?? []), { id: novoId(), texto, enviarEm }].sort(
        (a, b) => a.enviarEm.getTime() - b.enviarEm.getTime(),
      ),
    }));
    this.avisar(`Mensagem agendada para ${dataCurta(enviarEm)}.`);
  }

  cancelarAgendada(id: string, agendadaId: string): void {
    this.atualizar(id, (c) => ({ ...c, agendadas: (c.agendadas ?? []).filter((a) => a.id !== agendadaId) }));
  }

  definirLembrete(id: string, quando: Date, nota: string): void {
    this.atualizar(id, (c) => ({ ...c, lembrete: { quando, nota: nota.trim(), disparado: false } }));
    this.avisar(`Lembrete marcado para ${dataCurta(quando)}.`);
  }

  removerLembrete(id: string): void {
    this.atualizar(id, (c) => ({ ...c, lembrete: null }));
  }

  /** Envia as mensagens agendadas e dispara os lembretes que chegaram na hora. */
  private verificarHorarios(): void {
    const agora = Date.now();
    for (const c of this.chamados()) {
      const vencidas = (c.agendadas ?? []).filter((a) => a.enviarEm.getTime() <= agora);
      if (vencidas.length) {
        this.atualizar(c.id, (x) => ({
          ...x,
          agendadas: (x.agendadas ?? []).filter((a) => a.enviarEm.getTime() > agora),
          mensagens: [
            ...x.mensagens,
            ...vencidas.map((a) => ({
              id: novoId(),
              autor: 'atendente' as const,
              autorNome: this.eu.nome,
              texto: a.texto,
              criadaEm: new Date(),
            })),
          ],
        }));
        this.avisar(`Mensagem agendada enviada para ${c.contato.nome.split(' ')[0]}.`);
      }

      if (c.lembrete && !c.lembrete.disparado && c.lembrete.quando.getTime() <= agora) {
        this.atualizar(c.id, (x) => (x.lembrete ? { ...x, lembrete: { ...x.lembrete, disparado: true } } : x));
        this.som.tocar('alerta');
        this.avisar(`Lembrete: retornar para ${c.contato.nome.split(' ')[0]}${c.lembrete.nota ? ' · ' + c.lembrete.nota : ''}`);
      }
    }
  }

  alternarPainelCliente(): void {
    const novo = !this.painelCliente();
    this.painelCliente.set(novo);
    try {
      localStorage.setItem('moondesk:painel-cliente', novo ? '1' : '0');
    } catch {
      /* sem localStorage */
    }
  }

  /** Passa o chamado para outro atendente, ou devolve para a fila de um setor. */
  transferir(id: string, setor: string, atendenteId: string | null, nota: string): void {
    const destino = atendenteId ? this.config.equipe().find((a) => a.id === atendenteId) : undefined;
    const para = destino ? destino.nome : `fila de ${setor}`;
    const texto = `Transferido para ${para}.${nota.trim() ? ' ' + nota.trim() : ''}`;

    this.atualizar(id, (c) => ({
      ...c,
      setor,
      status: destino ? (c.status === 'aguardando_cliente' ? c.status : 'em_atendimento') : 'fila',
      atendenteId: destino?.id ?? null,
      atendenteNome: destino?.nome ?? null,
      notas: [...c.notas, { id: novoId(), autorNome: this.eu.nome, texto, criadaEm: new Date() }],
    }));
    this.selecionadoId.set(this.meus()[0]?.id ?? null);
    this.avisar(`Chamado transferido para ${para}.`);
  }

  /** Muda a prioridade e recalcula o prazo. Com SLA especial, vale o mais apertado dos dois. */
  definirPrioridade(id: string, prioridade: Prioridade): void {
    this.atualizar(id, (c) => this.comPrazo({ ...c, prioridade }));
  }

  /**
   * SLA especial de um chamado: o do próprio contato vale mais; senão, o mais
   * apertado entre as etiquetas do contato e as etiquetas do chamado.
   */
  private slaDoChamado(contato: Contato, etiquetasChamado: string[]): OrigemSla | null {
    const doContato = this.config.slaDoContato(contato);
    if (doContato?.origem === 'contato') return doContato;
    const candidatos: OrigemSla[] = doContato ? [doContato] : [];
    for (const id of this.config.tem('slaEtiqueta') ? etiquetasChamado : []) {
      const e = this.config.etiqueta(id);
      if (e?.sla) candidatos.push({ ...e.sla, origem: 'etiqueta', rotulo: e.nome });
    }
    candidatos.sort((a, b) => a.resolucaoMin - b.resolucaoMin);
    return candidatos[0] ?? null;
  }

  /** Recalcula SLA especial e prazo de um chamado aberto (prioridade, contato e etiquetas atuais). */
  private comPrazo(c: Chamado): Chamado {
    if (c.status === 'resolvido') return c;
    const especial = this.slaDoChamado(c.contato, c.etiquetas);
    const minutos = Math.min(this.config.politicaDe(c.prioridade).resolucaoMin, especial?.resolucaoMin ?? Infinity);
    const prazo = new Date(c.slaInicio.getTime() + minutos * MIN);
    const igual = prazo.getTime() === c.prazoResolucao.getTime() && JSON.stringify(especial) === JSON.stringify(c.slaEspecial ?? null);
    return igual ? c : { ...c, slaEspecial: especial, prazoResolucao: prazo };
  }

  /** Recalcula todos os chamados abertos (ex.: mudou o SLA de uma etiqueta ou a política). */
  private recalcularAbertos(): void {
    this.chamados.update((l) => {
      const nova = l.map((c) => this.comPrazo(c));
      return nova.some((c, i) => c !== l[i]) ? nova : l;
    });
  }

  /** Prazo de um chamado novo: o mais apertado entre a prioridade e o SLA especial do cliente/etiqueta. */
  private prazoInicial(contato: Contato, prioridade: Prioridade): { minutos: number; slaEspecial: OrigemSla | null } {
    const especial = this.slaDoChamado(contato, []);
    const minutos = Math.min(this.config.politicaDe(prioridade).resolucaoMin, especial?.resolucaoMin ?? Infinity);
    return { minutos, slaEspecial: especial };
  }

  alternarEtiqueta(id: string, etiquetaId: string): void {
    this.atualizar(id, (c) =>
      this.comPrazo({
        ...c,
        etiquetas: c.etiquetas.includes(etiquetaId) ? c.etiquetas.filter((e) => e !== etiquetaId) : [...c.etiquetas, etiquetaId],
      }),
    );
  }

  // ----------------------------------------------------------- contatos

  /** false = o plano não deixa salvar mais contatos (o aviso explica). */
  adicionarContato(dados: Omit<Contato, 'id'>, iniciarConversa: boolean): boolean {
    if (this.config.cheio('contatos', this.contatos().length)) {
      this.avisar(this.config.textoLimite('contatos'));
      return false;
    }
    const contato: Contato = { id: novoId(), criadoEm: new Date(), etiquetas: [], ...dados };
    this.contatos.update((l) => [contato, ...l]);
    if (iniciarConversa) this.iniciarConversa(contato.id);
    else this.avisar(`${contato.nome} foi adicionado aos contatos.`);
    return true;
  }

  atualizarContato(contato: Contato): void {
    this.contatos.update((l) => l.map((c) => (c.id === contato.id ? contato : c)));
    // O SLA especial do contato (ou das etiquetas dele) vale também para o chamado que já está aberto
    this.chamados.update((l) => l.map((c) => (c.contato.id === contato.id ? this.comPrazo({ ...c, contato }) : c)));
    this.avisar('Contato atualizado.');
  }

  chamadosDoContato(contatoId: string): Chamado[] {
    return this.chamados()
      .filter((c) => c.contato.id === contatoId)
      .sort((a, b) => b.protocolo - a.protocolo);
  }

  iniciarConversa(contatoId: string): void {
    const contato = this.contatos().find((c) => c.id === contatoId);
    if (!contato) return;
    const prazo = this.prazoInicial(contato, 'media');
    const chamado: Chamado = {
      id: novoId(),
      protocolo: this.proximoProtocolo(),
      contato,
      assunto: 'Conversa iniciada pela empresa',
      setor: 'Suporte',
      prioridade: 'media',
      etiquetas: [],
      status: 'em_atendimento',
      atendenteId: this.eu.id,
      atendenteNome: this.euNomeEquipe,
      slaInicio: new Date(),
      prazoResolucao: minutosDepois(prazo.minutos),
      slaEspecial: prazo.slaEspecial,
      pausadoEm: null,
      mensagens: [
        {
          id: novoId(),
          autor: 'sistema',
          texto: 'Conversa iniciada. A primeira mensagem precisa ser um modelo aprovado do WhatsApp.',
          criadaEm: new Date(),
        },
      ],
      notas: [],
      naoLidas: 0,
    };
    this.chamados.update((l) => [chamado, ...l]);
    this.aba.set('meus');
    this.selecionar(chamado.id);
  }

  // ----------------------------------------------------- atalhos/rastreio

  codigoRastreio(c: Chamado): string {
    return `MD${c.protocolo}`;
  }

  linkRastreio(c: Chamado): string {
    return `${location.origin}/r/${this.codigoRastreio(c)}`;
  }

  buscarPorCodigo(codigo: string): Chamado | undefined {
    return this.chamados().find((c) => this.codigoRastreio(c).toLowerCase() === codigo.toLowerCase());
  }

  renderizarAtalho(a: Atalho, c: Chamado): string {
    const hora = new Date().getHours();
    const valores: Record<string, string> = {
      saudacao: hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite',
      cliente_nome: c.contato.nome.split(' ')[0],
      atendente: this.eu.nome,
      empresa: this.config.empresa(),
      protocolo: String(c.protocolo),
      link_rastreio: this.linkRastreio(c),
    };
    return a.conteudo.replace(/\{(\w+)\}/g, (trecho, chave: string) => valores[chave] ?? trecho);
  }

  avisar(texto: string): void {
    this.aviso.set(texto);
    clearTimeout(this.avisoTimer);
    this.avisoTimer = setTimeout(() => this.aviso.set(null), 4_500);
  }

  // ----------------------------------------------------------- internos

  private avisoTimer: ReturnType<typeof setTimeout> | undefined;

  private retomar(id: string): void {
    this.atualizar(id, (c) => {
      if (!c.pausadoEm) return { ...c, status: 'em_atendimento' };
      const pausa = Date.now() - c.pausadoEm.getTime();
      return {
        ...c,
        status: 'em_atendimento',
        pausadoEm: null,
        slaInicio: new Date(c.slaInicio.getTime() + pausa),
        prazoResolucao: new Date(c.prazoResolucao.getTime() + pausa),
      };
    });
  }

  /**
   * Simula um cliente mandando mensagem (até ligarmos o WhatsApp).
   * Com um contato existente: se ele tem chamado aberto, a mensagem cai nele; senão abre um novo.
   */
  simularCliente(nome?: string, texto?: string, existente?: Contato): void {
    if (existente) {
      texto ??= 'Oi, preciso de ajuda de novo.';
      const aberto = this.chamadosDoContato(existente.id).find((c) => c.status !== 'resolvido');
      if (aberto) {
        this.receberMensagem(aberto.id, texto);
        return;
      }
    }
    const exemplos = [
      ['Gabriel Nunes', 'Vocês abrem amanhã? Preciso retirar um pedido.'],
      ['Aline Ferraz', 'Quero saber o prazo de entrega para o CEP 09750-000.'],
      ['Thiago Moura', 'A nota fiscal do meu pedido não chegou no e-mail.'],
      ['Camila Duarte', 'Tem esse produto na cor preta?'],
    ];
    const [nomeEx, textoEx] = exemplos[Math.floor(Math.random() * exemplos.length)];
    nome ??= existente?.nome ?? nomeEx;
    texto ??= textoEx;

    const agora = new Date();
    const contato: Contato = existente ?? { id: novoId(), nome, telefone: '+5511900000000', etiquetas: [], criadoEm: agora };
    const prazo = this.prazoInicial(contato, 'media');
    const mensagens: Mensagem[] = [{ id: novoId(), autor: 'contato', texto, criadaEm: agora }];

    // Fora do horário: resposta automática
    const fechado = this.config.foraHorarioAtivo() && !this.config.estaAberto(agora);
    if (fechado) {
      mensagens.push({
        id: novoId(),
        autor: 'atendente',
        autorNome: 'Automático',
        texto: this.config.renderizarForaHorario(agora),
        criadaEm: new Date(agora.getTime() + 1000),
      });
    }

    const chamado: Chamado = {
      id: novoId(),
      protocolo: this.proximoProtocolo(),
      contato,
      assunto: texto,
      setor: 'Suporte',
      prioridade: 'media',
      etiquetas: [],
      status: 'fila',
      atendenteId: null,
      atendenteNome: null,
      slaInicio: agora,
      prazoResolucao: minutosDepois(prazo.minutos),
      slaEspecial: prazo.slaEspecial,
      pausadoEm: null,
      mensagens,
      notas: [],
      naoLidas: 1,
    };
    if (!existente) this.contatos.update((l) => [contato, ...l]);
    this.chamados.update((l) => [...l, chamado]);
    this.som.tocar('mensagem');
    this.avisar(
      fechado
        ? `Novo chamado na fila: ${nome}. Fora do horário: a mensagem automática foi enviada.`
        : `Novo chamado na fila: ${nome}`,
    );
  }

  private proximoProtocolo(): number {
    // Começa em 1001 quando ainda não há chamados (Math.max() de lista vazia dá -Infinity)
    return Math.max(1000, ...this.chamados().map((c) => c.protocolo)) + 1;
  }

  private filtrar(lista: Chamado[]): Chamado[] {
    const q = this.busca().trim().toLowerCase().replace('#', '');
    if (!q) return lista;
    return lista.filter(
      (c) =>
        c.contato.nome.toLowerCase().includes(q) ||
        c.assunto.toLowerCase().includes(q) ||
        String(c.protocolo).includes(q),
    );
  }

  private buscar(id: string): Chamado | undefined {
    return this.chamados().find((c) => c.id === id);
  }

  private atualizar(id: string, fn: (c: Chamado) => Chamado): void {
    this.chamados.update((l) => l.map((c) => (c.id === id ? { ...fn(c), atualizadoEm: new Date() } : c)));
  }
}

// ------------------------------------------------------------------- exemplos

function contatosUnicos(chamados: Chamado[]): Contato[] {
  const mapa = new Map<string, Contato>();
  for (const c of chamados) mapa.set(c.contato.id, c.contato);
  return [...mapa.values()];
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/compartilhado/chamados.store.ts'
mkdir -p "$BACKUP/apps/painel/src/app/compartilhado" "apps/painel/src/app/compartilhado"; cp 'apps/painel/src/app/compartilhado/guards.ts' "$BACKUP/apps/painel/src/app/compartilhado/guards.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/compartilhado/guards.ts' <<'__MOONDESK_FIM__'
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, PapelEmpresa } from './auth.service';
import { ConfigStore } from './config.store';
import { Recurso } from './planos';

/** Painel: precisa estar logado e já ter trocado a senha inicial. */
export const painelGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();

  if (!auth.sessao() || !auth.perfil()) return router.createUrlTree(['/entrar']);
  if (auth.perfil()?.trocar_senha) return router.createUrlTree(['/primeiro-acesso']);
  return true;
};

/** Troca de senha: precisa estar logado. */
export const logadoGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();
  return auth.sessao() ? true : router.createUrlTree(['/entrar']);
};

/** Tela de login: quem já está logado vai direto para o painel. */
export const visitanteGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();
  return auth.sessao() && auth.perfil() ? router.createUrlTree(['/']) : true;
};

/** Painel da plataforma (/admin): só para a equipe MoonDesk. */
export const plataformaGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();

  const perfil = auth.perfil();
  if (!auth.sessao() || !perfil) return router.createUrlTree(['/entrar']);
  if (perfil.trocar_senha) return router.createUrlTree(['/primeiro-acesso']);
  return perfil.plataforma ? true : router.createUrlTree(['/']);
};

/** Telas só para alguns papéis da empresa. Ex.: canActivate: [painelGuard, papelGuard('admin', 'supervisor')] */
export function papelGuard(...papeis: PapelEmpresa[]): CanActivateFn {
  return async () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.aguardar();
    const papel = auth.papel();
    return papel && papeis.includes(papel) ? true : router.createUrlTree(['/']);
  };
}

/** Telas do /admin que só o Dono da plataforma abre (financeiro, configurações, equipe). */
export const plataformaDonoGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.aguardar();
  return auth.perfil()?.plataforma === 'dono' ? true : router.createUrlTree(['/admin']);
};

/** Telas que dependem do plano. Ex.: canActivate: [planoGuard('supervisor')] — sem o recurso, volta para o Atendimento. */
export function planoGuard(recurso: Recurso): CanActivateFn {
  return async () => {
    const config = inject(ConfigStore);
    const router = inject(Router);
    await inject(AuthService).aguardar();
    await config.aguardarEmpresa();
    return config.tem(recurso) ? true : router.createUrlTree(['/']);
  };
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/compartilhado/guards.ts'
mkdir -p "$BACKUP/apps/painel/src/app" "apps/painel/src/app"; cp 'apps/painel/src/app/app.routes.ts' "$BACKUP/apps/painel/src/app/app.routes.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/app.routes.ts' <<'__MOONDESK_FIM__'
import { Route } from '@angular/router';
import { logadoGuard, painelGuard, papelGuard, planoGuard, plataformaDonoGuard, plataformaGuard, visitanteGuard } from './compartilhado/guards';

export const appRoutes: Route[] = [
  {
    path: 'entrar',
    title: 'Entrar · MoonDesk',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./publico/entrar/entrar.component').then((m) => m.EntrarComponent),
  },
  {
    path: 'primeiro-acesso',
    title: 'Primeiro acesso · MoonDesk',
    canActivate: [logadoGuard],
    loadComponent: () => import('./publico/entrar/primeiro-acesso.component').then((m) => m.PrimeiroAcessoComponent),
  },
  {
    // Página pública de rastreio do cliente
    path: 'r/:codigo',
    title: 'Acompanhe seu chamado',
    loadComponent: () => import('./publico/rastreio/rastreio.component').then((m) => m.RastreioComponent),
  },
  {
    // Painel da plataforma (equipe MoonDesk)
    path: 'admin',
    canActivate: [plataformaGuard],
    loadComponent: () => import('./plataforma/estrutura/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      {
        path: '',
        title: 'Plataforma · MoonDesk',
        loadComponent: () => import('./plataforma/paginas/visao-geral.component').then((m) => m.VisaoGeralComponent),
      },
      {
        path: 'empresas',
        title: 'Empresas · MoonDesk',
        loadComponent: () => import('./plataforma/empresas/empresas.component').then((m) => m.EmpresasComponent),
      },
      {
        path: 'empresas/:id',
        title: 'Empresa · MoonDesk',
        loadComponent: () => import('./plataforma/empresas/empresa-detalhe.component').then((m) => m.EmpresaDetalheComponent),
      },
      {
        path: 'nova-empresa',
        title: 'Nova empresa · MoonDesk',
        loadComponent: () => import('./plataforma/empresas/nova-empresa.component').then((m) => m.NovaEmpresaComponent),
      },
      {
        path: 'planos',
        title: 'Planos · MoonDesk',
        loadComponent: () => import('./plataforma/paginas/planos.component').then((m) => m.PlanosComponent),
      },
      {
        path: 'financeiro',
        title: 'Financeiro · MoonDesk',
        canActivate: [plataformaDonoGuard],
        loadComponent: () => import('./plataforma/paginas/financeiro.component').then((m) => m.FinanceiroComponent),
      },
      {
        path: 'comunicados',
        title: 'Comunicados · MoonDesk',
        loadComponent: () => import('./plataforma/paginas/comunicados.component').then((m) => m.ComunicadosComponent),
      },
      {
        path: 'configuracoes',
        title: 'Configurações da plataforma · MoonDesk',
        canActivate: [plataformaDonoGuard],
        loadComponent: () =>
          import('./plataforma/paginas/configuracoes-plataforma.component').then((m) => m.ConfiguracoesPlataformaComponent),
      },
      {
        path: 'equipe',
        title: 'Equipe MoonDesk · MoonDesk',
        canActivate: [plataformaDonoGuard],
        loadComponent: () => import('./plataforma/paginas/equipe-plataforma.component').then((m) => m.EquipePlataformaComponent),
      },
      {
        path: 'registro',
        title: 'Registro · MoonDesk',
        loadComponent: () => import('./plataforma/paginas/registro.component').then((m) => m.RegistroComponent),
      },
    ],
  },
  {
    path: '',
    canActivate: [painelGuard],
    loadComponent: () => import('./empresa/estrutura/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: '',
        title: 'Atendimento · MoonDesk',
        loadComponent: () => import('./empresa/atendimento/painel.component').then((m) => m.PainelComponent),
      },
      {
        path: 'supervisor',
        title: 'Supervisor · MoonDesk',
        canActivate: [papelGuard('admin', 'supervisor'), planoGuard('supervisor')],
        loadComponent: () => import('./empresa/gestao/supervisor/supervisor.component').then((m) => m.SupervisorComponent),
      },
      {
        path: 'contatos',
        title: 'Contatos · MoonDesk',
        loadComponent: () => import('./empresa/contatos/contatos.component').then((m) => m.ContatosComponent),
      },
      {
        path: 'conta',
        title: 'Minha conta · MoonDesk',
        canActivate: [papelGuard('admin')],
        loadComponent: () => import('./empresa/gestao/conta/conta.component').then((m) => m.ContaComponent),
      },
      {
        path: 'desempenho',
        title: 'Meu desempenho · MoonDesk',
        loadComponent: () => import('./empresa/meu-espaco/desempenho.component').then((m) => m.DesempenhoComponent),
      },
      {
        path: 'configuracoes',
        title: 'Configurações · MoonDesk',
        canActivate: [papelGuard('admin', 'supervisor')],
        loadComponent: () => import('./empresa/gestao/configuracoes/configuracoes.component').then((m) => m.ConfiguracoesComponent),
      },
      {
        path: 'perfil',
        title: 'Meu perfil · MoonDesk',
        loadComponent: () => import('./empresa/meu-espaco/perfil.component').then((m) => m.PerfilComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/app.routes.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/estrutura" "apps/painel/src/app/plataforma/estrutura"; cp 'apps/painel/src/app/plataforma/estrutura/admin.dados.ts' "$BACKUP/apps/painel/src/app/plataforma/estrutura/admin.dados.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/estrutura/admin.dados.ts' <<'__MOONDESK_FIM__'
// Tipos, listas fixas e utilitários do painel da plataforma (/admin).

import { PlanoId, Recurso } from '../../compartilhado/planos';

export type Situacao = 'teste' | 'ativa' | 'suspensa' | 'cancelada';

export type Segmento =
  | 'varejo'
  | 'saude'
  | 'telerradiologia'
  | 'comunicacao'
  | 'servicos'
  | 'educacao'
  | 'tecnologia'
  | 'outro';

export interface Responsavel {
  nome: string;
  email: string;
  telefone: string;
}

export type PapelEquipe = 'admin' | 'supervisor' | 'atendente';

export const ROTULO_PAPEL_EQUIPE: Record<PapelEquipe, string> = {
  admin: 'Gestor',
  supervisor: 'Supervisor',
  atendente: 'Atendente',
};

/** Pessoa da equipe da empresa cliente (gestor, supervisor ou atendente). */
export interface MembroEquipe {
  id: string;
  nome: string;
  email: string;
  papel: PapelEquipe;
  ativo: boolean;
  convitePendente: boolean;
  criadoEm: string; // ISO
}

/** Frase pronta (atalho com "/"). A plataforma e o gestor/supervisor cadastram na mesma lista. */
export interface FraseEmpresa {
  id: string;
  comando: string; // sem a barra
  descricao: string;
  conteudo: string;
  criadaPor: 'plataforma' | 'empresa';
}

/**
 * Números do atendimento da empresa (últimos 30 dias).
 * Só contagens e tempos: a plataforma nunca recebe o conteúdo das conversas.
 */
export interface MetricasEmpresa {
  chamados: number;
  resolvidos: number;
  emAberto: number;
  primeiraRespostaMin: number | null;
  resolucaoMin: number | null;
  dentroDoSla: number | null; // %
  avaliacaoMedia: number | null; // 1 a 5
  porAtendente: { nome: string; chamados: number; resolvidos: number; primeiraRespostaMin: number | null }[];
  motivos: { motivo: string; quantidade: number }[];
  porDia: { dia: string; chamados: number }[]; // AAAA-MM-DD
}

export function metricasVazias(): MetricasEmpresa {
  return {
    chamados: 0,
    resolvidos: 0,
    emAberto: 0,
    primeiraRespostaMin: null,
    resolucaoMin: null,
    dentroDoSla: null,
    avaliacaoMedia: null,
    porAtendente: [],
    motivos: [],
    porDia: [],
  };
}

export const VARIAVEIS_FRASE = ['saudacao', 'cliente_nome', 'atendente', 'empresa', 'protocolo', 'link_rastreio'];

// ---------------------------------------------------------------------
// Financeiro (controle manual, sem gateway de pagamento)
// ---------------------------------------------------------------------

export interface Fatura {
  id: string;
  competencia: string; // AAAA-MM
  vencimento: string; // AAAA-MM-DD
  valor: number; // em reais
  pagaEm: string | null; // ISO
}

export type SituacaoFatura = 'paga' | 'aberta' | 'atrasada';

export function situacaoFatura(f: Fatura): SituacaoFatura {
  if (f.pagaEm) return 'paga';
  return diasAte(f.vencimento) < 0 ? 'atrasada' : 'aberta';
}

export const ROTULO_FATURA: Record<SituacaoFatura, string> = {
  paga: 'Paga',
  aberta: 'Em aberto',
  atrasada: 'Atrasada',
};

export function reais(v: number): string {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** "2026-11" → "nov/2026" */
export function mesBr(competencia: string): string {
  const [a, m] = competencia.split('-').map(Number);
  const nome = new Date(a, m - 1, 1).toLocaleString('pt-BR', { month: 'short' }).replace('.', '');
  return `${nome}/${a}`;
}

export function competenciaAtual(): string {
  return hojeIso().slice(0, 7);
}

/** Data de vencimento de uma competência ("2026-11", dia 10 → "2026-11-10"). */
export function vencimentoDe(competencia: string, dia: number): string {
  return `${competencia}-${String(Math.min(Math.max(dia, 1), 28)).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------
// Comunicados da plataforma para as empresas
// ---------------------------------------------------------------------

export type TipoComunicado = 'novidade' | 'manutencao' | 'importante';

export const ROTULO_COMUNICADO: Record<TipoComunicado, string> = {
  novidade: 'Novidade',
  manutencao: 'Manutenção',
  importante: 'Importante',
};

export interface Comunicado {
  id: string;
  tipo: TipoComunicado;
  titulo: string;
  texto: string;
  publico: 'gestores' | 'todos';
  empresas: 'todas' | string[]; // ids
  criadoEm: string; // ISO
  ate: string | null; // AAAA-MM-DD (some depois desse dia)
  encerrado: boolean;
  por: string;
}

export function comunicadoNoAr(c: Comunicado): boolean {
  return !c.encerrado && (!c.ate || diasAte(c.ate) >= 0);
}

// ---------------------------------------------------------------------
// Alertas da plataforma
// ---------------------------------------------------------------------

export interface Alerta {
  /** Chave estável: o mesmo alerta não aparece de novo no pop-up depois de visto. */
  chave: string;
  nivel: 'urgente' | 'aviso';
  empresaId: string;
  empresaNome: string;
  texto: string;
}

export interface Empresa {
  id: string;
  nomeFantasia: string;
  razaoSocial: string;
  cnpj: string; // só dígitos (ou documento fiscal, fora do Brasil)
  segmento: Segmento;
  pais: string;
  cep: string;
  estado: string;
  cidade: string;
  endereco: string;
  telefone: string;
  emailContato: string;
  responsavel: Responsavel;
  /** Plano do contrato: define recursos e limites (compartilhado/planos.ts). */
  plano: PlanoId;
  /** Recursos liberados avulsos, fora do plano. */
  recursosExtras: Recurso[];
  /** Acessos do plano + acessos extras comprados. */
  limiteAtendentes: number;
  atendentesAtivos: number;
  situacao: Situacao;
  inicio: string; // AAAA-MM-DD
  testeAte: string | null; // AAAA-MM-DD
  observacoes: string;
  conviteEnviadoEm: string | null; // ISO
  conviteAceito: boolean;
  chamadosMes: number;
  equipe: MembroEquipe[];
  frases: FraseEmpresa[];
  metricas: MetricasEmpresa;
  valorMensal: number; // em reais
  diaVencimento: number; // 1 a 28
  faturas: Fatura[];
}

export interface RegistroAcao {
  id: string;
  em: string; // ISO
  por: string;
  empresaId: string | null;
  empresaNome: string | null;
  acao: string;
}

export const ROTULO_SITUACAO: Record<Situacao, string> = {
  teste: 'Em teste',
  ativa: 'Ativa',
  suspensa: 'Suspensa',
  cancelada: 'Cancelada',
};

export interface ModeloSegmento {
  rotulo: string;
  setores: string[];
  atalhos: { comando: string; conteudo: string }[];
  motivos: string[];
}

/** O que cada segmento já traz configurado quando a empresa é criada. */
export const SEGMENTOS: Record<Segmento, ModeloSegmento> = {
  varejo: {
    rotulo: 'Varejo',
    setores: ['Vendas', 'Trocas e devoluções', 'Entregas'],
    atalhos: [
      { comando: '/prazo', conteudo: 'O prazo de entrega para o seu CEP é de até {dias} dias úteis.' },
      { comando: '/troca', conteudo: 'Você pode solicitar a troca em até 7 dias após o recebimento.' },
    ],
    motivos: ['Pedido resolvido', 'Troca aprovada', 'Dúvida respondida', 'Sem retorno do cliente'],
  },
  saude: {
    rotulo: 'Saúde',
    setores: ['Agendamento', 'Recepção', 'Resultados'],
    atalhos: [
      { comando: '/agendar', conteudo: 'Para agendar, me informe o nome completo e o convênio, por favor.' },
      { comando: '/preparo', conteudo: 'Vou te enviar as orientações de preparo do exame.' },
    ],
    motivos: ['Consulta agendada', 'Resultado enviado', 'Dúvida respondida', 'Sem retorno do cliente'],
  },
  telerradiologia: {
    rotulo: 'Telerradiologia',
    setores: ['Suporte', 'Laudos', 'Implantação'],
    atalhos: [
      { comando: '/envio', conteudo: 'Pode reenviar o exame pelo PACS? Assim que chegar, priorizamos o laudo.' },
      { comando: '/prazolaudo', conteudo: 'O prazo do laudo é de até {horas} horas após o recebimento do exame.' },
    ],
    motivos: ['Laudo liberado', 'Exame reenviado', 'Problema técnico resolvido', 'Sem retorno do cliente'],
  },
  comunicacao: {
    rotulo: 'Comunicação',
    setores: ['Atendimento', 'Comercial', 'Produção'],
    atalhos: [
      { comando: '/briefing', conteudo: 'Vou te enviar o formulário de briefing para começarmos.' },
      { comando: '/aprovacao', conteudo: 'A peça está pronta para aprovação. Pode conferir?' },
    ],
    motivos: ['Material aprovado', 'Orçamento enviado', 'Dúvida respondida', 'Sem retorno do cliente'],
  },
  servicos: {
    rotulo: 'Serviços',
    setores: ['Atendimento', 'Orçamentos', 'Agenda'],
    atalhos: [
      { comando: '/orcamento', conteudo: 'Para o orçamento, me conte um pouco mais sobre o que você precisa.' },
      { comando: '/visita', conteudo: 'Qual o melhor dia e horário para a visita técnica?' },
    ],
    motivos: ['Serviço agendado', 'Orçamento enviado', 'Dúvida respondida', 'Sem retorno do cliente'],
  },
  educacao: {
    rotulo: 'Educação',
    setores: ['Secretaria', 'Matrículas', 'Financeiro'],
    atalhos: [
      { comando: '/matricula', conteudo: 'As matrículas estão abertas! Vou te enviar a lista de documentos.' },
      { comando: '/boleto', conteudo: 'Vou gerar a segunda via do boleto para você.' },
    ],
    motivos: ['Matrícula realizada', 'Boleto enviado', 'Dúvida respondida', 'Sem retorno do cliente'],
  },
  tecnologia: {
    rotulo: 'Tecnologia',
    setores: ['Suporte N1', 'Suporte N2', 'Comercial'],
    atalhos: [
      { comando: '/acesso', conteudo: 'Consegue me enviar um print da tela com o erro?' },
      { comando: '/remoto', conteudo: 'Posso acessar sua máquina remotamente para verificar?' },
    ],
    motivos: ['Problema resolvido', 'Encaminhado ao N2', 'Dúvida respondida', 'Sem retorno do cliente'],
  },
  outro: {
    rotulo: 'Outro',
    setores: ['Atendimento'],
    atalhos: [{ comando: '/bomdia', conteudo: '{saudacao}, {cliente_nome}! Como posso ajudar?' }],
    motivos: ['Resolvido', 'Dúvida respondida', 'Sem retorno do cliente'],
  },
};

// ---------------------------------------------------------------------
// Configurações da plataforma e equipe MoonDesk
// ---------------------------------------------------------------------

export interface ConfigPlataforma {
  diasTeste: number;
  /** Plano usado no teste grátis de empresas novas. */
  planoTeste: PlanoId;
  limitePadrao: number;
  valorPadrao: number;
  diaVencimentoPadrao: number;
  alertaTesteDias: number; // avisa quando faltar isso ou menos
  alertaConviteDias: number; // convite parado há mais que isso
  suspenderAoVencer: boolean;
  segmentos: Record<Segmento, ModeloSegmento>;
}

export function configPadrao(): ConfigPlataforma {
  return {
    diasTeste: 14,
    planoTeste: 'crescente',
    limitePadrao: 5,
    valorPadrao: 0,
    diaVencimentoPadrao: 10,
    alertaTesteDias: 3,
    alertaConviteDias: 3,
    suspenderAoVencer: true,
    segmentos: structuredClone(SEGMENTOS),
  };
}

export type PapelPlataforma = 'dono' | 'suporte';

export const ROTULO_PAPEL_PLATAFORMA: Record<PapelPlataforma, string> = {
  dono: 'Dono',
  suporte: 'Suporte',
};

export interface MembroPlataforma {
  id: string;
  nome: string;
  email: string;
  papel: PapelPlataforma;
  ativo: boolean;
  convitePendente: boolean;
  criadoEm: string; // ISO
}

export const LISTA_SEGMENTOS = Object.entries(SEGMENTOS).map(([valor, m]) => ({
  valor: valor as Segmento,
  rotulo: m.rotulo,
}));

export const UFS: { sigla: string; nome: string }[] = [
  { sigla: 'AC', nome: 'Acre' },
  { sigla: 'AL', nome: 'Alagoas' },
  { sigla: 'AP', nome: 'Amapá' },
  { sigla: 'AM', nome: 'Amazonas' },
  { sigla: 'BA', nome: 'Bahia' },
  { sigla: 'CE', nome: 'Ceará' },
  { sigla: 'DF', nome: 'Distrito Federal' },
  { sigla: 'ES', nome: 'Espírito Santo' },
  { sigla: 'GO', nome: 'Goiás' },
  { sigla: 'MA', nome: 'Maranhão' },
  { sigla: 'MT', nome: 'Mato Grosso' },
  { sigla: 'MS', nome: 'Mato Grosso do Sul' },
  { sigla: 'MG', nome: 'Minas Gerais' },
  { sigla: 'PA', nome: 'Pará' },
  { sigla: 'PB', nome: 'Paraíba' },
  { sigla: 'PR', nome: 'Paraná' },
  { sigla: 'PE', nome: 'Pernambuco' },
  { sigla: 'PI', nome: 'Piauí' },
  { sigla: 'RJ', nome: 'Rio de Janeiro' },
  { sigla: 'RN', nome: 'Rio Grande do Norte' },
  { sigla: 'RS', nome: 'Rio Grande do Sul' },
  { sigla: 'RO', nome: 'Rondônia' },
  { sigla: 'RR', nome: 'Roraima' },
  { sigla: 'SC', nome: 'Santa Catarina' },
  { sigla: 'SP', nome: 'São Paulo' },
  { sigla: 'SE', nome: 'Sergipe' },
  { sigla: 'TO', nome: 'Tocantins' },
];

export const PAISES = ['Brasil', 'Argentina', 'Chile', 'Colômbia', 'México', 'Paraguai', 'Portugal', 'Uruguai', 'Outro'];

// ---------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------

export function soDigitos(v: string): string {
  return v.replace(/\D/g, '');
}

/** 12345678000195 → 12.345.678/0001-95 */
export function formatarCnpj(v: string): string {
  const d = soDigitos(v).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

/** Confere os dois dígitos verificadores do CNPJ. */
export function cnpjValido(v: string): boolean {
  const d = soDigitos(v);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const calc = (base: string): number => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = base.split('').reduce((s, n, i) => s + Number(n) * pesos[i], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = calc(d.slice(0, 12));
  const d2 = calc(d.slice(0, 12) + d1);
  return d.endsWith(`${d1}${d2}`);
}

/** 09710000 → 09710-000 */
export function formatarCep(v: string): string {
  return soDigitos(v).slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');
}

/** 11987654321 → (11) 98765-4321 */
export function formatarTelefone(v: string): string {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 10) return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
}

export function emailValido(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

/** 75 → "1h15", 8 → "8 min" */
export function duracao(min: number | null): string {
  if (min === null) return '—';
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
}

export function hojeIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function somarDias(iso: string, dias: number): string {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Dias inteiros de hoje até a data (negativo = já passou). */
export function diasAte(iso: string): number {
  const alvo = new Date(iso + 'T12:00:00').getTime();
  const hoje = new Date(hojeIso() + 'T12:00:00').getTime();
  return Math.round((alvo - hoje) / 86_400_000);
}

export function dataBr(iso: string | null): string {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

export function dataHoraBr(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

// ---------------------------------------------------------------------
// Consulta pública e gratuita (BrasilAPI) para preencher o formulário
// ---------------------------------------------------------------------

export interface DadosCnpj {
  razaoSocial: string;
  nomeFantasia: string;
  cep: string;
  estado: string;
  cidade: string;
  endereco: string;
  telefone: string;
  email: string;
}

/**
 * Busca o CNPJ na BrasilAPI.
 * - dados: achou
 * - 'nao-encontrado': a Receita não tem esse CNPJ (404)
 * - null: serviço lento ou fora do ar (vale tentar de novo)
 * Tenta duas vezes, com 8 segundos de limite cada.
 */
export async function consultarCnpj(cnpj: string): Promise<DadosCnpj | 'nao-encontrado' | null> {
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    try {
      const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${soDigitos(cnpj)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (r.status === 404 || r.status === 400) return 'nao-encontrado';
      if (!r.ok) continue;
      const j = (await r.json()) as Record<string, unknown>;
      const txt = (k: string): string => (typeof j[k] === 'string' ? (j[k] as string) : '');
      const endereco = [txt('descricao_tipo_de_logradouro'), txt('logradouro')].filter(Boolean).join(' ');
      const partes = [endereco, txt('numero'), txt('bairro')].filter(Boolean).join(', ');
      return {
        razaoSocial: txt('razao_social'),
        nomeFantasia: txt('nome_fantasia'),
        cep: formatarCep(String(j['cep'] ?? '')),
        estado: txt('uf'),
        cidade: capitalizar(txt('municipio')),
        endereco: capitalizar(partes),
        telefone: formatarTelefone(txt('ddd_telefone_1')),
        email: txt('email').toLowerCase(),
      };
    } catch {
      /* lento ou sem conexão: tenta mais uma vez */
    }
  }
  return null;
}

export interface DadosCep {
  estado: string;
  cidade: string;
  endereco: string;
}

/**
 * Busca cidade e estado pelo CEP. Tenta a BrasilAPI e, se ela estiver fora do ar, o ViaCEP.
 * Retorna 'nao-encontrado' quando o CEP não existe e null quando não deu para consultar.
 */
export async function consultarCep(cep: string): Promise<DadosCep | 'nao-encontrado' | null> {
  const d = soDigitos(cep);
  if (d.length !== 8) return 'nao-encontrado';

  try {
    // A BrasilAPI às vezes não tem CEPs mais novos: se não achar, tenta o ViaCEP.
    const r = await fetch(`https://brasilapi.com.br/api/cep/v1/${d}`);
    if (r.ok) {
      const j = (await r.json()) as Record<string, unknown>;
      const txt = (k: string): string => (typeof j[k] === 'string' ? (j[k] as string) : '');
      if (txt('state') && txt('city')) {
        return {
          estado: txt('state'),
          cidade: txt('city'),
          endereco: [txt('street'), txt('neighborhood')].filter(Boolean).join(', '),
        };
      }
    }
  } catch {
    /* tenta o ViaCEP */
  }

  try {
    const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
    if (!r.ok) return null;
    const j = (await r.json()) as Record<string, unknown>;
    if (j['erro']) return 'nao-encontrado';
    const txt = (k: string): string => (typeof j[k] === 'string' ? (j[k] as string) : '');
    return {
      estado: txt('uf'),
      cidade: txt('localidade'),
      endereco: [txt('logradouro'), txt('bairro')].filter(Boolean).join(', '),
    };
  } catch {
    return null;
  }
}

function capitalizar(v: string): string {
  return v
    .toLowerCase()
    .replace(/(^|\s)(\p{L})/gu, (_, esp: string, l: string) => esp + l.toUpperCase())
    .replace(/\b(De|Da|Do|Das|Dos|E)\b/g, (p) => p.toLowerCase());
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/estrutura/admin.dados.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/estrutura" "apps/painel/src/app/plataforma/estrutura"; cp 'apps/painel/src/app/plataforma/estrutura/admin.store.ts' "$BACKUP/apps/painel/src/app/plataforma/estrutura/admin.store.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/estrutura/admin.store.ts' <<'__MOONDESK_FIM__'
import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../compartilhado/auth.service';
import { novoId } from '../../compartilhado/config.store';
import { LISTA_PLANOS, PLANOS, PlanoId, ROTULO_RECURSO, Recurso } from '../../compartilhado/planos';
import {
  Alerta,
  Comunicado,
  Empresa,
  ConfigPlataforma,
  Fatura,
  MembroPlataforma,
  PapelPlataforma,
  ROTULO_PAPEL_PLATAFORMA,
  configPadrao,
  FraseEmpresa,
  MembroEquipe,
  PapelEquipe,
  RegistroAcao,
  ROTULO_PAPEL_EQUIPE,
  ROTULO_SITUACAO,
  Situacao,
  competenciaAtual,
  diasAte,
  emailValido,
  situacaoFatura,
  vencimentoDe,
  hojeIso,
  metricasVazias,
  somarDias,
} from './admin.dados';

export type NovaEmpresa = Omit<
  Empresa,
  | 'id'
  | 'atendentesAtivos'
  | 'situacao'
  | 'inicio'
  | 'testeAte'
  | 'conviteEnviadoEm'
  | 'conviteAceito'
  | 'chamadosMes'
  | 'equipe'
  | 'frases'
  | 'metricas'
  | 'faturas'
> & { comecarEmTeste: boolean };

const CHAVE_VISTOS = 'moondesk:alertas-vistos';

function lerVistos(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CHAVE_VISTOS) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Estado do painel da plataforma (equipe MoonDesk).
 * Por enquanto fica só no navegador; cada ação vira uma chamada à API /admin depois.
 * A plataforma NUNCA lê conversas das empresas — só dados de contrato e de uso.
 */
@Injectable({ providedIn: 'root' })
export class AdminStore {
  private readonly auth = inject(AuthService);

  readonly empresas = signal<Empresa[]>([]);
  readonly registro = signal<RegistroAcao[]>([]);
  readonly comunicados = signal<Comunicado[]>([]);
  readonly config = signal<ConfigPlataforma>(configPadrao());

  /** Equipe MoonDesk. Começa com quem está logado como Dono. */
  readonly equipePlataforma = signal<MembroPlataforma[]>([]);

  /** Dono faz tudo; Suporte vê e ajuda, mas não mexe em contrato, dinheiro, configurações nem equipe. */
  readonly souDono = computed(() => this.auth.perfil()?.plataforma === 'dono');
  readonly aviso = signal<string | null>(null);

  /** Alertas que o ADM já viu no pop-up (continuam no sino, mas não sobem de novo). */
  readonly vistos = signal<string[]>(lerVistos());

  constructor() {
    const p = this.auth.perfil();
    if (p) {
      this.equipePlataforma.set([
        {
          id: p.id,
          nome: p.nome,
          email: p.email,
          papel: p.plataforma === 'suporte' ? 'suporte' : 'dono',
          ativo: true,
          convitePendente: false,
          criadoEm: new Date().toISOString(),
        },
      ]);
    }
    this.rotinaDiaria();
    setInterval(() => this.rotinaDiaria(), 60_000);
  }
  private timerAviso: ReturnType<typeof setTimeout> | undefined;

  readonly indicadores = computed(() => {
    const lista = this.empresas();
    const ativas = lista.filter((e) => e.situacao === 'ativa');
    const emTeste = lista.filter((e) => e.situacao === 'teste');
    return {
      total: lista.length,
      ativas: ativas.length,
      emTeste: emTeste.length,
      suspensas: lista.filter((e) => e.situacao === 'suspensa').length,
      atendentes: lista.filter((e) => e.situacao !== 'cancelada').reduce((s, e) => s + e.atendentesAtivos, 0),
      chamadosMes: lista.reduce((s, e) => s + e.chamadosMes, 0),
      testesAcabando: emTeste.filter((e) => e.testeAte && diasAte(e.testeAte) <= 3),
      convitesPendentes: lista.filter((e) => e.situacao !== 'cancelada' && !e.conviteAceito),
      noLimite: lista.filter((e) => e.situacao !== 'cancelada' && e.atendentesAtivos >= e.limiteAtendentes),
      /** Empresas (sem as canceladas) e faturamento das ativas, por plano. */
      porPlano: LISTA_PLANOS.map((p) => {
        const doPlano = lista.filter((e) => e.situacao !== 'cancelada' && (e.plano ?? 'crescente') === p.id);
        return {
          plano: p,
          empresas: doPlano.length,
          faturamento: doPlano.filter((e) => e.situacao === 'ativa').reduce((s, e) => s + e.valorMensal, 0),
        };
      }),
    };
  });

  // ------------------------------------------------------------ alertas

  readonly alertas = computed<Alerta[]>(() => {
    const lista: Alerta[] = [];
    for (const e of this.empresas()) {
      if (e.situacao === 'cancelada') continue;
      const base = { empresaId: e.id, empresaNome: e.nomeFantasia };

      if (e.situacao === 'teste' && e.testeAte) {
        const d = diasAte(e.testeAte);
        if (d <= this.config().alertaTesteDias) {
          const quando = d <= 0 ? 'acaba hoje' : d === 1 ? 'acaba amanhã' : `acaba em ${d} dias`;
          lista.push({
            ...base,
            chave: `teste-${e.id}-${e.testeAte}-${d <= 0 ? 'hoje' : d === 1 ? 'amanha' : 'breve'}`,
            nivel: d <= 1 ? 'urgente' : 'aviso',
            texto: `O teste grátis ${quando}. Ative o contrato ou estenda o teste.`,
          });
        }
      }
      if (e.situacao === 'suspensa' && e.testeAte && diasAte(e.testeAte) < 0 && e.faturas.length === 0) {
        lista.push({
          ...base,
          chave: `teste-vencido-${e.id}-${e.testeAte}`,
          nivel: 'urgente',
          texto: 'O teste grátis acabou e a empresa foi suspensa automaticamente.',
        });
      }
      for (const f of e.faturas) {
        if (situacaoFatura(f) === 'atrasada') {
          lista.push({
            ...base,
            chave: `fatura-${f.id}`,
            nivel: 'urgente',
            texto: `Fatura de ${f.competencia.split('-').reverse().join('/')} atrasada desde ${f.vencimento.split('-').reverse().join('/')}.`,
          });
        }
      }
      if (e.atendentesAtivos >= e.limiteAtendentes) {
        lista.push({
          ...base,
          chave: `limite-${e.id}-${e.limiteAtendentes}`,
          nivel: 'aviso',
          texto: `Usando todos os ${e.limiteAtendentes} acessos. Boa hora para oferecer mais.`,
        });
      }
      const diasConvite = this.config().alertaConviteDias;
      if (!e.conviteAceito && e.conviteEnviadoEm && Date.now() - new Date(e.conviteEnviadoEm).getTime() > diasConvite * 86_400_000) {
        lista.push({
          ...base,
          chave: `convite-${e.id}-${e.conviteEnviadoEm}`,
          nivel: 'aviso',
          texto: `O gestor ainda não aceitou o convite enviado há mais de ${diasConvite} dias.`,
        });
      }
    }
    return lista.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === 'urgente' ? -1 : 1));
  });

  readonly alertasNovos = computed(() => {
    const vistos = new Set(this.vistos());
    return this.alertas().filter((a) => !vistos.has(a.chave));
  });

  marcarVistos(chaves: string[]): void {
    const todos = [...new Set([...this.vistos(), ...chaves])].slice(-500);
    this.vistos.set(todos);
    try {
      localStorage.setItem(CHAVE_VISTOS, JSON.stringify(todos));
    } catch {
      /* navegador sem localStorage */
    }
  }

  // ---------------------------------------------------------- financeiro

  readonly financeiro = computed(() => {
    const comp = competenciaAtual();
    const faturas = this.empresas().flatMap((e) => e.faturas.map((f) => ({ ...f, empresa: e })));
    const doMes = faturas.filter((f) => f.competencia === comp);
    const soma = (l: { valor: number }[]) => l.reduce((s, f) => s + f.valor, 0);
    return {
      mrr: soma(this.empresas().filter((e) => e.situacao === 'ativa').map((e) => ({ valor: e.valorMensal }))),
      recebidoMes: soma(doMes.filter((f) => f.pagaEm)),
      aReceberMes: soma(doMes.filter((f) => situacaoFatura(f) === 'aberta')),
      atrasado: soma(faturas.filter((f) => situacaoFatura(f) === 'atrasada')),
      faturas: faturas.sort((a, b) => b.vencimento.localeCompare(a.vencimento)),
    };
  });

  marcarPaga(empresaId: string, faturaId: string): void {
    const e = this.porId(empresaId);
    const f = e?.faturas.find((x) => x.id === faturaId);
    if (!e || !f) return;
    this.atualizar(empresaId, {
      faturas: e.faturas.map((x) => (x.id === faturaId ? { ...x, pagaEm: new Date().toISOString() } : x)),
    });
    this.registrar(e, `Marcou como paga a fatura de ${f.competencia.split('-').reverse().join('/')}`);
    this.avisar('Pagamento registrado.');
  }

  desfazerPagamento(empresaId: string, faturaId: string): void {
    const e = this.porId(empresaId);
    const f = e?.faturas.find((x) => x.id === faturaId);
    if (!e || !f) return;
    this.atualizar(empresaId, { faturas: e.faturas.map((x) => (x.id === faturaId ? { ...x, pagaEm: null } : x)) });
    this.registrar(e, `Desfez o pagamento da fatura de ${f.competencia.split('-').reverse().join('/')}`);
  }

  mudarCobranca(empresaId: string, valorMensal: number, diaVencimento: number): void {
    const e = this.porId(empresaId);
    if (!e || valorMensal < 0 || diaVencimento < 1 || diaVencimento > 28) return;
    // A fatura do mês que ainda não foi paga acompanha o novo valor e vencimento
    const comp = competenciaAtual();
    const faturas = e.faturas.map((f) =>
      f.competencia === comp && !f.pagaEm ? { ...f, valor: valorMensal, vencimento: vencimentoDe(comp, diaVencimento) } : f,
    );
    this.atualizar(empresaId, { valorMensal, diaVencimento, faturas });
    this.registrar(e, `Mudou a cobrança para ${valorMensal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} todo dia ${diaVencimento}`);
    this.avisar('Cobrança atualizada.');
    this.gerarFaturas();
  }

  // ---------------------------------------------------------- comunicados

  publicarComunicado(c: Omit<Comunicado, 'id' | 'criadoEm' | 'encerrado' | 'por'>): void {
    const novo: Comunicado = {
      ...c,
      id: novoId(),
      criadoEm: new Date().toISOString(),
      encerrado: false,
      por: this.auth.perfil()?.nome ?? 'Equipe MoonDesk',
    };
    this.comunicados.update((l) => [novo, ...l]);
    this.registrarGeral(`Publicou o comunicado "${novo.titulo}"`);
    this.avisar('Comunicado publicado.');
  }

  encerrarComunicado(id: string): void {
    const c = this.comunicados().find((x) => x.id === id);
    if (!c) return;
    this.comunicados.update((l) => l.map((x) => (x.id === id ? { ...x, encerrado: true } : x)));
    this.registrarGeral(`Encerrou o comunicado "${c.titulo}"`);
  }

  // ------------------------------------------------------ configurações

  salvarConfig(c: ConfigPlataforma): void {
    this.config.set(structuredClone(c));
    this.registrarGeral('Alterou as configurações da plataforma');
    this.avisar('Configurações salvas.');
  }

  restaurarModelos(): void {
    this.config.update((c) => ({ ...c, segmentos: configPadrao().segmentos }));
    this.registrarGeral('Restaurou os modelos de segmento originais');
    this.avisar('Modelos restaurados.');
  }

  // --------------------------------------------------------- equipe MoonDesk

  convidarPlataforma(dados: { nome: string; email: string; papel: PapelPlataforma }): string | null {
    const nome = dados.nome.trim();
    const email = dados.email.trim().toLowerCase();
    if (nome.length < 2) return 'Informe o nome.';
    if (!emailValido(email)) return 'Informe um e-mail válido.';
    if (this.equipePlataforma().some((m) => m.email === email)) return 'Esse e-mail já está na equipe.';
    const membro: MembroPlataforma = {
      id: novoId(),
      nome,
      email,
      papel: dados.papel,
      ativo: true,
      convitePendente: true,
      criadoEm: new Date().toISOString(),
    };
    this.equipePlataforma.update((l) => [...l, membro]);
    this.registrarGeral(`Convidou ${nome} para a equipe MoonDesk (${ROTULO_PAPEL_PLATAFORMA[dados.papel]})`);
    this.avisar(`Convite enviado para ${email}.`);
    return null;
  }

  mudarPapelPlataforma(id: string, papel: PapelPlataforma): void {
    const m = this.equipePlataforma().find((x) => x.id === id);
    if (!m || m.papel === papel) return;
    if (m.papel === 'dono' && this.donosAtivos() === 1) {
      this.avisar('A plataforma precisa de pelo menos um Dono ativo.');
      return;
    }
    this.equipePlataforma.update((l) => l.map((x) => (x.id === id ? { ...x, papel } : x)));
    this.registrarGeral(`Mudou ${m.nome} para ${ROTULO_PAPEL_PLATAFORMA[papel]}`);
  }

  alternarAtivoPlataforma(id: string): void {
    const m = this.equipePlataforma().find((x) => x.id === id);
    if (!m) return;
    if (m.ativo && m.papel === 'dono' && this.donosAtivos() === 1) {
      this.avisar('A plataforma precisa de pelo menos um Dono ativo.');
      return;
    }
    this.equipePlataforma.update((l) => l.map((x) => (x.id === id ? { ...x, ativo: !x.ativo } : x)));
    this.registrarGeral(`${m.ativo ? 'Desativou' : 'Reativou'} ${m.nome} na equipe MoonDesk`);
  }

  private donosAtivos(): number {
    return this.equipePlataforma().filter((m) => m.ativo && m.papel === 'dono').length;
  }

  // ------------------------------------------------------------ empresas

  porId(id: string): Empresa | undefined {
    return this.empresas().find((e) => e.id === id);
  }

  criar(dados: NovaEmpresa): string {
    const { comecarEmTeste, ...resto } = dados;
    const hoje = hojeIso();
    const agora = new Date().toISOString();
    const gestor: MembroEquipe = {
      id: novoId(),
      nome: resto.responsavel.nome,
      email: resto.responsavel.email,
      papel: 'admin',
      ativo: true,
      convitePendente: true,
      criadoEm: agora,
    };
    // A empresa já começa com as frases do segmento
    const frases: FraseEmpresa[] = this.config().segmentos[resto.segmento].atalhos.map((a) => ({
      id: novoId(),
      comando: a.comando.replace(/^\//, ''),
      descricao: '',
      conteudo: a.conteudo,
      criadaPor: 'plataforma',
    }));
    const empresa: Empresa = {
      ...resto,
      id: novoId(),
      atendentesAtivos: 1,
      situacao: comecarEmTeste ? 'teste' : 'ativa',
      inicio: hoje,
      testeAte: comecarEmTeste ? somarDias(hoje, this.config().diasTeste) : null,
      conviteEnviadoEm: new Date().toISOString(),
      conviteAceito: false,
      chamadosMes: 0,
      equipe: [gestor],
      frases,
      metricas: metricasVazias(),
      faturas: [],
    };
    this.empresas.update((l) => [empresa, ...l]);
    this.registrar(empresa, `Criou a empresa e enviou o convite para ${empresa.responsavel.email}`);
    this.gerarFaturas();
    this.avisar(`${empresa.nomeFantasia} criada. Convite enviado para ${empresa.responsavel.email}.`);
    return empresa.id;
  }

  mudarSituacao(id: string, situacao: Situacao, motivo = ''): void {
    const e = this.porId(id);
    if (!e || e.situacao === situacao) return;
    this.atualizar(id, {
      situacao,
      testeAte: situacao === 'teste' ? (e.testeAte ?? somarDias(hojeIso(), this.config().diasTeste)) : e.testeAte,
    });
    const texto = `Mudou a situação de ${ROTULO_SITUACAO[e.situacao]} para ${ROTULO_SITUACAO[situacao]}`;
    this.registrar(e, motivo.trim() ? `${texto} — ${motivo.trim()}` : texto);
    this.avisar(`${e.nomeFantasia}: ${ROTULO_SITUACAO[situacao].toLowerCase()}.`);
    this.gerarFaturas();
  }

  estenderTeste(id: string, dias: number): void {
    const e = this.porId(id);
    if (!e?.testeAte) return;
    const nova = somarDias(e.testeAte, dias);
    this.atualizar(id, { testeAte: nova });
    this.registrar(e, `Estendeu o teste em ${dias} dias`);
    this.avisar(`Teste de ${e.nomeFantasia} estendido em ${dias} dias.`);
  }

  mudarLimite(id: string, limite: number): void {
    const e = this.porId(id);
    if (!e || limite < 1 || limite === e.limiteAtendentes) return;
    if (limite < e.atendentesAtivos) {
      this.avisar(`A empresa já tem ${e.atendentesAtivos} atendentes ativos. Peça para desativar alguns antes.`);
      return;
    }
    this.atualizar(id, { limiteAtendentes: limite });
    this.registrar(e, `Mudou o limite de atendentes de ${e.limiteAtendentes} para ${limite}`);
    this.avisar('Limite atualizado.');
  }

  // ------------------------------------------------------------ planos

  /**
   * Troca o plano do contrato. Os acessos extras continuam; o valor mensal passa a ser o informado.
   * Não deixa descer para um plano com menos acessos que a equipe ativa.
   */
  trocarPlano(id: string, plano: PlanoId, valorMensal: number): boolean {
    const e = this.porId(id);
    if (!e) return false;
    const atual = PLANOS[e.plano ?? 'crescente'];
    const novo = PLANOS[plano];
    const extras = Math.max(0, e.limiteAtendentes - atual.limites.acessos);
    const limite = novo.limites.acessos + extras;
    if (e.atendentesAtivos > limite) {
      this.avisar(
        `${e.nomeFantasia} tem ${e.atendentesAtivos} acessos ativos e o ${novo.nome} permite ${limite}. Desative alguns antes de trocar.`,
      );
      return false;
    }
    if (novo.id === atual.id && valorMensal === e.valorMensal) return true;
    // A fatura do mês que ainda não foi paga acompanha o novo valor
    const comp = competenciaAtual();
    const faturas = e.faturas.map((f) => (f.competencia === comp && !f.pagaEm ? { ...f, valor: valorMensal } : f));
    this.atualizar(id, {
      plano,
      limiteAtendentes: limite,
      valorMensal,
      faturas,
      // Avulso que o novo plano já inclui deixa de ser avulso
      recursosExtras: (e.recursosExtras ?? []).filter((r) => !novo.recursos.includes(r)),
    });
    const valor = valorMensal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    this.registrar(
      e,
      novo.id === atual.id ? `Mudou o valor do ${novo.nome} para ${valor}` : `Trocou o plano de ${atual.nome} para ${novo.nome} (${valor})`,
    );
    this.avisar(`${e.nomeFantasia}: ${novo.nome}.`);
    this.gerarFaturas();
    return true;
  }

  /** Libera ou tira um recurso avulso, fora do plano. */
  alternarRecursoExtra(id: string, recurso: Recurso): void {
    const e = this.porId(id);
    if (!e || PLANOS[e.plano ?? 'crescente'].recursos.includes(recurso)) return;
    const atuais = e.recursosExtras ?? [];
    const tinha = atuais.includes(recurso);
    this.atualizar(id, { recursosExtras: tinha ? atuais.filter((r) => r !== recurso) : [...atuais, recurso] });
    this.registrar(e, `${tinha ? 'Tirou' : 'Liberou'} o avulso: ${ROTULO_RECURSO[recurso]}`);
  }

  reenviarConvite(id: string): void {
    const e = this.porId(id);
    if (!e) return;
    this.atualizar(id, { conviteEnviadoEm: new Date().toISOString() });
    this.registrar(e, `Reenviou o convite para ${e.responsavel.email}`);
    this.avisar(`Convite reenviado para ${e.responsavel.email}.`);
  }

  salvarDados(id: string, dados: Partial<Empresa>): void {
    const e = this.porId(id);
    if (!e) return;
    this.atualizar(id, dados);
    this.registrar(e, 'Editou os dados da empresa');
    this.avisar('Dados salvos.');
  }

  // ------------------------------------------------------------ equipe

  /** Convida alguém para a equipe da empresa. Retorna a mensagem de erro, ou null se deu certo. */
  adicionarMembro(empresaId: string, dados: { nome: string; email: string; papel: PapelEquipe }): string | null {
    const e = this.porId(empresaId);
    if (!e) return 'Empresa não encontrada.';
    const nome = dados.nome.trim();
    const email = dados.email.trim().toLowerCase();
    if (nome.length < 2) return 'Informe o nome.';
    if (!emailValido(email)) return 'Informe um e-mail válido.';
    if (e.equipe.some((m) => m.email === email)) return 'Esse e-mail já está na equipe.';
    if (e.atendentesAtivos >= e.limiteAtendentes) {
      return `A empresa já usa ${e.atendentesAtivos} de ${e.limiteAtendentes} acessos. Aumente o limite no Resumo.`;
    }
    if (dados.papel === 'supervisor' && !this.temSupervisor(e)) {
      return `O ${PLANOS[e.plano ?? 'crescente'].nome} não tem o papel de supervisor. Troque o plano ou libere o avulso.`;
    }

    const membro: MembroEquipe = {
      id: novoId(),
      nome,
      email,
      papel: dados.papel,
      ativo: true,
      convitePendente: true,
      criadoEm: new Date().toISOString(),
    };
    this.mudarEquipe(empresaId, [...e.equipe, membro]);
    this.registrar(e, `Convidou ${nome} (${ROTULO_PAPEL_EQUIPE[dados.papel]}) — ${email}`);
    this.avisar(`Convite enviado para ${email}.`);
    return null;
  }

  mudarPapelMembro(empresaId: string, membroId: string, papel: PapelEquipe): void {
    const e = this.porId(empresaId);
    const m = e?.equipe.find((x) => x.id === membroId);
    if (!e || !m || m.papel === papel) return;
    if (m.papel === 'admin' && this.gestoresAtivos(e) === 1) {
      this.avisar('A empresa precisa de pelo menos um gestor ativo.');
      return;
    }
    if (papel === 'supervisor' && !this.temSupervisor(e)) {
      this.avisar(`O ${PLANOS[e.plano ?? 'crescente'].nome} não tem o papel de supervisor.`);
      return;
    }
    this.mudarEquipe(empresaId, e.equipe.map((x) => (x.id === membroId ? { ...x, papel } : x)));
    this.registrar(e, `Mudou ${m.nome} de ${ROTULO_PAPEL_EQUIPE[m.papel]} para ${ROTULO_PAPEL_EQUIPE[papel]}`);
  }

  alternarMembroAtivo(empresaId: string, membroId: string): void {
    const e = this.porId(empresaId);
    const m = e?.equipe.find((x) => x.id === membroId);
    if (!e || !m) return;
    if (m.ativo && m.papel === 'admin' && this.gestoresAtivos(e) === 1) {
      this.avisar('A empresa precisa de pelo menos um gestor ativo.');
      return;
    }
    if (!m.ativo && e.atendentesAtivos >= e.limiteAtendentes) {
      this.avisar(`Limite de ${e.limiteAtendentes} acessos atingido. Aumente o limite no Resumo.`);
      return;
    }
    this.mudarEquipe(empresaId, e.equipe.map((x) => (x.id === membroId ? { ...x, ativo: !x.ativo } : x)));
    this.registrar(e, `${m.ativo ? 'Desativou' : 'Reativou'} ${m.nome}`);
    this.avisar(m.ativo ? `${m.nome} não entra mais no painel.` : `${m.nome} foi reativado.`);
  }

  reenviarConviteMembro(empresaId: string, membroId: string): void {
    const e = this.porId(empresaId);
    const m = e?.equipe.find((x) => x.id === membroId);
    if (!e || !m) return;
    this.registrar(e, `Reenviou o convite para ${m.email}`);
    this.avisar(`Convite reenviado para ${m.email}.`);
  }

  // ------------------------------------------------------------ frases

  /** Cria ou atualiza uma frase. Retorna a mensagem de erro, ou null se deu certo. */
  salvarFrase(empresaId: string, frase: FraseEmpresa): string | null {
    const e = this.porId(empresaId);
    if (!e) return 'Empresa não encontrada.';
    const comando = frase.comando.trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,30}$/.test(comando)) return 'O comando precisa ter de 2 a 30 letras, números, "-" ou "_".';
    if (!frase.conteudo.trim()) return 'Escreva a mensagem.';
    if (e.frases.some((f) => f.comando === comando && f.id !== frase.id)) return `Já existe a frase /${comando}.`;

    const nova: FraseEmpresa = { ...frase, comando, descricao: frase.descricao.trim(), conteudo: frase.conteudo.trim() };
    const existe = e.frases.some((f) => f.id === frase.id);
    this.atualizar(empresaId, {
      frases: existe ? e.frases.map((f) => (f.id === frase.id ? nova : f)) : [...e.frases, nova],
    });
    this.registrar(e, `${existe ? 'Editou' : 'Cadastrou'} a frase /${comando}`);
    this.avisar(`Frase /${comando} salva.`);
    return null;
  }

  removerFrase(empresaId: string, fraseId: string): void {
    const e = this.porId(empresaId);
    const f = e?.frases.find((x) => x.id === fraseId);
    if (!e || !f) return;
    this.atualizar(empresaId, { frases: e.frases.filter((x) => x.id !== fraseId) });
    this.registrar(e, `Removeu a frase /${f.comando}`);
    this.avisar(`Frase /${f.comando} removida.`);
  }

  avisar(texto: string): void {
    this.aviso.set(texto);
    clearTimeout(this.timerAviso);
    this.timerAviso = setTimeout(() => this.aviso.set(null), 3500);
  }

  /** Roda ao abrir e a cada minuto: suspende testes vencidos e gera as faturas do mês. */
  private rotinaDiaria(): void {
    for (const e of this.empresas()) {
      if (this.config().suspenderAoVencer && e.situacao === 'teste' && e.testeAte && diasAte(e.testeAte) < 0) {
        this.atualizar(e.id, { situacao: 'suspensa' });
        this.registrar(e, 'Suspendeu automaticamente: o teste grátis acabou', 'Sistema');
      }
    }
    this.gerarFaturas();
  }

  /** Cria a fatura do mês para cada empresa ativa com valor definido. */
  private gerarFaturas(): void {
    const comp = competenciaAtual();
    for (const e of this.empresas()) {
      if (e.situacao !== 'ativa' || e.valorMensal <= 0) continue;
      if (e.faturas.some((f) => f.competencia === comp)) continue;
      const fatura: Fatura = {
        id: novoId(),
        competencia: comp,
        vencimento: vencimentoDe(comp, e.diaVencimento),
        valor: e.valorMensal,
        pagaEm: null,
      };
      this.atualizar(e.id, { faturas: [fatura, ...e.faturas] });
    }
  }

  /** O plano (ou um avulso) libera o papel de supervisor. */
  private temSupervisor(e: Empresa): boolean {
    return PLANOS[e.plano ?? 'crescente'].recursos.includes('supervisor') || (e.recursosExtras ?? []).includes('supervisor');
  }

  private gestoresAtivos(e: Empresa): number {
    return e.equipe.filter((m) => m.ativo && m.papel === 'admin').length;
  }

  /** Atualiza a equipe e recalcula quantos acessos estão em uso. */
  private mudarEquipe(id: string, equipe: MembroEquipe[]): void {
    this.atualizar(id, { equipe, atendentesAtivos: equipe.filter((m) => m.ativo).length });
  }

  private atualizar(id: string, dados: Partial<Empresa>): void {
    this.empresas.update((l) => l.map((e) => (e.id === id ? { ...e, ...dados } : e)));
  }

  private registrarGeral(acao: string): void {
    const item: RegistroAcao = {
      id: novoId(),
      em: new Date().toISOString(),
      por: this.auth.perfil()?.nome ?? 'Equipe MoonDesk',
      empresaId: null,
      empresaNome: null,
      acao,
    };
    this.registro.update((l) => [item, ...l]);
  }

  private registrar(e: Empresa, acao: string, por?: string): void {
    const item: RegistroAcao = {
      id: novoId(),
      em: new Date().toISOString(),
      por: por ?? this.auth.perfil()?.nome ?? 'Equipe MoonDesk',
      empresaId: e.id,
      empresaNome: e.nomeFantasia,
      acao,
    };
    this.registro.update((l) => [item, ...l]);
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/estrutura/admin.store.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/estrutura" "apps/painel/src/app/plataforma/estrutura"; cp 'apps/painel/src/app/plataforma/estrutura/admin-shell.component.ts' "$BACKUP/apps/painel/src/app/plataforma/estrutura/admin-shell.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/estrutura/admin-shell.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../compartilhado/auth.service';
import { AdminSinoComponent } from './admin-alertas.component';
import { AdminStore } from './admin.store';

/**
 * Estrutura do painel da plataforma (/admin): menu próprio + página atual.
 * Os estilos de todo o /admin ficam aqui (ViewEncapsulation.None), para não
 * depender de mais um arquivo no styles.scss.
 */
@Component({
  selector: 'md-admin-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AdminSinoComponent],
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
        <a class="md-nav-btn" routerLink="/admin/planos" routerLinkActive="ativo" aria-label="Planos" title="Planos">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"></path>
          </svg>
        </a>
        @if (store.souDono()) {
        <a class="md-nav-btn" routerLink="/admin/financeiro" routerLinkActive="ativo" aria-label="Financeiro" title="Financeiro">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <rect x="2" y="5" width="20" height="14" rx="2"></rect><path d="M2 10h20M6 15h4"></path>
          </svg>
        </a>
        }
        <a class="md-nav-btn" routerLink="/admin/comunicados" routerLinkActive="ativo" aria-label="Comunicados" title="Comunicados">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"></path>
          </svg>
        </a>
        <a class="md-nav-btn" routerLink="/admin/registro" routerLinkActive="ativo" aria-label="Registro de ações" title="Registro de ações">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path>
          </svg>
        </a>

        @if (store.souDono()) {
          <a class="md-nav-btn" routerLink="/admin/equipe" routerLinkActive="ativo" aria-label="Equipe MoonDesk" title="Equipe MoonDesk">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"></path>
            </svg>
          </a>
          <a class="md-nav-btn" routerLink="/admin/configuracoes" routerLinkActive="ativo" aria-label="Configurações da plataforma" title="Configurações da plataforma">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"></path>
            </svg>
          </a>
        }

        <div class="md-nav-rodape">
          <md-admin-sino />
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
        background: var(--md-superficie);
        border: 1px solid var(--md-linha);
        border-radius: 12px;
        overflow: hidden;
      }
      /* linhas desenhadas em cada número: sobra de grade não aparece como bloco vazio */
      .ad-numero {
        box-shadow: 1px 0 0 var(--md-linha), 0 1px 0 var(--md-linha);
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

      .ad-planos {
        grid-column: span 6;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        gap: 8px;
      }
      .ad-planos button {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        padding: 12px 14px;
        border: 1px solid var(--md-borda);
        border-radius: 10px;
        background: transparent;
        color: var(--md-texto);
        text-align: left;
        cursor: pointer;
      }
      .ad-planos button:hover {
        background: var(--md-elevado);
      }
      .ad-planos button[aria-pressed='true'] {
        border-color: var(--md-destaque);
        background: var(--md-elevado);
        box-shadow: inset 0 0 0 1px var(--md-destaque);
      }
      .ad-planos strong {
        font-size: 14px;
      }
      .ad-planos span {
        font-size: 13px;
      }
      .ad-planos small {
        font-size: 12px;
        color: var(--md-texto-suave, inherit);
        opacity: 0.8;
      }
      .ad-avulsos {
        display: grid;
        gap: 6px;
      }
      .ad-plano-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 8px;
        border-radius: 999px;
        border: 1px solid var(--md-borda);
        font-size: 12px;
        white-space: nowrap;
      }
      .ad-plano-chip::before {
        content: '';
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--md-destaque);
        opacity: var(--lua, 1);
      }
      .ad-plano-chip[data-plano='minguante'] { --lua: 0.35; }
      .ad-plano-chip[data-plano='nova'] { --lua: 0.55; }
      .ad-plano-chip[data-plano='crescente'] { --lua: 0.8; }
      .ad-plano-chip[data-plano='cheia'] { --lua: 1; }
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
      /* abas da empresa */
      .ad-abas {
        display: flex;
        gap: 4px;
        border-bottom: 1px solid var(--md-linha);
        overflow-x: auto;
      }
      .ad-aba {
        background: none;
        border: 0;
        border-bottom: 2px solid transparent;
        margin-bottom: -1px;
        padding: 10px 12px;
        font-size: 14px;
        color: var(--md-texto-suave);
        cursor: pointer;
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .ad-aba:hover {
        color: var(--md-texto);
      }
      .ad-aba.ativa {
        color: var(--md-texto);
        border-bottom-color: var(--md-destaque);
        font-weight: 600;
      }
      .ad-aba-qtd {
        font-size: 11px;
        font-weight: 500;
        color: var(--md-texto-suave);
        background: var(--md-elevado);
        border-radius: 999px;
        padding: 1px 7px;
        font-variant-numeric: tabular-nums;
      }
      .ad-titulo-tabela {
        margin: 0 0 8px;
        font: 600 13px Sora, sans-serif;
        color: var(--md-texto-medio);
      }
      .ad-select-linha {
        min-height: 34px;
        background: var(--md-fundo);
        border: 1px solid var(--md-borda);
        border-radius: 8px;
        padding: 0 8px;
        font-size: 13px;
        color: var(--md-texto);
      }
      .ad-prefixo {
        display: grid;
        place-items: center;
        min-width: 32px;
        border: 1px solid var(--md-borda);
        border-radius: 10px;
        color: var(--md-texto-suave);
        font-weight: 600;
      }
      .ad-variavel {
        border: 1px solid var(--md-borda);
        background: transparent;
        color: var(--md-texto-medio);
        border-radius: 999px;
        padding: 3px 10px;
        font-size: 12px;
        font-family: ui-monospace, monospace;
        cursor: pointer;
      }
      .ad-variavel:hover {
        background: var(--md-elevado);
        color: var(--md-texto);
      }
      .ad-comando {
        font-size: 13px;
        background: var(--md-elevado);
        border-radius: 6px;
        padding: 2px 6px;
      }
      .ad-frase-texto {
        max-width: 520px;
        white-space: pre-wrap;
        color: var(--md-texto-medio);
      }
      /* alertas */
      .ad-sino {
        position: relative;
      }
      .ad-sino-qtd {
        position: absolute;
        top: 4px;
        right: 4px;
        min-width: 17px;
        height: 17px;
        padding: 0 4px;
        border-radius: 999px;
        background: var(--md-minguante);
        color: var(--md-sobre-destaque);
        font: 700 10px/17px Sora, sans-serif;
        text-align: center;
      }
      .ad-sino-qtd.urgente {
        background: var(--md-alarme);
        color: #fff;
      }
      .ad-fundo {
        position: fixed;
        inset: 0;
        z-index: 40;
        background: rgba(5, 7, 15, 0.55);
      }
      .ad-fundo.transparente {
        background: transparent;
      }
      .ad-popup {
        position: fixed;
        z-index: 41;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: min(560px, calc(100vw - 32px));
        max-height: calc(100vh - 64px);
        overflow-y: auto;
        background: var(--md-superficie);
        border: 1px solid var(--md-alarme);
        border-radius: 14px;
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
      }
      .ad-popup h2,
      .ad-gaveta h2 {
        margin: 0;
        font: 600 16px Sora, sans-serif;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .ad-popup-icone {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: var(--md-alarme);
        color: #fff;
        font-weight: 700;
        animation: ad-pulsar 1.4s ease-in-out infinite;
      }
      @keyframes ad-pulsar {
        50% {
          box-shadow: 0 0 0 6px color-mix(in srgb, var(--md-alarme) 25%, transparent);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .ad-popup-icone {
          animation: none;
        }
      }
      .ad-gaveta {
        position: fixed;
        z-index: 41;
        left: 72px;
        bottom: 12px;
        width: min(420px, calc(100vw - 88px));
        max-height: 70vh;
        overflow-y: auto;
        background: var(--md-superficie);
        border: 1px solid var(--md-linha);
        border-radius: 14px;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
      }
      .ad-alertas {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .ad-alerta-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--md-elevado);
        border-left: 3px solid var(--md-minguante);
        font-size: 13px;
      }
      .ad-alerta-item.urgente {
        border-left-color: var(--md-alarme);
      }
      .ad-alerta-item > div {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ad-alerta-item span {
        color: var(--md-texto-medio);
      }

      /* faturas */
      .ad-fatura {
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
      }
      .ad-fatura.paga {
        color: var(--md-lua-cheia);
      }
      .ad-fatura.aberta {
        color: var(--md-texto-medio);
      }
      .ad-fatura.atrasada {
        color: var(--md-alarme);
      }

      .ad-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 4px 3px 10px;
        border: 1px solid var(--md-borda);
        border-radius: 999px;
        font-size: 12px;
      }
      .ad-chip button {
        border: 0;
        background: none;
        color: var(--md-texto-suave);
        font-size: 15px;
        line-height: 1;
        cursor: pointer;
        padding: 0 4px;
      }
      .ad-chip button:hover {
        color: var(--md-alarme);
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
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/estrutura/admin-shell.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/empresas" "apps/painel/src/app/plataforma/empresas"; cp 'apps/painel/src/app/plataforma/empresas/nova-empresa.component.ts' "$BACKUP/apps/painel/src/app/plataforma/empresas/nova-empresa.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/empresas/nova-empresa.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  LISTA_SEGMENTOS,
  PAISES,
  SEGMENTOS,
  Segmento,
  UFS,
  cnpjValido,
  consultarCep,
  consultarCnpj,
  emailValido,
  formatarCep,
  formatarCnpj,
  formatarTelefone,
  reais,
  soDigitos,
} from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';
import { LISTA_PLANOS, PLANOS, Plano, PlanoId } from '../../compartilhado/planos';

interface Formulario {
  pais: string;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  segmento: Segmento | '';
  cep: string;
  estado: string;
  cidade: string;
  endereco: string;
  telefone: string;
  emailContato: string;
  respNome: string;
  respEmail: string;
  respTelefone: string;
  plano: PlanoId;
  limiteAtendentes: number;
  valorMensal: number;
  diaVencimento: number;
  comecarEmTeste: boolean;
  observacoes: string;
}

type Campo = keyof Formulario;

const PASSOS = ['Identificação', 'Localização', 'Responsável', 'Contrato', 'Revisão'];

/** /admin/nova-empresa — cadastro da empresa cliente em 5 passos. */
@Component({
  selector: 'md-admin-nova-empresa',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <a class="ad-voltar" routerLink="/admin/empresas">← Empresas</a>
        <h1>Nova empresa</h1>
      </header>

      <ol class="ad-passos" aria-label="Passos do cadastro">
        @for (p of passos; track p; let n = $index) {
          <li [class.atual]="n === passo()" [class.feito]="n < passo()" [attr.aria-current]="n === passo() ? 'step' : null">
            <b>{{ n < passo() ? '✓' : n + 1 }}</b>{{ p }}
          </li>
        }
      </ol>

      @switch (passo()) {
        @case (0) {
          <div class="ad-form">
            <label class="ad-campo ad-c2">
              <span>País</span>
              <select (change)="definir('pais', $event)">
                @for (p of paises; track p) {
                  <option [value]="p" [selected]="f().pais === p">{{ p }}</option>
                }
              </select>
            </label>

            <label class="ad-campo ad-c4" [class.erro]="mostrar('cnpj')">
              <span>{{ brasil() ? 'CNPJ' : 'Documento fiscal' }}</span>
              <div class="ad-com-botao">
                <input
                  [value]="f().cnpj"
                  [attr.inputmode]="brasil() ? 'numeric' : null"
                  [placeholder]="brasil() ? '00.000.000/0000-00' : 'Número do registro da empresa'"
                  (input)="digitarCnpj($event)"
                />
                @if (brasil()) {
                  <button type="button" class="md-btn" [disabled]="buscandoCnpj() || !cnpjOk()" (click)="buscarCnpj()">
                    {{ buscandoCnpj() ? 'Buscando…' : 'Preencher' }}
                  </button>
                }
              </div>
              <small>{{ mostrar('cnpj') ? erros()['cnpj'] : avisoCnpj() }}</small>
            </label>

            <label class="ad-campo ad-c3" [class.erro]="mostrar('razaoSocial')">
              <span>Razão social</span>
              <input [value]="f().razaoSocial" (input)="definir('razaoSocial', $event)" />
              @if (mostrar('razaoSocial')) {
                <small>{{ erros()['razaoSocial'] }}</small>
              }
            </label>

            <label class="ad-campo ad-c3" [class.erro]="mostrar('nomeFantasia')">
              <span>Nome da empresa (como aparece no painel)</span>
              <input [value]="f().nomeFantasia" placeholder="Ex.: Vilant Saga" (input)="definir('nomeFantasia', $event)" />
              @if (mostrar('nomeFantasia')) {
                <small>{{ erros()['nomeFantasia'] }}</small>
              }
            </label>

            <p class="ad-secao">Empresa de</p>
            <div class="ad-segmentos" role="group" aria-label="Segmento">
              @for (s of segmentos; track s.valor) {
                <button type="button" [attr.aria-pressed]="f().segmento === s.valor" (click)="escolherSegmento(s.valor)">
                  {{ s.rotulo }}
                </button>
              }
            </div>
            @if (mostrar('segmento')) {
              <small class="ad-c6" style="color: var(--md-alarme)">{{ erros()['segmento'] }}</small>
            }
            @if (modelo(); as m) {
              <div class="ad-modelo">
                <span class="md-suave">A empresa já começa com (o gestor pode mudar tudo depois):</span>
                <span><b>Setores:</b> {{ m.setores.join(', ') }}</span>
                <span>
                  <b>Atalhos:</b>
                  @for (a of m.atalhos; track a.comando) {
                    <code>{{ a.comando }}</code>&nbsp;
                  }
                </span>
                <span><b>Motivos de fechamento:</b> {{ m.motivos.join(', ') }}</span>
              </div>
            }
          </div>
        }
        @case (1) {
          <div class="ad-form">
            @if (brasil()) {
              <label class="ad-campo ad-c2" [class.erro]="mostrar('cep')">
                <span>CEP</span>
                <input [value]="f().cep" inputmode="numeric" placeholder="00000-000" maxlength="9" (input)="digitarCep($event)" />
                <small>{{ mostrar('cep') ? erros()['cep'] : textoCep() }}</small>
              </label>
              <label class="ad-campo ad-c4" [class.erro]="mostrar('estado')">
                <span>Estado</span>
                <select [disabled]="travado()" (change)="definir('estado', $event)">
                  <option value="" [selected]="!f().estado">Selecione</option>
                  @for (uf of ufs; track uf.sigla) {
                    <option [value]="uf.sigla" [selected]="f().estado === uf.sigla">{{ uf.nome }}</option>
                  }
                </select>
                @if (mostrar('estado')) {
                  <small>{{ erros()['estado'] }}</small>
                }
              </label>
            } @else {
              <label class="ad-campo ad-c2">
                <span>Código postal</span>
                <input [value]="f().cep" (input)="definir('cep', $event)" />
              </label>
              <label class="ad-campo ad-c4" [class.erro]="mostrar('estado')">
                <span>Estado / província</span>
                <input [value]="f().estado" (input)="definir('estado', $event)" />
                @if (mostrar('estado')) {
                  <small>{{ erros()['estado'] }}</small>
                }
              </label>
            }

            <label class="ad-campo ad-c3" [class.erro]="mostrar('cidade')">
              <span>Cidade</span>
              <input [value]="f().cidade" [readonly]="travado()" (input)="definir('cidade', $event)" />
              @if (mostrar('cidade')) {
                <small>{{ erros()['cidade'] }}</small>
              } @else if (travado()) {
                <small>
                  Preenchido pelo CEP ·
                  <button type="button" class="ad-link" (click)="editarManual.set(true)">corrigir à mão</button>
                </small>
              }
            </label>
            <label class="ad-campo ad-c3">
              <span>Endereço <span class="md-suave">(opcional)</span></span>
              <input [value]="f().endereco" placeholder="Rua, número, bairro" (input)="definir('endereco', $event)" />
            </label>

            <p class="ad-secao">Contato da empresa</p>
            <label class="ad-campo ad-c3">
              <span>Telefone <span class="md-suave">(opcional)</span></span>
              <input [value]="f().telefone" inputmode="tel" (input)="digitarTelefone('telefone', $event)" />
            </label>
            <label class="ad-campo ad-c3" [class.erro]="mostrar('emailContato')">
              <span>E-mail financeiro ou comercial <span class="md-suave">(opcional)</span></span>
              <input type="email" [value]="f().emailContato" (input)="definir('emailContato', $event)" />
              @if (mostrar('emailContato')) {
                <small>{{ erros()['emailContato'] }}</small>
              }
            </label>
          </div>
        }
        @case (2) {
          <div class="ad-form">
            <p class="ad-secao">Quem vai ser o gestor da empresa no MoonDesk</p>
            <label class="ad-campo ad-c6" [class.erro]="mostrar('respNome')">
              <span>Nome</span>
              <input [value]="f().respNome" (input)="definir('respNome', $event)" />
              @if (mostrar('respNome')) {
                <small>{{ erros()['respNome'] }}</small>
              }
            </label>
            <label class="ad-campo ad-c3" [class.erro]="mostrar('respEmail')">
              <span>E-mail</span>
              <input type="email" [value]="f().respEmail" (input)="definir('respEmail', $event)" />
              <small>{{ mostrar('respEmail') ? erros()['respEmail'] : 'O convite de acesso vai para este e-mail' }}</small>
            </label>
            <label class="ad-campo ad-c3">
              <span>Telefone / WhatsApp <span class="md-suave">(opcional)</span></span>
              <input [value]="f().respTelefone" inputmode="tel" (input)="digitarTelefone('respTelefone', $event)" />
            </label>
          </div>
        }
        @case (3) {
          <div class="ad-form">
            <p class="ad-secao">Plano</p>
            <div class="ad-planos" role="group" aria-label="Plano">
              @for (p of planos; track p.id) {
                <button type="button" [attr.aria-pressed]="f().plano === p.id" (click)="escolherPlano(p)">
                  <strong>{{ p.nome }}</strong>
                  <span>{{ p.limites.acessos }} acessos · {{ reais(p.precoSugerido) }}/mês</span>
                  <small>{{ p.publico }}</small>
                </button>
              }
            </div>
            <p class="ad-c6 md-suave" style="margin: 0">
              O plano define o que a empresa pode usar e os limites. Acessos e valor vêm do plano e podem ser ajustados
              (acesso extra ou desconto).
            </p>
            <label class="ad-campo ad-c2" [class.erro]="mostrar('limiteAtendentes')">
              <span>Acessos</span>
              <input type="number" min="1" max="500" [value]="f().limiteAtendentes" (input)="definirNumero('limiteAtendentes', $event)" />
              <small>{{
                mostrar('limiteAtendentes')
                  ? erros()['limiteAtendentes']
                  : extras() > 0
                    ? planoEscolhido().limites.acessos + ' do plano + ' + extras() + ' extra(s)'
                    : 'Contando gestor e supervisores'
              }}</small>
            </label>
            <label class="ad-campo ad-c2" [class.erro]="mostrar('valorMensal')">
              <span>Valor mensal (R$)</span>
              <input type="number" min="0" step="0.01" [value]="f().valorMensal" (input)="definirNumero('valorMensal', $event)" />
              <small>{{ mostrar('valorMensal') ? erros()['valorMensal'] : '0 = ainda não definido' }}</small>
            </label>
            <label class="ad-campo ad-c2" [class.erro]="mostrar('diaVencimento')">
              <span>Dia do vencimento</span>
              <input type="number" min="1" max="28" [value]="f().diaVencimento" (input)="definirNumero('diaVencimento', $event)" />
              <small>{{ mostrar('diaVencimento') ? erros()['diaVencimento'] : 'De 1 a 28' }}</small>
            </label>
            <label class="ad-opcao-linha">
              <input type="checkbox" [checked]="f().comecarEmTeste" (change)="alternarTeste($event)" />
              Começar com {{ config().diasTeste }} dias de teste grátis
            </label>
            <label class="ad-campo ad-c6">
              <span>Observações internas <span class="md-suave">(só a equipe MoonDesk vê)</span></span>
              <textarea rows="3" [value]="f().observacoes" (input)="definir('observacoes', $event)"></textarea>
            </label>
          </div>
        }
        @case (4) {
          <div class="ad-revisao">
            <section class="ad-cartao">
              <h2>Empresa</h2>
              <dl class="ad-dados">
                <dt>Nome</dt><dd>{{ f().nomeFantasia }}</dd>
                <dt>Razão social</dt><dd>{{ f().razaoSocial }}</dd>
                <dt>{{ brasil() ? 'CNPJ' : 'Documento' }}</dt><dd>{{ f().cnpj }}</dd>
                <dt>Segmento</dt><dd>{{ modelo()?.rotulo }}</dd>
                <dt>Local</dt><dd>{{ f().cidade }} · {{ f().estado }} · {{ f().pais }}</dd>
                @if (f().endereco) {
                  <dt>Endereço</dt><dd>{{ f().endereco }}</dd>
                }
                @if (f().telefone) {
                  <dt>Telefone</dt><dd>{{ f().telefone }}</dd>
                }
                @if (f().emailContato) {
                  <dt>E-mail</dt><dd>{{ f().emailContato }}</dd>
                }
              </dl>
            </section>
            <section class="ad-cartao">
              <h2>Responsável e contrato</h2>
              <dl class="ad-dados">
                <dt>Gestor</dt><dd>{{ f().respNome }}</dd>
                <dt>E-mail</dt><dd>{{ f().respEmail }}</dd>
                @if (f().respTelefone) {
                  <dt>Telefone</dt><dd>{{ f().respTelefone }}</dd>
                }
                <dt>Plano</dt><dd>{{ planoEscolhido().nome }}</dd>
                <dt>Acessos</dt><dd>até {{ f().limiteAtendentes }}</dd>
                <dt>Cobrança</dt><dd>{{ f().valorMensal > 0 ? reais(f().valorMensal) + ' todo dia ' + f().diaVencimento : 'a definir' }}</dd>
                <dt>Início</dt><dd>{{ f().comecarEmTeste ? config().diasTeste + ' dias de teste grátis' : 'Contrato ativo' }}</dd>
              </dl>
              <p class="md-suave" style="margin: 0">Ao criar, o convite vai para {{ f().respEmail }}.</p>
            </section>
          </div>
        }
      }

      <div class="ad-rodape-form">
        @if (passo() > 0) {
          <button type="button" class="md-btn" (click)="voltar()">Voltar</button>
        } @else {
          <a class="md-btn" routerLink="/admin/empresas">Cancelar</a>
        }
        @if (passo() < passos.length - 1) {
          <button type="button" class="md-btn primario" (click)="avancar()">Continuar</button>
        } @else {
          <button type="button" class="md-btn primario" (click)="criar()">Criar empresa e enviar convite</button>
        }
      </div>
    </main>
  `,
})
export class NovaEmpresaComponent {
  private readonly store = inject(AdminStore);
  private readonly router = inject(Router);

  readonly config = this.store.config;
  readonly passos = PASSOS;
  readonly reais = reais;
  readonly paises = PAISES;
  readonly ufs = UFS;
  readonly segmentos = LISTA_SEGMENTOS;
  readonly planos = LISTA_PLANOS;

  readonly passo = signal(0);
  readonly tentou = signal(false);
  readonly buscandoCnpj = signal(false);
  /** Situação da busca do CEP. Com 'ok', estado e cidade ficam travados (vieram dos Correios). */
  readonly cepStatus = signal<'vazio' | 'buscando' | 'ok' | 'nao-encontrado' | 'falhou'>('vazio');
  readonly editarManual = signal(false);
  readonly travado = computed(() => this.brasil() && this.cepStatus() === 'ok' && !this.editarManual());
  readonly textoCep = computed(() => {
    switch (this.cepStatus()) {
      case 'buscando':
        return 'Buscando cidade e estado…';
      case 'ok':
        return 'CEP encontrado';
      case 'falhou':
        return 'Não consegui consultar agora. Preencha cidade e estado à mão.';
      case 'nao-encontrado':
        return 'CEP não encontrado. Confira os números ou preencha cidade e estado à mão.';
      default:
        return 'Cidade e estado são preenchidos pelo CEP';
    }
  });
  readonly avisoCnpj = signal('Digite o CNPJ e clique em Preencher para buscar os dados');

  readonly f = signal<Formulario>({
    pais: 'Brasil',
    cnpj: '',
    razaoSocial: '',
    nomeFantasia: '',
    segmento: '',
    cep: '',
    estado: '',
    cidade: '',
    endereco: '',
    telefone: '',
    emailContato: '',
    respNome: '',
    respEmail: '',
    respTelefone: '',
    plano: this.store.config().planoTeste,
    limiteAtendentes: PLANOS[this.store.config().planoTeste].limites.acessos,
    valorMensal: PLANOS[this.store.config().planoTeste].precoSugerido,
    diaVencimento: this.store.config().diaVencimentoPadrao,
    comecarEmTeste: true,
    observacoes: '',
  });

  readonly planoEscolhido = computed(() => PLANOS[this.f().plano]);
  readonly extras = computed(() => this.f().limiteAtendentes - this.planoEscolhido().limites.acessos);

  /** Escolher o plano preenche acessos e valor com os do plano. */
  escolherPlano(p: Plano): void {
    this.f.update((f) => ({ ...f, plano: p.id, limiteAtendentes: p.limites.acessos, valorMensal: p.precoSugerido }));
  }

  readonly brasil = computed(() => this.f().pais === 'Brasil');
  readonly cnpjOk = computed(() => cnpjValido(this.f().cnpj));
  readonly modelo = computed(() => {
    const s = this.f().segmento;
    return s ? this.config().segmentos[s] : null;
  });

  /** Erros do passo atual (campo → mensagem). */
  readonly erros = computed<Partial<Record<Campo, string>>>(() => {
    const f = this.f();
    const e: Partial<Record<Campo, string>> = {};
    switch (this.passo()) {
      case 0:
        if (!f.cnpj.trim()) e.cnpj = this.brasil() ? 'Informe o CNPJ' : 'Informe o documento';
        else if (this.brasil() && !cnpjValido(f.cnpj)) e.cnpj = 'CNPJ inválido. Confira os números.';
        else if (this.cnpjRepetido()) e.cnpj = 'Já existe uma empresa com este CNPJ';
        if (!f.razaoSocial.trim()) e.razaoSocial = 'Informe a razão social';
        if (!f.nomeFantasia.trim()) e.nomeFantasia = 'Informe o nome da empresa';
        if (!f.segmento) e.segmento = 'Escolha o segmento';
        break;
      case 1:
        if (this.brasil()) {
          if (soDigitos(f.cep).length !== 8) e.cep = 'Informe o CEP com 8 números';
          else if (this.cepStatus() === 'nao-encontrado' && !(f.estado.trim() && f.cidade.trim()))
            e.cep = 'CEP não encontrado. Confira os números ou preencha cidade e estado à mão.';
          else if (this.cepStatus() === 'buscando') e.cep = 'Aguarde a busca do CEP';
        }
        if (!f.estado.trim()) e.estado = 'Informe o estado';
        if (!f.cidade.trim()) e.cidade = 'Informe a cidade';
        if (f.emailContato.trim() && !emailValido(f.emailContato)) e.emailContato = 'E-mail inválido';
        break;
      case 2:
        if (!f.respNome.trim()) e.respNome = 'Informe o nome do responsável';
        if (!emailValido(f.respEmail)) e.respEmail = 'Informe um e-mail válido';
        break;
      case 3:
        if (!(f.limiteAtendentes >= 1 && f.limiteAtendentes <= 500)) e.limiteAtendentes = 'Entre 1 e 500';
        if (!(f.valorMensal >= 0)) e.valorMensal = 'Valor inválido';
        if (!(f.diaVencimento >= 1 && f.diaVencimento <= 28)) e.diaVencimento = 'Entre 1 e 28';
        break;
    }
    return e;
  });

  mostrar(c: Campo): boolean {
    return this.tentou() && !!this.erros()[c];
  }

  definir(c: Campo, ev: Event): void {
    const v = (ev.target as HTMLInputElement).value;
    this.f.update((f) => ({ ...f, [c]: v }));
    if (c === 'pais') {
      this.f.update((f) => ({ ...f, estado: '', cidade: '', cep: '' }));
      this.cepStatus.set('vazio');
    }
  }

  definirNumero(c: 'limiteAtendentes' | 'valorMensal' | 'diaVencimento', ev: Event): void {
    const n = Number((ev.target as HTMLInputElement).value);
    const v = !Number.isFinite(n) ? 0 : c === 'valorMensal' ? Math.round(n * 100) / 100 : Math.round(n);
    this.f.update((f) => ({ ...f, [c]: v }));
  }

  alternarTeste(ev: Event): void {
    const v = (ev.target as HTMLInputElement).checked;
    this.f.update((f) => ({ ...f, comecarEmTeste: v }));
  }

  escolherSegmento(s: Segmento): void {
    this.f.update((f) => ({ ...f, segmento: s }));
  }

  digitarCnpj(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const v = this.brasil() ? formatarCnpj(input.value) : input.value;
    input.value = v;
    this.f.update((f) => ({ ...f, cnpj: v }));
  }

  digitarTelefone(c: 'telefone' | 'respTelefone', ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const v = this.brasil() ? formatarTelefone(input.value) : input.value;
    input.value = v;
    this.f.update((f) => ({ ...f, [c]: v }));
  }

  async digitarCep(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const v = formatarCep(input.value);
    input.value = v;
    this.f.update((f) => ({ ...f, cep: v }));
    await this.buscarCep(v);
  }

  /** Consulta o CEP e preenche estado e cidade. Só aceita o resultado se o CEP ainda for o mesmo. */
  private async buscarCep(cep: string): Promise<void> {
    this.editarManual.set(false);
    if (soDigitos(cep).length !== 8) {
      this.cepStatus.set('vazio');
      return;
    }

    this.cepStatus.set('buscando');
    const dados = await consultarCep(cep);
    if (soDigitos(this.f().cep) !== soDigitos(cep)) return; // digitou outro CEP enquanto buscava

    if (dados === 'nao-encontrado') {
      this.cepStatus.set('nao-encontrado');
      this.f.update((f) => ({ ...f, estado: '', cidade: '' }));
    } else if (dados === null) {
      this.cepStatus.set('falhou');
    } else {
      this.cepStatus.set('ok');
      this.f.update((f) => ({
        ...f,
        estado: dados.estado,
        cidade: dados.cidade,
        endereco: f.endereco || dados.endereco,
      }));
    }
  }

  async buscarCnpj(): Promise<void> {
    this.buscandoCnpj.set(true);
    const dados = await consultarCnpj(this.f().cnpj);
    this.buscandoCnpj.set(false);
    if (dados === 'nao-encontrado') {
      this.avisoCnpj.set('A Receita não tem este CNPJ. Confira os números ou preencha os dados à mão.');
      return;
    }
    if (!dados) {
      this.avisoCnpj.set('A consulta de CNPJ está lenta ou fora do ar. Tente de novo em instantes ou preencha à mão.');
      return;
    }
    this.f.update((f) => ({
      ...f,
      razaoSocial: dados.razaoSocial || f.razaoSocial,
      nomeFantasia: f.nomeFantasia || dados.nomeFantasia,
      cep: dados.cep || f.cep,
      estado: dados.estado || f.estado,
      cidade: dados.cidade || f.cidade,
      endereco: dados.endereco || f.endereco,
      telefone: dados.telefone || f.telefone,
      emailContato: dados.email || f.emailContato,
    }));
    this.avisoCnpj.set('Dados preenchidos pela Receita. Confira antes de continuar.');
    if (this.f().cep) void this.buscarCep(this.f().cep);
  }

  avancar(): void {
    this.tentou.set(true);
    if (Object.keys(this.erros()).length) return;
    this.tentou.set(false);
    this.passo.update((p) => p + 1);
  }

  voltar(): void {
    this.tentou.set(false);
    this.passo.update((p) => Math.max(0, p - 1));
  }

  criar(): void {
    const f = this.f();
    if (!f.segmento) return;
    const id = this.store.criar({
      nomeFantasia: f.nomeFantasia.trim(),
      razaoSocial: f.razaoSocial.trim(),
      cnpj: this.brasil() ? soDigitos(f.cnpj) : f.cnpj.trim(),
      segmento: f.segmento,
      pais: f.pais,
      cep: f.cep,
      estado: f.estado.trim(),
      cidade: f.cidade.trim(),
      endereco: f.endereco.trim(),
      telefone: f.telefone,
      emailContato: f.emailContato.trim(),
      responsavel: { nome: f.respNome.trim(), email: f.respEmail.trim().toLowerCase(), telefone: f.respTelefone },
      plano: f.plano,
      recursosExtras: [],
      limiteAtendentes: f.limiteAtendentes,
      valorMensal: f.valorMensal,
      diaVencimento: f.diaVencimento,
      observacoes: f.observacoes.trim(),
      comecarEmTeste: f.comecarEmTeste,
    });
    void this.router.navigate(['/admin/empresas', id]);
  }

  private cnpjRepetido(): boolean {
    const d = this.brasil() ? soDigitos(this.f().cnpj) : this.f().cnpj.trim();
    return this.store.empresas().some((e) => e.cnpj === d);
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/empresas/nova-empresa.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/empresas" "apps/painel/src/app/plataforma/empresas"; cp 'apps/painel/src/app/plataforma/empresas/empresa-detalhe.component.ts' "$BACKUP/apps/painel/src/app/plataforma/empresas/empresa-detalhe.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/empresas/empresa-detalhe.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  EquipeEmpresaComponent,
  FinanceiroEmpresaComponent,
  FrasesEmpresaComponent,
  RelatorioEmpresaComponent,
} from './empresa-abas.component';
import {
  Empresa,
  ROTULO_SITUACAO,
  SEGMENTOS,
  Situacao,
  dataBr,
  dataHoraBr,
  diasAte,
  emailValido,
  formatarCnpj,
  reais,
  situacaoFatura,
} from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';
import { LISTA_PLANOS, PLANOS, Plano, PlanoId, RECURSOS_PRONTOS, ROTULO_RECURSO, Recurso } from '../../compartilhado/planos';

type Aba = 'resumo' | 'dados' | 'atendentes' | 'frases' | 'financeiro' | 'relatorio' | 'historico';

type Edicao = Pick<Empresa, 'nomeFantasia' | 'razaoSocial' | 'cidade' | 'estado' | 'endereco' | 'telefone' | 'emailContato'> & {
  respNome: string;
  respEmail: string;
  respTelefone: string;
};

/** /admin/empresas/:id — contrato, uso, convite e histórico de uma empresa. */
@Component({
  selector: 'md-admin-empresa-detalhe',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink, EquipeEmpresaComponent, FrasesEmpresaComponent, RelatorioEmpresaComponent, FinanceiroEmpresaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      @if (empresa(); as e) {
        <header class="ad-topo">
          <a class="ad-voltar" routerLink="/admin/empresas">← Empresas</a>
          <h1>{{ e.nomeFantasia }} <span>· {{ segmento(e) }}</span></h1>
          <span [class]="'ad-situacao ' + e.situacao">{{ rotulo[e.situacao] }}</span>
          <span class="ad-plano-chip" [attr.data-plano]="planoDe(e).id">{{ planoDe(e).nome }}</span>
        </header>

        @if (e.situacao === 'suspensa') {
          <div class="ad-alerta perigo">Empresa suspensa: ninguém da equipe dela consegue entrar no painel até ser reativada.</div>
        }
        @if (e.situacao === 'teste' && e.testeAte) {
          <div class="ad-alerta">Teste grátis {{ restante(e.testeAte) }} ({{ data(e.testeAte) }}).</div>
        }

        <nav class="ad-abas" role="tablist" aria-label="Seções da empresa">
          @for (a of abas(); track a.id) {
            <button type="button" role="tab" class="ad-aba" [class.ativa]="aba() === a.id" [attr.aria-selected]="aba() === a.id" (click)="aba.set(a.id)">
              {{ a.rotulo }}
              @if (a.qtd !== null) {
                <span class="ad-aba-qtd">{{ a.qtd }}</span>
              }
            </button>
          }
        </nav>

        @switch (aba()) {
        @case ('dados') {
        <div class="ad-grade">
          <section class="ad-cartao">
            <h2>
              Dados da empresa
              <span class="md-espaco"></span>
              @if (!editando()) {
                <button type="button" class="md-btn pequeno" (click)="comecarEdicao(e)">Editar</button>
              }
            </h2>

            @if (editando(); as ed) {
              <div class="ad-form" style="grid-template-columns: repeat(2, 1fr)">
                <label class="ad-campo"><span>Nome</span><input [value]="ed.nomeFantasia" (input)="editar('nomeFantasia', $event)" /></label>
                <label class="ad-campo"><span>Razão social</span><input [value]="ed.razaoSocial" (input)="editar('razaoSocial', $event)" /></label>
                <label class="ad-campo"><span>Cidade</span><input [value]="ed.cidade" (input)="editar('cidade', $event)" /></label>
                <label class="ad-campo"><span>Estado</span><input [value]="ed.estado" (input)="editar('estado', $event)" /></label>
                <label class="ad-campo ad-c6" style="grid-column: span 2"><span>Endereço</span><input [value]="ed.endereco" (input)="editar('endereco', $event)" /></label>
                <label class="ad-campo"><span>Telefone</span><input [value]="ed.telefone" (input)="editar('telefone', $event)" /></label>
                <label class="ad-campo"><span>E-mail da empresa</span><input [value]="ed.emailContato" (input)="editar('emailContato', $event)" /></label>
                <label class="ad-campo"><span>Responsável</span><input [value]="ed.respNome" (input)="editar('respNome', $event)" /></label>
                <label class="ad-campo" [class.erro]="!emailOk(ed.respEmail)">
                  <span>E-mail do responsável</span><input [value]="ed.respEmail" (input)="editar('respEmail', $event)" />
                </label>
              </div>
              <div class="ad-acoes">
                <button type="button" class="md-btn primario pequeno" [disabled]="!podeSalvar()" (click)="salvarEdicao(e)">Salvar</button>
                <button type="button" class="md-btn pequeno" (click)="editando.set(null)">Cancelar</button>
              </div>
            } @else {
              <dl class="ad-dados">
                <dt>Razão social</dt><dd>{{ e.razaoSocial }}</dd>
                <dt>{{ e.pais === 'Brasil' ? 'CNPJ' : 'Documento' }}</dt><dd>{{ cnpj(e) }}</dd>
                <dt>Local</dt><dd>{{ e.cidade }} · {{ e.estado }} · {{ e.pais }}</dd>
                @if (e.endereco) {
                  <dt>Endereço</dt><dd>{{ e.endereco }}{{ e.cep ? ' · ' + e.cep : '' }}</dd>
                }
                <dt>Telefone</dt><dd>{{ e.telefone || '—' }}</dd>
                <dt>E-mail</dt><dd>{{ e.emailContato || '—' }}</dd>
                <dt>Responsável</dt><dd>{{ e.responsavel.nome }}</dd>
                <dt>Contato</dt><dd>{{ e.responsavel.email }}{{ e.responsavel.telefone ? ' · ' + e.responsavel.telefone : '' }}</dd>
              </dl>
            }
          </section>

        </div>
        }

        @case ('resumo') {
        <div class="ad-grade">
          <section class="ad-cartao">
            <h2>Contrato</h2>
            <dl class="ad-dados">
              <dt>Situação</dt><dd><span [class]="'ad-situacao ' + e.situacao">{{ rotulo[e.situacao] }}</span></dd>
              <dt>Cliente desde</dt><dd>{{ data(e.inicio) }}</dd>
              @if (e.testeAte) {
                <dt>Teste até</dt><dd>{{ data(e.testeAte) }}</dd>
              }
              <dt>Plano</dt><dd>{{ planoDe(e).nome }}</dd>
              <dt>Acessos</dt>
              <dd>
                <div class="ad-uso" [class.cheio]="e.atendentesAtivos >= e.limiteAtendentes">
                  <span class="ad-num">{{ e.atendentesAtivos }} de {{ e.limiteAtendentes }}</span>
                  <span class="ad-uso-barra" aria-hidden="true"><i [style.width.%]="uso(e)"></i></span>
                </div>
              </dd>
              <dt>Chamados no mês</dt><dd class="ad-num">{{ e.chamadosMes.toLocaleString('pt-BR') }}</dd>
            </dl>

            @if (store.souDono()) {
            <div class="ad-linha-acao">
              <label class="ad-campo">
                <span>Acessos ({{ planoDe(e).limites.acessos }} do plano{{ extras(e) > 0 ? ' + ' + extras(e) + ' extra(s)' : '' }})</span>
                <input type="number" min="1" max="500" [value]="e.limiteAtendentes" (input)="limite.set(numero($event))" />
              </label>
              <button type="button" class="md-btn pequeno" [disabled]="!limite() || limite() === e.limiteAtendentes" (click)="salvarLimite(e)">
                Salvar limite
              </button>
            </div>

            <div class="ad-acoes">
              @switch (e.situacao) {
                @case ('teste') {
                  <button type="button" class="md-btn primario pequeno" (click)="store.mudarSituacao(e.id, 'ativa', 'teste convertido')">Ativar contrato</button>
                  <button type="button" class="md-btn pequeno" (click)="store.estenderTeste(e.id, 7)">Estender teste 7 dias</button>
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('suspensa')">Suspender</button>
                }
                @case ('ativa') {
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('suspensa')">Suspender</button>
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('cancelada')">Cancelar contrato</button>
                }
                @case ('suspensa') {
                  <button type="button" class="md-btn primario pequeno" (click)="store.mudarSituacao(e.id, 'ativa', 'reativada')">Reativar</button>
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('cancelada')">Cancelar contrato</button>
                }
                @case ('cancelada') {
                  <button type="button" class="md-btn pequeno" (click)="store.mudarSituacao(e.id, 'ativa', 'contrato retomado')">Retomar contrato</button>
                }
              }
            </div>
            } @else {
              <p class="ad-vazio">Mudanças de contrato e limite ficam com o Dono da plataforma.</p>
            }

            @if (acaoPendente(); as acao) {
              <div class="ad-linha-acao">
                <label class="ad-campo">
                  <span>Motivo para {{ acao === 'suspensa' ? 'suspender' : 'cancelar' }}</span>
                  <input [value]="motivo()" placeholder="Ex.: falta de pagamento" (input)="motivo.set(texto($event))" />
                </label>
                <button type="button" class="md-btn pequeno" [disabled]="!motivo().trim()" (click)="confirmar(e, acao)">Confirmar</button>
                <button type="button" class="md-btn pequeno" (click)="acaoPendente.set(null)">Voltar</button>
              </div>
            }
          </section>

          <section class="ad-cartao">
            <h2>
              Plano
              <span class="md-espaco"></span>
              <a class="md-btn pequeno" routerLink="/admin/planos">Ver os planos</a>
            </h2>
            <dl class="ad-dados">
              <dt>Plano</dt><dd><span class="ad-plano-chip" [attr.data-plano]="planoDe(e).id">{{ planoDe(e).nome }}</span></dd>
              <dt>Valor</dt>
              <dd>
                {{ reais(e.valorMensal) }}/mês
                @if (e.valorMensal !== planoDe(e).precoSugerido) {
                  <span class="md-suave">· sugerido {{ reais(planoDe(e).precoSugerido) }}</span>
                }
              </dd>
              <dt>Suporte</dt><dd>{{ planoDe(e).suporte }}</dd>
              @if ((e.recursosExtras ?? []).length) {
                <dt>Avulsos</dt><dd>{{ nomesExtras(e) }}</dd>
              }
            </dl>

            @if (store.souDono()) {
              <div class="ad-linha-acao">
                <label class="ad-campo">
                  <span>Trocar para</span>
                  <select [value]="novoPlano() ?? planoDe(e).id" (change)="escolherPlano(e, $event)">
                    @for (p of planos; track p.id) {
                      <option [value]="p.id">{{ p.nome }} · {{ p.limites.acessos }} acessos · {{ reais(p.precoSugerido) }}</option>
                    }
                  </select>
                </label>
                <label class="ad-campo">
                  <span>Valor mensal (R$)</span>
                  <input type="number" min="0" step="0.01" [value]="novoValor() ?? e.valorMensal" (input)="novoValor.set(valor($event))" />
                </label>
                <button type="button" class="md-btn primario pequeno" [disabled]="!mudouPlano(e)" (click)="trocarPlano(e)">
                  {{ (novoPlano() ?? planoDe(e).id) === planoDe(e).id ? 'Salvar valor' : 'Trocar plano' }}
                </button>
              </div>
              @if (descendo(e)) {
                <p class="ad-vazio">
                  O {{ planoAlvo(e).nome }} tem menos recursos. O que a empresa já criou continua guardado; os recursos a mais ficam com cadeado.
                </p>
              }

              <h2 style="margin-top: 6px">Avulsos <span class="md-suave">· recursos fora do plano</span></h2>
              @if (foraDoPlano(e).length === 0) {
                <p class="ad-vazio">O {{ planoDe(e).nome }} já inclui todos os recursos.</p>
              } @else {
                <div class="ad-avulsos">
                  @for (r of foraDoPlano(e); track r) {
                    <label class="ad-opcao-linha">
                      <input type="checkbox" [checked]="(e.recursosExtras ?? []).includes(r)" (change)="store.alternarRecursoExtra(e.id, r)" />
                      {{ rotuloRecurso[r] }}
                      @if (!prontos.includes(r)) {
                        <span class="md-suave">· em breve</span>
                      }
                    </label>
                  }
                </div>
              }
            }
          </section>

          <section class="ad-cartao">
            <h2>Acesso do gestor</h2>
            @if (e.conviteAceito) {
              <p class="ad-vazio">{{ e.responsavel.nome }} já entrou no MoonDesk.</p>
            } @else {
              <p class="ad-vazio">
                Convite enviado para {{ e.responsavel.email }}{{ e.conviteEnviadoEm ? ' em ' + dataHora(e.conviteEnviadoEm) : '' }}, ainda não aceito.
              </p>
              <div class="ad-acoes">
                <button type="button" class="md-btn pequeno" (click)="store.reenviarConvite(e.id)">Reenviar convite</button>
              </div>
            }

            <h2 style="margin-top: 6px">Suporte</h2>
            <p class="ad-vazio">
              Entrar no painel da empresa só com autorização do gestor, por tempo limitado e registrado aqui.
            </p>
            <div class="ad-acoes">
              <button type="button" class="md-btn pequeno" disabled title="Em breve">Entrar como suporte</button>
            </div>
          </section>

          <section class="ad-cartao">
            <h2>Observações internas <span class="md-suave">· só a equipe MoonDesk vê</span></h2>
            <label class="ad-campo">
              <span class="sr-only">Observações</span>
              <textarea rows="4" [value]="e.observacoes" (input)="obs.set(texto($event))"></textarea>
            </label>
            <div class="ad-acoes">
              <button type="button" class="md-btn pequeno" [disabled]="obs() === null || obs() === e.observacoes" (click)="salvarObs(e)">Salvar</button>
            </div>
          </section>

        </div>
        }

        @case ('atendentes') {
          <md-admin-empresa-equipe [empresa]="e" />
        }
        @case ('frases') {
          <md-admin-empresa-frases [empresa]="e" />
        }
        @case ('financeiro') {
          <md-admin-empresa-financeiro [empresa]="e" />
        }
        @case ('relatorio') {
          <md-admin-empresa-relatorio [empresa]="e" />
        }

        @case ('historico') {
        <div class="ad-grade">
          <section class="ad-cartao">
            <h2>Histórico</h2>
            @if (historico().length === 0) {
              <p class="ad-vazio">Nenhuma ação registrada.</p>
            } @else {
              <ul class="ad-lista">
                @for (r of historico(); track r.id) {
                  <li>
                    <span class="ad-registro-quando">{{ dataHora(r.em) }}</span>
                    <span>{{ r.acao }} <span class="md-suave">· {{ r.por }}</span></span>
                  </li>
                }
              </ul>
            }
          </section>
        </div>
        }
        }
      } @else {
        <header class="ad-topo">
          <a class="ad-voltar" routerLink="/admin/empresas">← Empresas</a>
          <h1>Empresa não encontrada</h1>
        </header>
      }
    </main>
  `,
})
export class EmpresaDetalheComponent {
  readonly store = inject(AdminStore);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly empresa = computed(() => this.store.porId(this.id));
  readonly historico = computed(() => this.store.registro().filter((r) => r.empresaId === this.id));
  readonly rotulo = ROTULO_SITUACAO;

  readonly aba = signal<Aba>('resumo');
  readonly abas = computed(() => {
    const e = this.empresa();
    return [
      { id: 'resumo' as Aba, rotulo: 'Resumo', qtd: null },
      { id: 'dados' as Aba, rotulo: 'Dados', qtd: null },
      { id: 'atendentes' as Aba, rotulo: 'Atendentes', qtd: e ? `${e.atendentesAtivos}/${e.limiteAtendentes}` : null },
      { id: 'frases' as Aba, rotulo: 'Frases', qtd: e ? String(e.frases.length) : null },
      ...(this.store.souDono() ? [{ id: 'financeiro' as Aba, rotulo: 'Financeiro', qtd: e ? this.atrasadas(e) : null }] : []),
      { id: 'relatorio' as Aba, rotulo: 'Relatório', qtd: null },
      { id: 'historico' as Aba, rotulo: 'Histórico', qtd: null },
    ];
  });

  readonly limite = signal(0);
  readonly planos = LISTA_PLANOS;
  readonly rotuloRecurso = ROTULO_RECURSO;
  readonly prontos = RECURSOS_PRONTOS;
  readonly reais = reais;
  readonly novoPlano = signal<PlanoId | null>(null);
  readonly novoValor = signal<number | null>(null);
  readonly obs = signal<string | null>(null);
  readonly acaoPendente = signal<Extract<Situacao, 'suspensa' | 'cancelada'> | null>(null);
  readonly motivo = signal('');
  readonly editando = signal<Edicao | null>(null);

  readonly podeSalvar = computed(() => {
    const ed = this.editando();
    return !!ed && !!ed.nomeFantasia.trim() && !!ed.respNome.trim() && emailValido(ed.respEmail);
  });

  /** Mostra "1 atrasada" na aba Financeiro quando houver atraso. */
  private atrasadas(e: Empresa): string | null {
    const n = e.faturas.filter((f) => situacaoFatura(f) === 'atrasada').length;
    return n ? `${n} atrasada${n > 1 ? 's' : ''}` : null;
  }

  segmento(e: Empresa): string {
    return SEGMENTOS[e.segmento].rotulo;
  }

  cnpj(e: Empresa): string {
    return e.pais === 'Brasil' ? formatarCnpj(e.cnpj) : e.cnpj;
  }

  uso(e: Empresa): number {
    return Math.min(100, Math.round((e.atendentesAtivos / Math.max(e.limiteAtendentes, 1)) * 100));
  }

  restante(iso: string): string {
    const d = diasAte(iso);
    if (d < 0) return 'acabou';
    if (d === 0) return 'acaba hoje';
    if (d === 1) return 'acaba amanhã';
    return `acaba em ${d} dias`;
  }

  data(iso: string): string {
    return dataBr(iso);
  }

  dataHora(iso: string): string {
    return dataHoraBr(iso);
  }

  emailOk(v: string): boolean {
    return emailValido(v);
  }

  texto(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }

  numero(ev: Event): number {
    const n = Number((ev.target as HTMLInputElement).value);
    return Number.isFinite(n) ? Math.round(n) : 0;
  }

  planoDe(e: Empresa): Plano {
    return PLANOS[e.plano ?? 'crescente'];
  }

  planoAlvo(e: Empresa): Plano {
    return PLANOS[this.novoPlano() ?? this.planoDe(e).id];
  }

  extras(e: Empresa): number {
    return Math.max(0, e.limiteAtendentes - this.planoDe(e).limites.acessos);
  }

  nomesExtras(e: Empresa): string {
    return (e.recursosExtras ?? []).map((r) => ROTULO_RECURSO[r]).join(', ');
  }

  /** Recursos que o plano atual não tem (podem ser liberados avulsos). */
  foraDoPlano(e: Empresa): Recurso[] {
    const doPlano = this.planoDe(e).recursos;
    return (Object.keys(ROTULO_RECURSO) as Recurso[]).filter((r) => !doPlano.includes(r));
  }

  descendo(e: Empresa): boolean {
    return this.planoAlvo(e).ordem < this.planoDe(e).ordem;
  }

  mudouPlano(e: Empresa): boolean {
    const plano = this.novoPlano() ?? this.planoDe(e).id;
    const valor = this.novoValor() ?? e.valorMensal;
    return valor >= 0 && (plano !== this.planoDe(e).id || valor !== e.valorMensal);
  }

  /** Ao escolher outro plano, o valor vem o sugerido do plano (pode ser ajustado). */
  escolherPlano(e: Empresa, ev: Event): void {
    const id = (ev.target as HTMLSelectElement).value as PlanoId;
    this.novoPlano.set(id);
    this.novoValor.set(id === this.planoDe(e).id ? e.valorMensal : PLANOS[id].precoSugerido);
  }

  valor(ev: Event): number {
    const n = Number((ev.target as HTMLInputElement).value);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }

  trocarPlano(e: Empresa): void {
    const ok = this.store.trocarPlano(e.id, this.novoPlano() ?? this.planoDe(e).id, this.novoValor() ?? e.valorMensal);
    if (ok) {
      this.novoPlano.set(null);
      this.novoValor.set(null);
    }
  }

  salvarLimite(e: Empresa): void {
    this.store.mudarLimite(e.id, this.limite());
  }

  pedirMotivo(acao: 'suspensa' | 'cancelada'): void {
    this.motivo.set('');
    this.acaoPendente.set(acao);
  }

  confirmar(e: Empresa, acao: 'suspensa' | 'cancelada'): void {
    this.store.mudarSituacao(e.id, acao, this.motivo());
    this.acaoPendente.set(null);
  }

  salvarObs(e: Empresa): void {
    const v = this.obs();
    if (v === null) return;
    this.store.salvarDados(e.id, { observacoes: v });
    this.obs.set(null);
  }

  comecarEdicao(e: Empresa): void {
    this.editando.set({
      nomeFantasia: e.nomeFantasia,
      razaoSocial: e.razaoSocial,
      cidade: e.cidade,
      estado: e.estado,
      endereco: e.endereco,
      telefone: e.telefone,
      emailContato: e.emailContato,
      respNome: e.responsavel.nome,
      respEmail: e.responsavel.email,
      respTelefone: e.responsavel.telefone,
    });
  }

  editar(c: keyof Edicao, ev: Event): void {
    const v = this.texto(ev);
    this.editando.update((ed) => (ed ? { ...ed, [c]: v } : ed));
  }

  salvarEdicao(e: Empresa): void {
    const ed = this.editando();
    if (!ed || !this.podeSalvar()) return;
    const { respNome, respEmail, respTelefone, ...resto } = ed;
    this.store.salvarDados(e.id, {
      ...resto,
      nomeFantasia: resto.nomeFantasia.trim(),
      responsavel: { nome: respNome.trim(), email: respEmail.trim().toLowerCase(), telefone: respTelefone },
    });
    this.editando.set(null);
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/empresas/empresa-detalhe.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/empresas" "apps/painel/src/app/plataforma/empresas"; cp 'apps/painel/src/app/plataforma/empresas/empresas.component.ts' "$BACKUP/apps/painel/src/app/plataforma/empresas/empresas.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/empresas/empresas.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  LISTA_SEGMENTOS,
  ROTULO_SITUACAO,
  SEGMENTOS,
  Situacao,
  diasAte,
  formatarCnpj,
  soDigitos,
} from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';
import { LISTA_PLANOS, PLANOS } from '../../compartilhado/planos';

/** /admin/empresas — todas as empresas clientes, com busca e filtros. */
@Component({
  selector: 'md-admin-empresas',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Empresas <span>· {{ lista().length }} de {{ store.empresas().length }}</span></h1>
        <span class="md-espaco"></span>
        <button type="button" class="md-btn" [disabled]="lista().length === 0" (click)="exportar()">Baixar planilha (CSV)</button>
        <a class="md-btn primario" routerLink="/admin/nova-empresa">Nova empresa</a>
      </header>

      <div class="ad-filtros">
        <label class="sr-only" for="ad-busca">Buscar empresa</label>
        <input
          id="ad-busca"
          type="search"
          placeholder="Buscar por nome, razão social, CNPJ, cidade ou responsável"
          [value]="busca()"
          (input)="busca.set(valor($event))"
        />
        <label class="sr-only" for="ad-filtro-situacao">Situação</label>
        <select id="ad-filtro-situacao" (change)="situacao.set(valor($event))">
          <option value="">Todas as situações</option>
          @for (s of situacoes; track s) {
            <option [value]="s">{{ rotulo[s] }}</option>
          }
        </select>
        <label class="sr-only" for="ad-filtro-plano">Plano</label>
        <select id="ad-filtro-plano" (change)="plano.set(valor($event))">
          <option value="">Todos os planos</option>
          @for (p of planos; track p.id) {
            <option [value]="p.id">{{ p.nome }}</option>
          }
        </select>
        <label class="sr-only" for="ad-filtro-segmento">Segmento</label>
        <select id="ad-filtro-segmento" (change)="segmento.set(valor($event))">
          <option value="">Todos os segmentos</option>
          @for (s of segmentos; track s.valor) {
            <option [value]="s.valor">{{ s.rotulo }}</option>
          }
        </select>
      </div>

      <div class="ad-tabela-caixa">
        <table class="ad-tabela">
          <thead>
            <tr>
              <th>Empresa</th>
              <th>Plano</th>
              <th>Segmento</th>
              <th>Cidade</th>
              <th>Responsável</th>
              <th>Atendentes</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            @for (e of lista(); track e.id) {
              <tr (click)="abrir(e.id)">
                <td>
                  <a class="ad-nome" [routerLink]="['/admin/empresas', e.id]" (click)="$event.stopPropagation()">{{ e.nomeFantasia }}</a>
                  <span class="ad-sub">{{ cnpj(e.cnpj, e.pais) }}</span>
                </td>
                <td><span class="ad-plano-chip" [attr.data-plano]="e.plano ?? 'crescente'">{{ nomePlano(e.plano) }}</span></td>
                <td>{{ nomeSegmento(e.segmento) }}</td>
                <td>{{ e.cidade }}<span class="ad-sub">{{ e.estado }} · {{ e.pais }}</span></td>
                <td>{{ e.responsavel.nome }}<span class="ad-sub">{{ e.responsavel.email }}</span></td>
                <td>
                  <div class="ad-uso" [class.cheio]="e.atendentesAtivos >= e.limiteAtendentes">
                    <span class="ad-num">{{ e.atendentesAtivos }}/{{ e.limiteAtendentes }}</span>
                    <span class="ad-uso-barra" aria-hidden="true"><i [style.width.%]="uso(e.atendentesAtivos, e.limiteAtendentes)"></i></span>
                  </div>
                </td>
                <td>
                  <span [class]="'ad-situacao ' + e.situacao">{{ rotulo[e.situacao] }}</span>
                  @if (e.situacao === 'teste' && e.testeAte) {
                    <span class="ad-sub">{{ restante(e.testeAte) }}</span>
                  }
                  @if (!e.conviteAceito) {
                    <span class="ad-sub">Convite pendente</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="md-suave">Nenhuma empresa encontrada.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </main>
  `,
})
export class EmpresasComponent {
  readonly store = inject(AdminStore);
  private readonly router = inject(Router);

  readonly busca = signal('');
  readonly situacao = signal('');
  readonly segmento = signal('');
  readonly plano = signal('');
  readonly planos = LISTA_PLANOS;

  readonly rotulo = ROTULO_SITUACAO;
  readonly situacoes: Situacao[] = ['teste', 'ativa', 'suspensa', 'cancelada'];
  readonly segmentos = LISTA_SEGMENTOS;

  readonly lista = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    const digitos = soDigitos(termo);
    return this.store.empresas().filter((e) => {
      if (this.situacao() && e.situacao !== this.situacao()) return false;
      if (this.segmento() && e.segmento !== this.segmento()) return false;
      if (this.plano() && (e.plano ?? 'crescente') !== this.plano()) return false;
      if (!termo) return true;
      const texto = [e.nomeFantasia, e.razaoSocial, e.cidade, e.responsavel.nome, e.responsavel.email]
        .join(' ')
        .toLowerCase();
      return texto.includes(termo) || (digitos.length >= 3 && e.cnpj.includes(digitos));
    });
  });

  /** Planilha com as empresas da lista (respeita a busca e os filtros). Abre no Excel. */
  exportar(): void {
    const dono = this.store.souDono();
    const celula = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const cabecalho = [
      'Empresa', 'Razão social', 'CNPJ/Documento', 'Segmento', 'Cidade', 'Estado', 'País',
      'Responsável', 'E-mail do responsável', 'Telefone do responsável',
      'Plano', 'Situação', 'Cliente desde', 'Teste até', 'Acessos em uso', 'Limite de acessos', 'Frases',
      ...(dono ? ['Valor mensal', 'Dia do vencimento'] : []),
    ];
    const linhas = this.lista().map((e) => [
      e.nomeFantasia, e.razaoSocial, this.cnpj(e.cnpj, e.pais), SEGMENTOS[e.segmento].rotulo, e.cidade, e.estado, e.pais,
      e.responsavel.nome, e.responsavel.email, e.responsavel.telefone,
      this.nomePlano(e.plano), ROTULO_SITUACAO[e.situacao], e.inicio.split('-').reverse().join('/'), e.testeAte ? e.testeAte.split('-').reverse().join('/') : '',
      e.atendentesAtivos, e.limiteAtendentes, e.frases.length,
      ...(dono ? [e.valorMensal.toFixed(2).replace('.', ','), e.diaVencimento] : []),
    ]);
    const csv = '\uFEFF' + [cabecalho, ...linhas].map((l) => l.map(celula).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `empresas-moondesk-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  abrir(id: string): void {
    void this.router.navigate(['/admin/empresas', id]);
  }

  cnpj(v: string, pais: string): string {
    return pais === 'Brasil' ? formatarCnpj(v) : v;
  }

  nomePlano(p: keyof typeof PLANOS | undefined): string {
    return PLANOS[p ?? 'crescente'].nome;
  }

  nomeSegmento(s: keyof typeof SEGMENTOS): string {
    return SEGMENTOS[s].rotulo;
  }

  uso(ativos: number, limite: number): number {
    return Math.min(100, Math.round((ativos / Math.max(limite, 1)) * 100));
  }

  restante(iso: string): string {
    const d = diasAte(iso);
    if (d < 0) return 'teste acabou';
    if (d === 0) return 'acaba hoje';
    return `${d} ${d === 1 ? 'dia' : 'dias'} de teste`;
  }

  valor(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/empresas/empresas.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/paginas" "apps/painel/src/app/plataforma/paginas"; cp 'apps/painel/src/app/plataforma/paginas/visao-geral.component.ts' "$BACKUP/apps/painel/src/app/plataforma/paginas/visao-geral.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/paginas/visao-geral.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../compartilhado/auth.service';
import { SEGMENTOS, reais, dataHoraBr, diasAte } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

/** /admin — números da plataforma e o que precisa de atenção hoje. */
@Component({
  selector: 'md-admin-visao-geral',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Olá, {{ nome() }} <span>· plataforma MoonDesk</span></h1>
        <span class="md-espaco"></span>
        <a class="md-btn primario" routerLink="/admin/nova-empresa">Nova empresa</a>
      </header>

      <section class="ad-numeros" aria-label="Números da plataforma">
        <div class="ad-numero"><strong>{{ i().ativas }}</strong><span>Empresas ativas</span></div>
        <div class="ad-numero"><strong>{{ i().emTeste }}</strong><span>Em teste grátis</span></div>
        <div class="ad-numero"><strong>{{ i().suspensas }}</strong><span>Suspensas</span></div>
        <div class="ad-numero"><strong>{{ i().atendentes }}</strong><span>Atendentes usando</span></div>
        <div class="ad-numero"><strong>{{ reais(store.financeiro().mrr) }}</strong><span>Faturamento mensal</span></div>
        <div class="ad-numero">
          <strong [style.color]="store.financeiro().atrasado > 0 ? 'var(--md-alarme)' : null">{{ reais(store.financeiro().atrasado) }}</strong>
          <span>Em atraso</span>
        </div>
      </section>

      <div class="ad-grade">
        <section class="ad-cartao">
          <h2>Testes acabando <span class="md-suave">· até 3 dias</span></h2>
          @if (i().testesAcabando.length === 0) {
            <p class="ad-vazio">Nenhum teste acabando.</p>
          } @else {
            <ul class="ad-lista">
              @for (e of i().testesAcabando; track e.id) {
                <li>
                  <a [routerLink]="['/admin/empresas', e.id]">{{ e.nomeFantasia }}</a>
                  <span class="md-espaco"></span>
                  <span class="md-suave">{{ quando(e.testeAte!) }}</span>
                </li>
              }
            </ul>
          }
        </section>

        <section class="ad-cartao">
          <h2>Convites não aceitos</h2>
          @if (i().convitesPendentes.length === 0) {
            <p class="ad-vazio">Todos os responsáveis já entraram.</p>
          } @else {
            <ul class="ad-lista">
              @for (e of i().convitesPendentes; track e.id) {
                <li>
                  <a [routerLink]="['/admin/empresas', e.id]">{{ e.nomeFantasia }}</a>
                  <span class="md-suave">{{ e.responsavel.email }}</span>
                  <span class="md-espaco"></span>
                  <button type="button" class="md-btn pequeno" (click)="store.reenviarConvite(e.id)">Reenviar</button>
                </li>
              }
            </ul>
          }
        </section>

        <section class="ad-cartao">
          <h2>No limite de atendentes</h2>
          @if (i().noLimite.length === 0) {
            <p class="ad-vazio">Nenhuma empresa no limite.</p>
          } @else {
            <ul class="ad-lista">
              @for (e of i().noLimite; track e.id) {
                <li>
                  <a [routerLink]="['/admin/empresas', e.id]">{{ e.nomeFantasia }}</a>
                  <span class="md-espaco"></span>
                  <span class="ad-num md-suave">{{ e.atendentesAtivos }} de {{ e.limiteAtendentes }}</span>
                </li>
              }
            </ul>
          }
        </section>

        <section class="ad-cartao">
          <h2>Por plano <span class="md-espaco"></span><a class="md-btn pequeno" routerLink="/admin/planos">Ver os planos</a></h2>
          <ul class="ad-lista">
            @for (p of store.indicadores().porPlano; track p.plano.id) {
              <li>
                <span class="ad-plano-chip" [attr.data-plano]="p.plano.id">{{ p.plano.nome }}</span>
                <span class="md-espaco"></span>
                <span class="ad-num">{{ p.empresas }} {{ p.empresas === 1 ? 'empresa' : 'empresas' }}</span>
                @if (store.souDono()) {
                  <span class="ad-num md-suave">· {{ reaisPlano(p.faturamento) }}/mês</span>
                }
              </li>
            }
          </ul>
        </section>

        <section class="ad-cartao">
          <h2>Por segmento</h2>
          <ul class="ad-lista">
            @for (s of porSegmento(); track s.rotulo) {
              <li>
                <span>{{ s.rotulo }}</span>
                <span class="md-espaco"></span>
                <span class="ad-num md-suave">{{ s.qtd }}</span>
              </li>
            }
          </ul>
        </section>

        <section class="ad-cartao">
          <h2>Últimas ações</h2>
          <ul class="ad-lista">
            @for (r of ultimas(); track r.id) {
              <li>
                <span class="ad-registro-quando">{{ dataHora(r.em) }}</span>
                <span>{{ r.empresaNome }} — {{ r.acao }}</span>
              </li>
            }
          </ul>
          <a class="md-suave" routerLink="/admin/registro">Ver o registro completo</a>
        </section>
      </div>

      <p class="md-suave">
        A equipe MoonDesk vê só dados de contrato e de uso. As conversas de cada empresa ficam fechadas para a plataforma.
      </p>
    </main>
  `,
})
export class VisaoGeralComponent {
  reaisPlano(v: number): string {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  readonly store = inject(AdminStore);
  private readonly auth = inject(AuthService);

  readonly i = this.store.indicadores;
  readonly reais = reais;
  readonly nome = computed(() => (this.auth.perfil()?.nome ?? '').split(' ')[0]);
  readonly ultimas = computed(() => this.store.registro().slice(0, 5));
  readonly porSegmento = computed(() => {
    const contagem = new Map<string, number>();
    for (const e of this.store.empresas()) {
      if (e.situacao === 'cancelada') continue;
      const r = SEGMENTOS[e.segmento].rotulo;
      contagem.set(r, (contagem.get(r) ?? 0) + 1);
    }
    return [...contagem.entries()].map(([rotulo, qtd]) => ({ rotulo, qtd })).sort((a, b) => b.qtd - a.qtd);
  });

  quando(iso: string): string {
    const d = diasAte(iso);
    if (d < 0) return 'acabou';
    if (d === 0) return 'acaba hoje';
    if (d === 1) return 'acaba amanhã';
    return `acaba em ${d} dias`;
  }

  dataHora(iso: string): string {
    return dataHoraBr(iso);
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/paginas/visao-geral.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/paginas" "apps/painel/src/app/plataforma/paginas"; cp 'apps/painel/src/app/plataforma/paginas/planos.component.ts' "$BACKUP/apps/painel/src/app/plataforma/paginas/planos.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/paginas/planos.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  ChaveLimite,
  LISTA_PLANOS,
  RECURSOS_PRONTOS,
  ROTULO_LIMITE,
  ROTULO_RECURSO,
  Recurso,
  textoLimite,
} from '../../compartilhado/planos';
import { reais } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

/**
 * /admin/planos — o que cada plano tem e até onde vai.
 * Só leitura: o catálogo fica em compartilhado/planos.ts, o mesmo que o painel da empresa usa.
 */
@Component({
  selector: 'md-admin-planos',
  host: { class: 'md-pagina' },
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Planos <span>· {{ planos.length }}</span></h1>
      </header>
      <p class="md-suave" style="margin: 0">
        O plano escolhido no contrato define o que a empresa pode usar e os limites. Avulsos e acessos extras são ajustados na
        página de cada empresa. Tudo que não está nesta lista, todo plano tem (atendimento, SLA em lua, modo flutuante, rastreio).
      </p>

      <div class="ad-tabela-caixa">
        <table class="ad-tabela ad-tabela-planos">
          <thead>
            <tr>
              <th></th>
              @for (p of planos; track p.id) {
                <th>
                  <span class="ad-plano-chip" [attr.data-plano]="p.id">{{ p.nome }}</span>
                </th>
              }
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Preço sugerido</td>
              @for (p of planos; track p.id) {
                <td class="ad-num">{{ reais(p.precoSugerido) }}/mês</td>
              }
            </tr>
            <tr>
              <td>Empresas neste plano</td>
              @for (p of porPlano(); track p.plano.id) {
                <td class="ad-num">{{ p.empresas }}</td>
              }
            </tr>
            <tr>
              <td>Para quem</td>
              @for (p of planos; track p.id) {
                <td>{{ p.publico }}</td>
              }
            </tr>
            <tr class="ad-grupo"><td [attr.colspan]="planos.length + 1">Limites</td></tr>
            @for (c of chavesLimite; track c) {
              <tr>
                <td>{{ rotuloLimite[c] }}</td>
                @for (p of planos; track p.id) {
                  <td class="ad-num">{{ texto(c, p.limites[c]) }}</td>
                }
              </tr>
            }
            <tr class="ad-grupo"><td [attr.colspan]="planos.length + 1">Recursos</td></tr>
            @for (r of recursos; track r) {
              <tr>
                <td>
                  {{ rotuloRecurso[r] }}
                  @if (!prontos.includes(r)) {
                    <span class="md-suave">· em breve</span>
                  }
                </td>
                @for (p of planos; track p.id) {
                  <td [attr.aria-label]="p.recursos.includes(r) ? 'tem' : 'não tem'">{{ p.recursos.includes(r) ? '✓' : '—' }}</td>
                }
              </tr>
            }
            <tr>
              <td>Suporte</td>
              @for (p of planos; track p.id) {
                <td>{{ p.suporte }}</td>
              }
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  `,
  styles: [
    `
      .ad-tabela-planos td:not(:first-child),
      .ad-tabela-planos th:not(:first-child) {
        text-align: center;
      }
      .ad-tabela-planos tbody tr {
        cursor: default;
      }
      .ad-tabela-planos .ad-grupo td {
        font-weight: 600;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--md-texto-suave);
        background: var(--md-elevado);
      }
    `,
  ],
})
export class PlanosComponent {
  private readonly store = inject(AdminStore);

  readonly planos = LISTA_PLANOS;
  readonly porPlano = computed(() => this.store.indicadores().porPlano);
  readonly chavesLimite = Object.keys(ROTULO_LIMITE) as ChaveLimite[];
  readonly rotuloLimite = ROTULO_LIMITE;
  readonly recursos = Object.keys(ROTULO_RECURSO) as Recurso[];
  readonly rotuloRecurso = ROTULO_RECURSO;
  readonly prontos = RECURSOS_PRONTOS;
  readonly reais = reais;

  texto(c: ChaveLimite, v: number | null): string {
    return textoLimite(c, v);
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/paginas/planos.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/paginas" "apps/painel/src/app/plataforma/paginas"; cp 'apps/painel/src/app/plataforma/paginas/configuracoes-plataforma.component.ts' "$BACKUP/apps/painel/src/app/plataforma/paginas/configuracoes-plataforma.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/paginas/configuracoes-plataforma.component.ts' <<'__MOONDESK_FIM__'
import { LISTA_PLANOS, planoValido } from '../../compartilhado/planos';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ConfigPlataforma, LISTA_SEGMENTOS, Segmento } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

type CampoNumero = 'diasTeste' | 'limitePadrao' | 'valorPadrao' | 'diaVencimentoPadrao' | 'alertaTesteDias' | 'alertaConviteDias';

/** /admin/configuracoes — padrões da plataforma e modelos de cada segmento. Só o Dono. */
@Component({
  selector: 'md-admin-configuracoes',
  host: { class: 'md-pagina' },
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Configurações da plataforma</h1>
        <span class="md-espaco"></span>
        @if (alterado()) {
          <button type="button" class="md-btn" (click)="descartar()">Descartar</button>
        }
        <button type="button" class="md-btn primario" [disabled]="!alterado() || !!erro()" (click)="salvar()">Salvar</button>
      </header>
      @if (erro()) {
        <div class="ad-alerta perigo" role="alert">{{ erro() }}</div>
      }

      <div class="ad-grade">
        <section class="ad-cartao">
          <h2>Novas empresas</h2>
          <div class="ad-form" style="grid-template-columns: repeat(2, 1fr)">
            <label class="ad-campo">
              <span>Dias de teste grátis</span>
              <input type="number" min="1" max="90" [value]="c().diasTeste" (input)="numero('diasTeste', $event)" />
            </label>
            <label class="ad-campo">
              <span>Plano do teste grátis</span>
              <select [value]="c().planoTeste" (change)="escolherPlanoTeste($event)">
                @for (p of planos; track p.id) {
                  <option [value]="p.id">{{ p.nome }}</option>
                }
              </select>
              <small>Já vem escolhido na Nova empresa; acessos e valor vêm do plano.</small>
            </label>
            <label class="ad-campo">
              <span>Dia de vencimento padrão</span>
              <input type="number" min="1" max="28" [value]="c().diaVencimentoPadrao" (input)="numero('diaVencimentoPadrao', $event)" />
            </label>
          </div>
        </section>

        <section class="ad-cartao">
          <h2>Alertas e automações</h2>
          <div class="ad-form" style="grid-template-columns: repeat(2, 1fr)">
            <label class="ad-campo">
              <span>Avisar fim do teste com</span>
              <input type="number" min="1" max="30" [value]="c().alertaTesteDias" (input)="numero('alertaTesteDias', $event)" />
              <small>dias de antecedência</small>
            </label>
            <label class="ad-campo">
              <span>Convite parado há mais de</span>
              <input type="number" min="1" max="30" [value]="c().alertaConviteDias" (input)="numero('alertaConviteDias', $event)" />
              <small>dias</small>
            </label>
            <label class="ad-opcao-linha">
              <input type="checkbox" [checked]="c().suspenderAoVencer" (change)="alternarSuspender($event)" />
              Suspender a empresa sozinho quando o teste grátis acabar
            </label>
          </div>
        </section>
      </div>

      <section class="ad-cartao">
        <h2>
          Modelos por segmento
          <span class="md-suave">· o que cada empresa nova já recebe</span>
          <span class="md-espaco"></span>
          <button type="button" class="md-btn pequeno" (click)="store.restaurarModelos(); descartar()">Restaurar originais</button>
        </h2>

        <div class="ad-segmentos" role="group" aria-label="Segmento">
          @for (s of segmentos; track s.valor) {
            <button type="button" [attr.aria-pressed]="seg() === s.valor" (click)="seg.set(s.valor)">{{ s.rotulo }}</button>
          }
        </div>

        @let m = c().segmentos[seg()];
        <div class="ad-grade">
          <div class="ad-campo">
            <span>Setores</span>
            <div class="ad-acoes">
              @for (x of m.setores; track x; let i = $index) {
                <span class="ad-chip">{{ x }} <button type="button" [attr.aria-label]="'Remover ' + x" (click)="remover('setores', i)">×</button></span>
              }
            </div>
            <div class="ad-com-botao">
              <input #novoSetor placeholder="Novo setor" (keydown.enter)="adicionar('setores', novoSetor)" />
              <button type="button" class="md-btn pequeno" (click)="adicionar('setores', novoSetor)">Adicionar</button>
            </div>
          </div>
          <div class="ad-campo">
            <span>Motivos de fechamento</span>
            <div class="ad-acoes">
              @for (x of m.motivos; track x; let i = $index) {
                <span class="ad-chip">{{ x }} <button type="button" [attr.aria-label]="'Remover ' + x" (click)="remover('motivos', i)">×</button></span>
              }
            </div>
            <div class="ad-com-botao">
              <input #novoMotivo placeholder="Novo motivo" (keydown.enter)="adicionar('motivos', novoMotivo)" />
              <button type="button" class="md-btn pequeno" (click)="adicionar('motivos', novoMotivo)">Adicionar</button>
            </div>
          </div>
        </div>

        <div class="ad-campo">
          <span>Frases prontas</span>
          <ul class="ad-lista">
            @for (a of m.atalhos; track a.comando; let i = $index) {
              <li>
                <code class="ad-comando">{{ a.comando }}</code>
                <span class="ad-frase-texto" style="flex: 1">{{ a.conteudo }}</span>
                <button type="button" class="md-btn pequeno" (click)="removerFrase(i)">Remover</button>
              </li>
            } @empty {
              <li class="md-suave">Nenhuma frase neste modelo.</li>
            }
          </ul>
          <div class="ad-form" style="max-width: none">
            <label class="ad-campo ad-c2">
              <span class="sr-only">Comando</span>
              <input #cmd placeholder="/comando" />
            </label>
            <label class="ad-campo ad-c4">
              <span class="sr-only">Mensagem</span>
              <input #txt placeholder="Mensagem (pode usar {cliente_nome}, {protocolo}...)" />
            </label>
          </div>
          <div class="ad-acoes">
            <button type="button" class="md-btn pequeno" (click)="adicionarFrase(cmd, txt)">Adicionar frase</button>
          </div>
        </div>
        <p class="ad-vazio">Mudanças aqui valem para as próximas empresas. As que já existem não mudam.</p>
      </section>
    </main>
  `,
})
export class ConfiguracoesPlataformaComponent {
  readonly store = inject(AdminStore);
  readonly segmentos = LISTA_SEGMENTOS;

  /** Rascunho: só vai para a plataforma quando clicar em Salvar. */
  readonly c = signal<ConfigPlataforma>(structuredClone(this.store.config()));
  readonly seg = signal<Segmento>('varejo');
  readonly alterado = computed(() => JSON.stringify(this.c()) !== JSON.stringify(this.store.config()));

  readonly erro = computed(() => {
    const c = this.c();
    if (!(c.diasTeste >= 1 && c.diasTeste <= 90)) return 'Dias de teste: entre 1 e 90.';
    if (!(c.limitePadrao >= 1 && c.limitePadrao <= 500)) return 'Limite padrão: entre 1 e 500.';
    if (!(c.valorPadrao >= 0)) return 'Valor padrão inválido.';
    if (!(c.diaVencimentoPadrao >= 1 && c.diaVencimentoPadrao <= 28)) return 'Dia de vencimento: entre 1 e 28.';
    if (!(c.alertaTesteDias >= 1 && c.alertaTesteDias <= 30)) return 'Aviso do teste: entre 1 e 30 dias.';
    if (!(c.alertaConviteDias >= 1 && c.alertaConviteDias <= 30)) return 'Aviso de convite: entre 1 e 30 dias.';
    return null;
  });

  readonly planos = LISTA_PLANOS;

  escolherPlanoTeste(ev: Event): void {
    const v = (ev.target as HTMLSelectElement).value;
    if (planoValido(v)) this.c.update((c) => ({ ...c, planoTeste: v }));
  }

  numero(campo: CampoNumero, ev: Event): void {
    const n = Number((ev.target as HTMLInputElement).value);
    const v = !Number.isFinite(n) ? 0 : campo === 'valorPadrao' ? Math.round(n * 100) / 100 : Math.round(n);
    this.c.update((c) => ({ ...c, [campo]: v }));
  }

  alternarSuspender(ev: Event): void {
    const v = (ev.target as HTMLInputElement).checked;
    this.c.update((c) => ({ ...c, suspenderAoVencer: v }));
  }

  adicionar(lista: 'setores' | 'motivos', input: HTMLInputElement): void {
    const v = input.value.trim();
    if (!v) return;
    this.mudarModelo((m) => (m[lista].includes(v) ? m : { ...m, [lista]: [...m[lista], v] }));
    input.value = '';
  }

  remover(lista: 'setores' | 'motivos', i: number): void {
    this.mudarModelo((m) => ({ ...m, [lista]: m[lista].filter((_, j) => j !== i) }));
  }

  adicionarFrase(cmd: HTMLInputElement, txt: HTMLInputElement): void {
    const comando = '/' + cmd.value.trim().toLowerCase().replace(/^\//, '').replace(/[^a-z0-9_-]/g, '');
    const conteudo = txt.value.trim();
    if (comando.length < 3 || !conteudo) return;
    this.mudarModelo((m) =>
      m.atalhos.some((a) => a.comando === comando) ? m : { ...m, atalhos: [...m.atalhos, { comando, conteudo }] },
    );
    cmd.value = '';
    txt.value = '';
  }

  removerFrase(i: number): void {
    this.mudarModelo((m) => ({ ...m, atalhos: m.atalhos.filter((_, j) => j !== i) }));
  }

  salvar(): void {
    if (this.erro()) return;
    this.store.salvarConfig(this.c());
  }

  descartar(): void {
    this.c.set(structuredClone(this.store.config()));
  }

  private mudarModelo(fn: (m: ConfigPlataforma['segmentos'][Segmento]) => ConfigPlataforma['segmentos'][Segmento]): void {
    const s = this.seg();
    this.c.update((c) => ({ ...c, segmentos: { ...c.segmentos, [s]: fn(c.segmentos[s]) } }));
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/paginas/configuracoes-plataforma.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/empresa/gestao/conta" "apps/painel/src/app/empresa/gestao/conta"; cp 'apps/painel/src/app/empresa/gestao/conta/conta.component.ts' "$BACKUP/apps/painel/src/app/empresa/gestao/conta/conta.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/empresa/gestao/conta/conta.component.ts' <<'__MOONDESK_FIM__'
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
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/empresa/gestao/conta/conta.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/empresa/gestao/configuracoes" "apps/painel/src/app/empresa/gestao/configuracoes"; cp 'apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.ts' "$BACKUP/apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../compartilhado/auth.service';
import { ChamadosStore } from '../../../compartilhado/chamados.store';
import { ConfigStore, novoId } from '../../../compartilhado/config.store';
import { CadeadoComponent } from '../../../compartilhado/componentes/cadeado.component';
import { Atalho, Atendente, CORES, Cor, Papel, Prioridade, ROTULO_PAPEL, ROTULO_PRIORIDADE } from '../../../compartilhado/models';

type AbaConfig = 'atalhos' | 'sla' | 'setores' | 'etiquetas' | 'motivos' | 'horario' | 'equipe';

const ROTULO_COR: Record<Cor, string> = {
  gray: 'Cinza',
  red: 'Vermelho',
  orange: 'Laranja',
  yellow: 'Amarelo',
  green: 'Verde',
  teal: 'Turquesa',
  blue: 'Azul',
  purple: 'Roxo',
  magenta: 'Rosa',
};

@Component({
  selector: 'md-configuracoes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  imports: [CadeadoComponent],
  templateUrl: './configuracoes.component.html',
})
export class ConfiguracoesComponent {
  readonly config = inject(ConfigStore);
  private readonly store = inject(ChamadosStore);
  private readonly auth = inject(AuthService);

  @ViewChild('conteudoAtalho') conteudoAtalho?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('mensagemFora') mensagemFora?: ElementRef<HTMLTextAreaElement>;

  private readonly todasAbas: { id: AbaConfig; rotulo: string }[] = [
    { id: 'atalhos', rotulo: 'Atalhos' },
    { id: 'sla', rotulo: 'SLA' },
    { id: 'setores', rotulo: 'Setores' },
    { id: 'etiquetas', rotulo: 'Etiquetas' },
    { id: 'motivos', rotulo: 'Motivos' },
    { id: 'horario', rotulo: 'Horário' },
    { id: 'equipe', rotulo: 'Equipe' },
  ];
  /** O supervisor cuida só do operacional: atalhos, etiquetas, motivos e atendentes. */
  readonly abas = computed(() =>
    this.auth.pode().configCompleta
      ? this.todasAbas
      : this.todasAbas.filter((a) => ['atalhos', 'etiquetas', 'motivos', 'equipe'].includes(a.id)),
  );
  readonly aba = signal<AbaConfig>('atalhos');

  readonly cores = CORES.map((c) => ({ valor: c, rotulo: ROTULO_COR[c] }));
  /** Papéis que quem está logado pode dar: o gestor dá qualquer um, o supervisor só "Atendente". */
  readonly papeis = computed(() =>
    (this.auth.pode().equipeCompleta ? (['atendente', 'supervisor', 'admin'] as Papel[]) : (['atendente'] as Papel[]))
      // Sem o modo supervisor no plano, não existe o papel de supervisor
      .filter((valor) => valor !== 'supervisor' || this.config.tem('supervisor'))
      .map((valor) => ({ valor, rotulo: ROTULO_PAPEL[valor] })),
  );
  readonly rotuloPapel = ROTULO_PAPEL;
  readonly rotuloPrioridade = ROTULO_PRIORIDADE;
  readonly variaveis = ['saudacao', 'cliente_nome', 'atendente', 'empresa', 'protocolo', 'link_rastreio'].map((nome) => ({
    nome,
    rotulo: `{${nome}}`,
  }));

  // ------------------------------------------------------------ atalhos

  readonly atalho = signal<Atalho | null>(null);
  readonly erroAtalho = signal<string | null>(null);

  readonly previa = computed(() => {
    const a = this.atalho();
    const exemplo = this.store.selecionado() ?? this.store.chamados()[0];
    return a && exemplo ? this.store.renderizarAtalho(a, exemplo) : '';
  });

  novoAtalho(): void {
    this.erroAtalho.set(null);
    this.atalho.set({ id: novoId(), comando: '', descricao: '', conteudo: '', escopo: 'empresa' });
  }

  editarAtalho(a: Atalho): void {
    this.erroAtalho.set(null);
    this.atalho.set({ ...a });
  }

  campoAtalho(campo: 'comando' | 'descricao' | 'conteudo', e: Event): void {
    let valor = (e.target as HTMLInputElement).value;
    if (campo === 'comando') valor = valor.toLowerCase().replace(/^\//, '').replace(/[^a-z0-9_-]/g, '');
    this.atalho.update((a) => (a ? { ...a, [campo]: valor } : a));
  }

  escopoAtalho(e: Event): void {
    const escopo = (e.target as HTMLSelectElement).value as Atalho['escopo'];
    this.atalho.update((a) => (a ? { ...a, escopo, setor: escopo === 'setor' ? (a.setor ?? this.config.setores()[0]?.nome) : undefined } : a));
  }

  setorAtalho(e: Event): void {
    const setor = (e.target as HTMLSelectElement).value;
    this.atalho.update((a) => (a ? { ...a, setor } : a));
  }

  inserirVariavel(v: string): void {
    const campo = this.conteudoAtalho?.nativeElement;
    const a = this.atalho();
    if (!a) return;
    const trecho = `{${v}}`;
    const inicio = campo?.selectionStart ?? a.conteudo.length;
    const fim = campo?.selectionEnd ?? a.conteudo.length;
    this.atalho.set({ ...a, conteudo: a.conteudo.slice(0, inicio) + trecho + a.conteudo.slice(fim) });
    setTimeout(() => {
      campo?.focus();
      campo?.setSelectionRange(inicio + trecho.length, inicio + trecho.length);
    });
  }

  salvarAtalho(): void {
    const a = this.atalho();
    if (!a) return;
    if (!a.comando) return this.erroAtalho.set('Informe o comando, por exemplo: bomdia');
    if (!a.conteudo.trim()) return this.erroAtalho.set('Escreva o texto do atalho.');
    const repetido = this.config.atalhosVisiveis().some((x) => x.id !== a.id && x.comando === a.comando && x.escopo === a.escopo);
    if (repetido) return this.erroAtalho.set(`Já existe um atalho /${a.comando} nesse escopo.`);

    const erro = this.config.salvarAtalho({ ...a, descricao: a.descricao.trim(), conteudo: a.conteudo.trim() });
    if (erro) return this.erroAtalho.set(erro);
    this.atalho.set(null);
    this.store.avisar(`Atalho /${a.comando} salvo.`);
  }

  removerAtalho(a: Atalho): void {
    this.config.removerAtalho(a.id);
    if (this.atalho()?.id === a.id) this.atalho.set(null);
    this.store.avisar(`Atalho /${a.comando} removido.`);
  }

  escopoTexto(a: Atalho): string {
    return a.escopo === 'empresa' ? 'Toda a empresa' : a.escopo === 'setor' ? `Setor ${a.setor}` : 'Só meu';
  }

  // ---------------------------------------------------------------- SLA

  horas(min: number): number {
    return Math.round((min / 60) * 10) / 10;
  }

  mudarSla(p: Prioridade, campo: 'primeiraRespostaMin' | 'resolucaoMin', e: Event): void {
    const valor = Number((e.target as HTMLInputElement).value.replace(',', '.'));
    this.config.definirPolitica(p, campo, campo === 'resolucaoMin' ? valor * 60 : valor);
  }

  // ------------------------------------------------- setores e etiquetas

  readonly novoNome = signal('');
  readonly novaCor = signal<Cor>('blue');

  adicionarSetor(): void {
    const erro = this.config.adicionarSetor(this.novoNome(), this.novaCor());
    if (erro) return this.store.avisar(erro);
    this.novoNome.set('');
  }

  adicionarMotivo(): void {
    this.config.adicionarMotivo(this.novoNome());
    this.novoNome.set('');
  }

  usosDoMotivo(motivo: string): number {
    return this.store.chamados().filter((c) => c.fechamento?.motivo === motivo).length;
  }

  alternarSlaEtiqueta(id: string, e: Event): void {
    const ligado = (e.target as HTMLInputElement).checked;
    this.config.definirSlaEtiqueta(id, ligado ? { primeiraRespostaMin: 5, resolucaoMin: 60 } : null);
  }

  mudarSlaEtiqueta(id: string, campo: 'primeiraRespostaMin' | 'resolucaoMin', e: Event): void {
    const atual = this.config.etiqueta(id)?.sla;
    if (!atual) return;
    const n = Math.max(1, Math.round(Number((e.target as HTMLInputElement).value) || 0));
    this.config.definirSlaEtiqueta(id, { ...atual, [campo]: n });
  }

  adicionarEtiqueta(): void {
    const erro = this.config.adicionarEtiqueta(this.novoNome(), this.novaCor());
    if (erro) return this.store.avisar(erro);
    this.novoNome.set('');
  }

  atendentesDoSetor(nome: string): number {
    return this.config.equipe().filter((a) => a.ativo && a.setores.includes(nome)).length;
  }

  // ------------------------------------------------------------ horário

  readonly variaveisFora = ['proxima_abertura', 'empresa'].map((nome) => ({ nome, rotulo: `{${nome}}` }));
  readonly abertoAgora = computed(() => this.config.estaAberto(new Date(this.store.agora())));
  readonly proximaAbertura = computed(() => this.config.textoProximaAbertura(new Date(this.store.agora())));
  readonly previaForaHorario = computed(() => {
    void this.config.horarios();
    return this.config.renderizarForaHorario(new Date(this.store.agora()));
  });

  inserirVariavelFora(v: string): void {
    const campo = this.mensagemFora?.nativeElement;
    const atual = this.config.mensagemForaHorario();
    const trecho = `{${v}}`;
    const inicio = campo?.selectionStart ?? atual.length;
    const fim = campo?.selectionEnd ?? atual.length;
    this.config.mensagemForaHorario.set(atual.slice(0, inicio) + trecho + atual.slice(fim));
    setTimeout(() => {
      campo?.focus();
      campo?.setSelectionRange(inicio + trecho.length, inicio + trecho.length);
    });
  }

  simularCliente(): void {
    this.store.simularCliente();
  }

  mudarHorario(dia: number, campo: 'inicio' | 'fim', e: Event): void {
    this.config.definirHorario(dia, { [campo]: (e.target as HTMLInputElement).value });
  }

  // -------------------------------------------------------------- equipe

  readonly convite = signal<{ nome: string; email: string; papel: Papel; setores: string[] } | null>(null);
  readonly erroConvite = signal<string | null>(null);

  abrirConvite(): void {
    this.erroConvite.set(null);
    this.convite.set({ nome: '', email: '', papel: 'atendente', setores: [] });
  }

  campoConvite(campo: 'nome' | 'email' | 'papel', e: Event): void {
    const valor = (e.target as HTMLInputElement).value;
    this.convite.update((c) => (c ? { ...c, [campo]: valor } : c));
  }

  alternarSetorConvite(setor: string): void {
    this.convite.update((c) =>
      c ? { ...c, setores: c.setores.includes(setor) ? c.setores.filter((s) => s !== setor) : [...c.setores, setor] } : c,
    );
  }

  enviarConvite(): void {
    const c = this.convite();
    if (!c) return;
    if (c.nome.trim().length < 2) return this.erroConvite.set('Informe o nome.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) return this.erroConvite.set('Informe um e-mail válido.');
    if (this.config.equipe().some((a) => a.email.toLowerCase() === c.email.trim().toLowerCase())) {
      return this.erroConvite.set('Esse e-mail já está na equipe.');
    }
    if (!c.setores.length) return this.erroConvite.set('Escolha pelo menos um setor.');

    if (c.papel === 'supervisor' && !this.config.tem('supervisor')) {
      return this.erroConvite.set(`O ${this.config.plano().nome} não tem o papel de supervisor.`);
    }
    if (!this.config.convidar(c.nome, c.email, c.papel, c.setores)) {
      return this.erroConvite.set(
        `O contrato permite ${this.config.contrato().limite} acessos e todos estão em uso. Desative alguém ou fale com a MoonDesk para aumentar.`,
      );
    }
    this.convite.set(null);
    this.store.avisar(`Convite enviado para ${c.email.trim()}. No primeiro acesso, a pessoa cria a própria senha.`);
  }

  mudarPapel(a: Atendente, e: Event): void {
    this.config.atualizarAtendente(a.id, { papel: (e.target as HTMLSelectElement).value as Papel });
  }

  alternarSetorAtendente(a: Atendente, setor: string): void {
    const setores = a.setores.includes(setor) ? a.setores.filter((s) => s !== setor) : [...a.setores, setor];
    this.config.atualizarAtendente(a.id, { setores });
  }

  alternarAtivo(a: Atendente): void {
    this.config.atualizarAtendente(a.id, { ativo: !a.ativo });
    this.store.avisar(a.ativo ? `${a.nome} foi desativado e não entra mais no painel.` : `${a.nome} foi reativado.`);
  }

  /** Supervisor mexe só em atendentes; gestor mexe em todos (menos em si mesmo). */
  podeEditar(a: Atendente): boolean {
    return !this.souEu(a) && (this.auth.pode().equipeCompleta || a.papel === 'atendente');
  }

  podeMudarPapel(a: Atendente): boolean {
    return !this.souEu(a) && this.auth.pode().equipeCompleta;
  }

  souEu(a: Atendente): boolean {
    return a.id === this.store.eu.id;
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  marcado(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/empresa/gestao/configuracoes" "apps/painel/src/app/empresa/gestao/configuracoes"; cp 'apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.html' "$BACKUP/apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.html" 2>/dev/null || true
cat > 'apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.html' <<'__MOONDESK_FIM__'
<main class="md-main">
  <header class="md-topo">
    <h1 class="md-titulo">Configurações <span>· {{ config.empresa() }}</span></h1>
  </header>

  <nav class="md-abas-pagina" role="tablist" aria-label="Seções das configurações">
    @for (a of abas(); track a.id) {
      <button
        type="button"
        role="tab"
        class="md-aba"
        [class.ativa]="aba() === a.id"
        [attr.aria-selected]="aba() === a.id"
        (click)="aba.set(a.id); novoNome.set('')"
      >
        {{ a.rotulo }}
      </button>
    }
  </nav>

  <div class="md-config-conteudo">
    @switch (aba()) {
      @case ('atalhos') {
        <div class="md-config-grade">
          <section class="md-col md-cartao">
            <div class="md-cartao-topo">
              <div>
                <h2 class="md-subtitulo">Atalhos</h2>
                <p class="md-suave">Digite / no chat para usar. As variáveis entre chaves são trocadas sozinhas.</p>
                @if (config.limite('atalhosEmpresa') !== null) {
                  <p class="md-dica">
                    {{ config.uso().atalhosEmpresa }} de {{ config.limite('atalhosEmpresa') }} atalhos da empresa no {{ config.plano().nome }}. Os "Só eu" não contam.
                  </p>
                }
              </div>
              <button type="button" class="md-btn primario" (click)="novoAtalho()">Novo atalho</button>
            </div>
            <ul class="md-linhas">
              @for (a of config.atalhosVisiveis(); track a.id) {
                <li class="md-linha" [class.selecionada]="atalho()?.id === a.id">
                  <button type="button" class="md-linha-principal" (click)="editarAtalho(a)">
                    <span class="md-cmd">/{{ a.comando }}</span>
                    <span>{{ a.descricao || a.conteudo }}</span>
                    <span class="md-suave">{{ escopoTexto(a) }}</span>
                  </button>
                  <button type="button" class="md-icone-btn" (click)="removerAtalho(a)" [attr.aria-label]="'Remover /' + a.comando">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                    </svg>
                  </button>
                </li>
              }
            </ul>
          </section>

          @if (atalho(); as a) {
            <section class="md-col md-cartao" aria-label="Editar atalho">
              <h2 class="md-subtitulo">{{ a.comando ? '/' + a.comando : 'Novo atalho' }}</h2>

              <label class="md-campo">
                Comando
                <span class="md-prefixo">
                  <span>/</span>
                  <input [value]="a.comando" (input)="campoAtalho('comando', $event)" placeholder="bomdia" maxlength="32" />
                </span>
              </label>
              <label class="md-campo">
                Descrição (aparece na lista ao digitar /)
                <input [value]="a.descricao" (input)="campoAtalho('descricao', $event)" placeholder="Saudação com o nome do cliente" />
              </label>
              <label class="md-campo">
                Texto
                <textarea #conteudoAtalho rows="5" [value]="a.conteudo" (input)="campoAtalho('conteudo', $event)"></textarea>
              </label>
              <div class="md-chips">
                @for (v of variaveis; track v.nome) {
                  <button type="button" class="md-chip acao" (click)="inserirVariavel(v.nome)">{{ v.rotulo }}</button>
                }
              </div>

              <div class="md-linha-campos">
                <label class="md-campo">
                  Quem pode usar
                  <select (change)="escopoAtalho($event)">
                    <option value="empresa" [selected]="a.escopo === 'empresa'">Toda a empresa</option>
                    <option value="setor" [selected]="a.escopo === 'setor'">Um setor</option>
                    <option value="pessoal" [selected]="a.escopo === 'pessoal'">Só eu</option>
                  </select>
                </label>
                @if (a.escopo === 'setor') {
                  <label class="md-campo">
                    Setor
                    <select (change)="setorAtalho($event)">
                      @for (s of config.setores(); track s.id) {
                        <option [value]="s.nome" [selected]="s.nome === a.setor">{{ s.nome }}</option>
                      }
                    </select>
                  </label>
                }
              </div>

              @if (previa()) {
                <div class="md-campo">
                  Prévia
                  <div class="md-msg minha md-previa">{{ previa() }}</div>
                </div>
              }

              @if (erroAtalho()) {
                <p class="md-erro-caixa" role="alert">{{ erroAtalho() }}</p>
              }

              <div class="md-dialogo-rodape">
                <button type="button" class="md-btn" (click)="atalho.set(null)">Cancelar</button>
                <button type="button" class="md-btn primario" (click)="salvarAtalho()">Salvar atalho</button>
              </div>
            </section>
          }
        </div>
      }

      @case ('sla') {
        <section class="md-col md-cartao md-cartao-medio">
          <h2 class="md-subtitulo">Prazos de SLA por prioridade</h2>
          <p class="md-suave">
            O prazo conta só enquanto o atendente precisa responder. Em "aguardando retorno", ele pausa.
          </p>
          <div class="md-tabela-rolagem">
            <table class="md-tabela">
              <thead>
                <tr>
                  <th>Prioridade</th>
                  <th>Primeira resposta (min)</th>
                  <th>Resolução (horas)</th>
                </tr>
              </thead>
              <tbody>
                @for (p of config.politicas(); track p.prioridade) {
                  <tr>
                    <td>
                      <span class="md-prioridade-rotulo">
                        <span class="md-prioridade" [attr.data-prioridade]="p.prioridade"></span>
                        {{ rotuloPrioridade[p.prioridade] }}
                      </span>
                    </td>
                    <td>
                      <input
                        class="md-numero"
                        type="number"
                        min="1"
                        [value]="p.primeiraRespostaMin"
                        (change)="mudarSla(p.prioridade, 'primeiraRespostaMin', $event)"
                        [attr.aria-label]="'Primeira resposta, prioridade ' + rotuloPrioridade[p.prioridade]"
                      />
                    </td>
                    <td>
                      <input
                        class="md-numero"
                        type="number"
                        min="0.5"
                        step="0.5"
                        [value]="horas(p.resolucaoMin)"
                        (change)="mudarSla(p.prioridade, 'resolucaoMin', $event)"
                        [attr.aria-label]="'Resolução, prioridade ' + rotuloPrioridade[p.prioridade]"
                      />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <label class="md-check">
            <input type="checkbox" [checked]="config.usaHorarioComercial()" (change)="config.usaHorarioComercial.set(marcado($event))" />
            Contar o SLA só dentro do horário comercial
          </label>
        </section>
      }

      @case ('setores') {
        <section class="md-col md-cartao md-cartao-medio">
          <h2 class="md-subtitulo">Setores</h2>
          <p class="md-suave">Cada atendente vê os chamados dos setores dele. Renomeie clicando no nome.</p>
          <ul class="md-linhas">
            @for (s of config.setores(); track s.id) {
              <li class="md-linha">
                <span class="md-chip-ponto" [attr.data-cor]="s.cor"></span>
                <label class="sr-only" [attr.for]="'setor-' + s.id">Nome do setor</label>
                <input
                  class="md-inline"
                  [id]="'setor-' + s.id"
                  [value]="s.nome"
                  (change)="config.renomearSetor(s.id, valor($event))"
                />
                <span class="md-suave">{{ atendentesDoSetor(s.nome) }} atendente(s)</span>
                <button
                  type="button"
                  class="md-icone-btn"
                  (click)="config.removerSetor(s.id)"
                  [disabled]="config.setores().length <= 1"
                  [attr.aria-label]="'Remover setor ' + s.nome"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                  </svg>
                </button>
              </li>
            }
          </ul>
          <div class="md-adicionar">
            <label class="sr-only" for="novo-setor">Nome do novo setor</label>
            <input id="novo-setor" placeholder="Novo setor, ex.: Financeiro" [value]="novoNome()" (input)="novoNome.set(valor($event))" (keydown.enter)="adicionarSetor()" />
            <label class="sr-only" for="cor-setor">Cor</label>
            <select id="cor-setor" (change)="novaCor.set($any(valor($event)))">
              @for (c of cores; track c.valor) {
                <option [value]="c.valor" [selected]="c.valor === novaCor()">{{ c.rotulo }}</option>
              }
            </select>
            <button type="button" class="md-btn primario" (click)="adicionarSetor()" [disabled]="!novoNome().trim()">Adicionar</button>
          </div>
          @if (config.limite('setores') !== null) {
            <p class="md-dica">{{ config.uso().setores }} de {{ config.limite('setores') }} setores do {{ config.plano().nome }}.</p>
          }
        </section>
      }

      @case ('etiquetas') {
        <section class="md-col md-cartao md-cartao-medio">
          <h2 class="md-subtitulo">Etiquetas</h2>
          <p class="md-suave">
            Use para marcar chamados e contatos: VIP, atacado, troca... Com <b>SLA especial</b>, todo contato com a etiqueta
            herda o prazo (ex.: "Cliente exigente" resolve em 30 min). O SLA do próprio contato vale mais.
          </p>
          <ul class="md-linhas">
            @for (e of config.etiquetas(); track e.id) {
              <li class="md-linha">
                <span class="md-chip"><span class="md-chip-ponto" [attr.data-cor]="e.cor"></span>{{ e.nome }}</span>
                <span class="md-espaco"></span>
                <label style="display: flex; align-items: center; gap: 6px; font-size: 13px">
                  <input type="checkbox" [checked]="!!e.sla && config.tem('slaEtiqueta')" [disabled]="!config.tem('slaEtiqueta')" (change)="alternarSlaEtiqueta(e.id, $event)" />
                  SLA especial
                  @if (!config.tem('slaEtiqueta')) {
                    <md-cadeado recurso="slaEtiqueta" [curto]="true" />
                  }
                </label>
                @if (config.tem('slaEtiqueta') && e.sla; as s) {
                  <label style="display: flex; align-items: center; gap: 6px; font-size: 13px">
                    resolver em
                    <input type="number" min="1" style="width: 72px" [value]="s.resolucaoMin" [attr.aria-label]="'Minutos para resolver, etiqueta ' + e.nome" (change)="mudarSlaEtiqueta(e.id, 'resolucaoMin', $event)" />
                    min
                  </label>
                  <label style="display: flex; align-items: center; gap: 6px; font-size: 13px">
                    1ª resposta
                    <input type="number" min="1" style="width: 64px" [value]="s.primeiraRespostaMin" [attr.aria-label]="'Minutos para a primeira resposta, etiqueta ' + e.nome" (change)="mudarSlaEtiqueta(e.id, 'primeiraRespostaMin', $event)" />
                    min
                  </label>
                }
                <button type="button" class="md-icone-btn" (click)="config.removerEtiqueta(e.id)" [attr.aria-label]="'Remover etiqueta ' + e.nome">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                  </svg>
                </button>
              </li>
            }
          </ul>
          <div class="md-adicionar">
            <label class="sr-only" for="nova-etiqueta">Nome da nova etiqueta</label>
            <input id="nova-etiqueta" placeholder="Nova etiqueta" [value]="novoNome()" (input)="novoNome.set(valor($event))" (keydown.enter)="adicionarEtiqueta()" />
            <label class="sr-only" for="cor-etiqueta">Cor</label>
            <select id="cor-etiqueta" (change)="novaCor.set($any(valor($event)))">
              @for (c of cores; track c.valor) {
                <option [value]="c.valor" [selected]="c.valor === novaCor()">{{ c.rotulo }}</option>
              }
            </select>
            <button type="button" class="md-btn primario" (click)="adicionarEtiqueta()" [disabled]="!novoNome().trim()">Adicionar</button>
          </div>
          @if (config.limite('etiquetas') !== null) {
            <p class="md-dica">{{ config.uso().etiquetas }} de {{ config.limite('etiquetas') }} etiquetas do {{ config.plano().nome }}.</p>
          }
        </section>
      }

      @case ('motivos') {
        <section class="md-col md-cartao md-cartao-medio">
          <h2 class="md-subtitulo">Motivos de fechamento</h2>
          <p class="md-suave">O atendente escolhe um destes ao resolver o chamado. Eles aparecem nos gráficos do supervisor.</p>
          <ul class="md-linhas">
            @for (m of config.motivosFechamento(); track m) {
              <li class="md-linha">
                <span>{{ m }}</span>
                <span class="md-espaco"></span>
                <span class="md-suave">{{ usosDoMotivo(m) }} chamado(s)</span>
                <button
                  type="button"
                  class="md-icone-btn"
                  (click)="config.removerMotivo(m)"
                  [disabled]="config.motivosFechamento().length <= 1"
                  [attr.aria-label]="'Remover motivo ' + m"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                  </svg>
                </button>
              </li>
            }
          </ul>
          <div class="md-adicionar">
            <label class="sr-only" for="novo-motivo">Novo motivo</label>
            <input id="novo-motivo" placeholder="Novo motivo, ex.: Orçamento enviado" [value]="novoNome()" (input)="novoNome.set(valor($event))" (keydown.enter)="adicionarMotivo()" />
            <button type="button" class="md-btn primario" (click)="adicionarMotivo()" [disabled]="!novoNome().trim()">Adicionar</button>
          </div>
        </section>
      }

      @case ('horario') {
        <div class="md-config-grade">
        <section class="md-col md-cartao">
          <h2 class="md-subtitulo">Horário de atendimento</h2>
          <p class="md-suave">Fora desse horário o SLA não conta, e o cliente recebe a mensagem de fora do expediente.</p>
          <ul class="md-linhas">
            @for (h of config.horarios(); track h.dia) {
              <li class="md-linha md-horario">
                <label class="md-check">
                  <input type="checkbox" [checked]="h.aberto" (change)="config.definirHorario(h.dia, { aberto: marcado($event) })" />
                  {{ h.nome }}
                </label>
                @if (h.aberto) {
                  <span class="md-horas">
                    <input type="time" [value]="h.inicio" (change)="mudarHorario(h.dia, 'inicio', $event)" [attr.aria-label]="'Abre ' + h.nome" />
                    <span class="md-suave">às</span>
                    <input type="time" [value]="h.fim" (change)="mudarHorario(h.dia, 'fim', $event)" [attr.aria-label]="'Fecha ' + h.nome" />
                  </span>
                } @else {
                  <span class="md-suave">Fechado</span>
                }
              </li>
            }
          </ul>
        </section>

        <section class="md-col md-cartao">
          <h2 class="md-subtitulo">Mensagem fora do horário</h2>
          <p class="md-suave">
            Agora:
            @if (abertoAgora()) {
              <strong class="md-texto-ok">aberto</strong>
            } @else {
              <strong class="md-texto-fora">fechado</strong> · abre {{ proximaAbertura() }}
            }
          </p>

          <div class="md-preferencia">
            <span>
              <strong>Responder automaticamente</strong>
              <span class="md-opcao-sub">Quem chamar fora do horário recebe esta mensagem na hora</span>
            </span>
            <button
              type="button"
              class="md-interruptor"
              role="switch"
              [attr.aria-checked]="config.foraHorarioAtivo()"
              aria-label="Responder automaticamente fora do horário"
              (click)="config.foraHorarioAtivo.set(!config.foraHorarioAtivo())"
            >
              <span></span>
            </button>
          </div>

          @if (config.foraHorarioAtivo()) {
            <label class="md-campo">
              Mensagem
              <textarea #mensagemFora rows="5" [value]="config.mensagemForaHorario()" (input)="config.mensagemForaHorario.set(valor($event))"></textarea>
            </label>
            <div class="md-chips">
              @for (v of variaveisFora; track v.nome) {
                <button type="button" class="md-chip acao" (click)="inserirVariavelFora(v.nome)">{{ v.rotulo }}</button>
              }
            </div>
            <div class="md-campo">
              Prévia
              <div class="md-msg minha md-previa">{{ previaForaHorario() }}</div>
            </div>
          }

          <div class="md-dialogo-rodape">
            <button type="button" class="md-btn" (click)="simularCliente()">Simular cliente chegando agora</button>
          </div>
          <p class="md-dica">
            Para testar a mensagem: desmarque o dia de hoje (ou ajuste o horário) e clique em "Simular cliente chegando agora".
          </p>
        </section>
        </div>

      }

      @case ('equipe') {
        <section class="md-col md-cartao">
          <div class="md-cartao-topo">
            <div>
              <h2 class="md-subtitulo">Equipe</h2>
              <p class="md-suave">
                Convide atendentes por e-mail. No primeiro acesso, cada um cria a própria senha.
                <b>{{ config.acessosEmUso() }} de {{ config.contrato().limite }} acessos em uso.</b>
              </p>
            </div>
            <button
              type="button"
              class="md-btn primario"
              [disabled]="config.limiteAtingido()"
              [title]="config.limiteAtingido() ? 'Limite do contrato atingido' : ''"
              (click)="abrirConvite()"
            >
              Convidar atendente
            </button>
          </div>

          @if (convite(); as c) {
            <div class="md-convite">
              <div class="md-linha-campos">
                <label class="md-campo">
                  Nome
                  <input [value]="c.nome" (input)="campoConvite('nome', $event)" />
                </label>
                <label class="md-campo">
                  E-mail
                  <input type="email" [value]="c.email" (input)="campoConvite('email', $event)" />
                </label>
                <label class="md-campo">
                  Papel
                  <select (change)="campoConvite('papel', $event)">
                    @for (p of papeis(); track p.valor) {
                      <option [value]="p.valor" [selected]="p.valor === c.papel">{{ p.rotulo }}</option>
                    }
                  </select>
                </label>
              </div>
              <div class="md-campo">
                Setores
                <span class="md-chips">
                  @for (s of config.setores(); track s.id) {
                    <button
                      type="button"
                      class="md-chip alternavel"
                      [class.ligado]="c.setores.includes(s.nome)"
                      [attr.aria-pressed]="c.setores.includes(s.nome)"
                      (click)="alternarSetorConvite(s.nome)"
                    >
                      <span class="md-chip-ponto" [attr.data-cor]="s.cor"></span>{{ s.nome }}
                    </button>
                  }
                </span>
              </div>
              @if (erroConvite()) {
                <p class="md-erro-caixa" role="alert">{{ erroConvite() }}</p>
              }
              <div class="md-dialogo-rodape">
                <button type="button" class="md-btn" (click)="convite.set(null)">Cancelar</button>
                <button type="button" class="md-btn primario" (click)="enviarConvite()">Enviar convite</button>
              </div>
            </div>
          }

          <div class="md-tabela-rolagem">
            <table class="md-tabela">
              <thead>
                <tr>
                  <th>Atendente</th>
                  <th>Papel</th>
                  <th>Setores</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                @for (a of config.equipe(); track a.id) {
                  <tr [class.inativa]="!a.ativo">
                    <td>
                      <div class="md-pessoa">
                        <span class="md-status" [class.on]="a.online && a.ativo"></span>
                        <span>
                          <strong>{{ a.nome }}{{ souEu(a) ? ' (você)' : '' }}</strong>
                          <span class="md-suave md-bloco">{{ a.email }}</span>
                        </span>
                      </div>
                    </td>
                    <td>
                      @if (podeMudarPapel(a)) {
                        <select (change)="mudarPapel(a, $event)" [attr.aria-label]="'Papel de ' + a.nome">
                          @for (p of papeis(); track p.valor) {
                            <option [value]="p.valor" [selected]="p.valor === a.papel">{{ p.rotulo }}</option>
                          }
                        </select>
                      } @else {
                        <span>{{ rotuloPapel[a.papel] }}</span>
                      }
                    </td>
                    <td>
                      <span class="md-chips">
                        @for (s of config.setores(); track s.id) {
                          <button
                            type="button"
                            class="md-chip alternavel"
                            [class.ligado]="a.setores.includes(s.nome)"
                            [attr.aria-pressed]="a.setores.includes(s.nome)"
                            [disabled]="!podeEditar(a)"
                            (click)="alternarSetorAtendente(a, s.nome)"
                          >
                            {{ s.nome }}
                          </button>
                        }
                      </span>
                    </td>
                    <td>
                      @if (a.convitePendente) {
                        <span class="md-suave">Convite enviado</span>
                      } @else if (!podeEditar(a)) {
                        <span class="md-suave">{{ a.ativo ? 'Ativo' : 'Inativo' }}</span>
                      } @else {
                        <button type="button" class="md-btn pequeno" (click)="alternarAtivo(a)">
                          {{ a.ativo ? 'Desativar' : 'Reativar' }}
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    }
  </div>
</main>
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.html'
mkdir -p "$BACKUP/apps/painel/src/app/empresa/contatos" "apps/painel/src/app/empresa/contatos"; cp 'apps/painel/src/app/empresa/contatos/contatos.component.ts' "$BACKUP/apps/painel/src/app/empresa/contatos/contatos.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/empresa/contatos/contatos.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, computed, inject, isDevMode, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../compartilhado/auth.service';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ConfigStore } from '../../compartilhado/config.store';
import { Chamado, Contato, Etiqueta, SlaEspecial } from '../../compartilhado/models';
import { duracaoMin } from '../../compartilhado/sla';
import { emailValido } from '../../compartilhado/validacao';
import { NovoContatoComponent } from '../atendimento/novo-contato.component';
import { CadeadoComponent } from '../../compartilhado/componentes/cadeado.component';

const ROTULO_STATUS: Record<Chamado['status'], string> = {
  fila: 'Na fila',
  em_atendimento: 'Em atendimento',
  aguardando_cliente: 'Aguardando cliente',
  resolvido: 'Resolvido',
};

@Component({
  selector: 'md-contatos',
  standalone: true,
  imports: [NovoContatoComponent, CadeadoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  templateUrl: './contatos.component.html',
})
export class ContatosComponent {
  readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  /** Só supervisor e gestor definem SLA especial; o atendente só vê. */
  readonly podeEditarSla = computed(() => this.auth.pode().configuracoes);
  readonly dev = isDevMode();

  readonly busca = signal('');
  readonly filtroEtiqueta = signal<string>('');
  readonly selecionadoId = signal<string | null>(null);
  readonly novoAberto = signal(false);

  /** Rascunho da edição do contato aberto. */
  readonly rascunho = signal<Contato | null>(null);

  readonly lista = computed(() => {
    const q = this.busca().trim().toLowerCase();
    const etq = this.filtroEtiqueta();
    const digitos = q.replace(/\D/g, '');
    return this.store
      .contatos()
      .filter((c) => !etq || (c.etiquetas ?? []).includes(etq))
      .filter(
        (c) =>
          !q ||
          c.nome.toLowerCase().includes(q) ||
          (c.empresa ?? '').toLowerCase().includes(q) ||
          (c.email ?? '').toLowerCase().includes(q) ||
          (digitos.length >= 3 && c.telefone.includes(digitos)),
      )
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  });

  /** SLA que o contato herdaria das etiquetas (sem o especial dele). */
  readonly slaHerdado = computed(() => {
    const r = this.rascunho();
    return r ? this.config.slaDoContato({ ...r, slaEspecial: null }) : null;
  });

  readonly historico = computed(() => {
    const id = this.selecionadoId();
    return id ? this.store.chamadosDoContato(id) : [];
  });

  abrir(c: Contato): void {
    this.selecionadoId.set(c.id);
    this.rascunho.set({ ...c, etiquetas: [...(c.etiquetas ?? [])] });
  }

  fecharDetalhe(): void {
    this.selecionadoId.set(null);
    this.rascunho.set(null);
  }

  editar(campo: 'nome' | 'email' | 'empresa' | 'observacoes', e: Event): void {
    const valor = (e.target as HTMLInputElement).value;
    this.rascunho.update((r) => (r ? { ...r, [campo]: valor } : r));
  }

  alternarEtiqueta(id: string): void {
    this.rascunho.update((r) => {
      if (!r) return r;
      const atuais = r.etiquetas ?? [];
      return { ...r, etiquetas: atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id] };
    });
  }

  alternarSla(e: Event): void {
    const ligado = (e.target as HTMLInputElement).checked;
    const padrao: SlaEspecial = { primeiraRespostaMin: 5, resolucaoMin: 60 };
    this.rascunho.update((r) => (r ? { ...r, slaEspecial: ligado ? (r.slaEspecial ?? padrao) : null } : r));
  }

  editarSla(campo: keyof SlaEspecial, e: Event): void {
    const n = Math.max(1, Math.round(Number((e.target as HTMLInputElement).value) || 0));
    this.rascunho.update((r) => (r?.slaEspecial ? { ...r, slaEspecial: { ...r.slaEspecial, [campo]: n } } : r));
  }

  duracao(min: number): string {
    return duracaoMin(min);
  }

  /** Só em desenvolvimento: finge que este cliente mandou mensagem no WhatsApp. */
  simular(c: Contato): void {
    const salvo = this.store.contatos().find((x) => x.id === c.id) ?? c;
    this.store.simularCliente(undefined, undefined, salvo);
    void this.router.navigateByUrl('/');
  }

  emailOk(email: string | undefined): boolean {
    return emailValido(email);
  }

  salvar(): void {
    const r = this.rascunho();
    if (!r || r.nome.trim().length < 2 || !emailValido(r.email)) return;
    this.store.atualizarContato({
      ...r,
      nome: r.nome.trim(),
      email: r.email?.trim() || undefined,
      empresa: r.empresa?.trim() || undefined,
      observacoes: r.observacoes?.trim() || undefined,
      slaEspecial: r.slaEspecial ?? null,
    });
  }

  conversar(c: Contato): void {
    const aberto = this.store.chamadosDoContato(c.id).find((x) => x.status !== 'resolvido');
    if (aberto) this.store.selecionar(aberto.id);
    else this.store.iniciarConversa(c.id);
    void this.router.navigateByUrl('/');
  }

  abrirChamado(ch: Chamado): void {
    this.store.selecionar(ch.id);
    void this.router.navigateByUrl('/');
  }

  etiquetasDe(c: Contato): Etiqueta[] {
    return (c.etiquetas ?? []).map((id) => this.config.etiqueta(id)).filter((e): e is Etiqueta => !!e);
  }

  ultimoChamado(c: Contato): string {
    const ch = this.store.chamadosDoContato(c.id)[0];
    return ch ? `#${ch.protocolo} · ${ROTULO_STATUS[ch.status]}` : 'Sem chamados';
  }

  status(ch: Chamado): string {
    return ROTULO_STATUS[ch.status];
  }

  data(d: Date): string {
    return d.toLocaleDateString('pt-BR');
  }

  telefone(t: string): string {
    const d = t.replace(/\D/g, '');
    if (d.length === 13) return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 9)}-${d.slice(9)}`;
    if (d.length === 12) return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 8)}-${d.slice(8)}`;
    return t;
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/empresa/contatos/contatos.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/empresa/contatos" "apps/painel/src/app/empresa/contatos"; cp 'apps/painel/src/app/empresa/contatos/contatos.component.html' "$BACKUP/apps/painel/src/app/empresa/contatos/contatos.component.html" 2>/dev/null || true
cat > 'apps/painel/src/app/empresa/contatos/contatos.component.html' <<'__MOONDESK_FIM__'
<main class="md-main">
  <header class="md-topo">
    <h1 class="md-titulo">Contatos <span>· {{ store.contatos().length }}</span></h1>
    <button type="button" class="md-btn primario" (click)="novoAberto.set(true)">Novo contato</button>
  </header>

  <div class="md-area">
    <section class="md-col md-tabela-col" aria-label="Lista de contatos">
      <div class="md-filtros">
        <label class="sr-only" for="md-busca-contatos">Buscar contato</label>
        <input
          id="md-busca-contatos"
          type="search"
          placeholder="Buscar por nome, telefone, e-mail ou empresa"
          [value]="busca()"
          (input)="busca.set(valor($event))"
        />
        <label class="sr-only" for="md-filtro-etiqueta">Filtrar por etiqueta</label>
        <select id="md-filtro-etiqueta" (change)="filtroEtiqueta.set(valor($event))">
          <option value="">Todas as etiquetas</option>
          @for (e of config.etiquetas(); track e.id) {
            <option [value]="e.id">{{ e.nome }}</option>
          }
        </select>
      </div>

      <div class="md-tabela-rolagem">
        <table class="md-tabela">
          <thead>
            <tr>
              <th>Nome</th>
              <th>WhatsApp</th>
              <th>Empresa</th>
              <th>Etiquetas</th>
              <th>Último chamado</th>
            </tr>
          </thead>
          <tbody>
            @for (c of lista(); track c.id) {
              <tr [class.selecionada]="selecionadoId() === c.id">
                <td>
                  <button type="button" class="md-link-linha" (click)="abrir(c)">{{ c.nome }}</button>
                </td>
                <td class="md-contador">{{ telefone(c.telefone) }}</td>
                <td>{{ c.empresa ?? '—' }}</td>
                <td>
                  <span class="md-chips">
                    @for (e of etiquetasDe(c); track e.id) {
                      <span class="md-chip"><span class="md-chip-ponto" [attr.data-cor]="e.cor"></span>{{ e.nome }}</span>
                    }
                  </span>
                </td>
                <td class="md-suave">{{ ultimoChamado(c) }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="md-vazio">Nenhum contato encontrado.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>

    @if (rascunho(); as r) {
      <aside class="md-col md-detalhe" aria-label="Detalhes do contato">
        <header class="md-detalhe-topo">
          <div>
            <div class="md-chat-nome">{{ r.nome || 'Sem nome' }}</div>
            <div class="md-chat-sub md-contador">{{ telefone(r.telefone) }}</div>
          </div>
          <button type="button" class="md-icone-btn" (click)="fecharDetalhe()" aria-label="Fechar detalhes">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18"></path>
            </svg>
          </button>
        </header>

        <div class="md-detalhe-corpo">
          <button type="button" class="md-btn primario largo" (click)="conversar(r)">Abrir conversa</button>

          <label class="md-campo">
            Nome
            <input [value]="r.nome" (input)="editar('nome', $event)" />
          </label>
          <label class="md-campo">
            E-mail
            <input type="email" [value]="r.email ?? ''" (input)="editar('email', $event)" [attr.aria-invalid]="!emailOk(r.email)" />
          </label>
          @if (!emailOk(r.email)) {
            <span class="md-erro">E-mail inválido. Confira ou deixe em branco.</span>
          }
          <label class="md-campo">
            Empresa
            <input [value]="r.empresa ?? ''" (input)="editar('empresa', $event)" />
          </label>
          <label class="md-campo">
            Observações
            <textarea rows="3" [value]="r.observacoes ?? ''" (input)="editar('observacoes', $event)"></textarea>
          </label>

          <div class="md-campo">
            Etiquetas
            <span class="md-chips">
              @for (e of config.etiquetas(); track e.id) {
                <button
                  type="button"
                  class="md-chip alternavel"
                  [class.ligado]="(r.etiquetas ?? []).includes(e.id)"
                  [attr.aria-pressed]="(r.etiquetas ?? []).includes(e.id)"
                  (click)="alternarEtiqueta(e.id)"
                >
                  <span class="md-chip-ponto" [attr.data-cor]="e.cor"></span>{{ e.nome }}
                </button>
              }
            </span>
          </div>

          <div class="md-campo">
            SLA especial
            @if (!config.tem('slaCliente')) {
              <span style="font-weight: 400"><md-cadeado recurso="slaCliente" /></span>
            } @else if (podeEditarSla()) {
              <label style="display: flex; align-items: center; gap: 8px; font-weight: 400">
                <input type="checkbox" [checked]="!!r.slaEspecial" (change)="alternarSla($event)" />
                Este cliente tem prazo próprio
              </label>
              @if (r.slaEspecial; as s) {
                <span style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px">
                  <label class="md-campo" style="font-weight: 400">
                    1ª resposta (min)
                    <input type="number" min="1" [value]="s.primeiraRespostaMin" (input)="editarSla('primeiraRespostaMin', $event)" />
                  </label>
                  <label class="md-campo" style="font-weight: 400">
                    Resolver em (min)
                    <input type="number" min="1" [value]="s.resolucaoMin" (input)="editarSla('resolucaoMin', $event)" />
                  </label>
                </span>
                <span class="md-suave" style="font-weight: 400">
                  Resolver em até {{ duracao(s.resolucaoMin) }}. Vale também para o chamado aberto deste cliente.
                </span>
              }
            } @else if (r.slaEspecial; as s) {
              <span class="md-suave" style="font-weight: 400">⚡ Resolver em até {{ duracao(s.resolucaoMin) }}</span>
            }
            @if (!r.slaEspecial || !config.tem('slaCliente')) {
              @if (slaHerdado(); as h) {
                <span class="md-suave" style="font-weight: 400">⚡ Herda da etiqueta {{ h.rotulo }}: resolver em até {{ duracao(h.resolucaoMin) }}</span>
              } @else {
                <span class="md-suave" style="font-weight: 400">Usa o SLA normal da prioridade.</span>
              }
            }
          </div>

          <button type="button" class="md-btn largo" (click)="salvar()" [disabled]="r.nome.trim().length < 2 || !emailOk(r.email)">Salvar alterações</button>
          @if (dev) {
            <button type="button" class="md-btn largo" (click)="simular(r)" title="Só aparece em desenvolvimento">
              Simular mensagem deste cliente
            </button>
          }

          <h3 class="md-subtitulo">Histórico de chamados</h3>
          <ul class="md-historico">
            @for (ch of historico(); track ch.id) {
              <li>
                <button type="button" class="md-historico-item" (click)="abrirChamado(ch)">
                  <span class="md-contador">#{{ ch.protocolo }}</span>
                  <span class="md-historico-assunto">{{ ch.assunto }}</span>
                  <span class="md-suave">{{ status(ch) }} · {{ data(ch.slaInicio) }}</span>
                </button>
              </li>
            } @empty {
              <li class="md-suave">Nenhum chamado ainda.</li>
            }
          </ul>
        </div>
      </aside>
    }
  </div>
</main>

@if (novoAberto()) {
  <md-novo-contato (fechar)="novoAberto.set(false)" />
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/empresa/contatos/contatos.component.html'
mkdir -p "$BACKUP/apps/painel/src/app/empresa/estrutura" "apps/painel/src/app/empresa/estrutura"; cp 'apps/painel/src/app/empresa/estrutura/shell.component.ts' "$BACKUP/apps/painel/src/app/empresa/estrutura/shell.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/empresa/estrutura/shell.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ConfigStore } from '../../compartilhado/config.store';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService, PapelEmpresa } from '../../compartilhado/auth.service';
import { ROTULO_PAPEL } from '../../compartilhado/models';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ComunicadoAvisoComponent } from './comunicado-aviso.component';
import { FlutuanteComponent } from './flutuante.component';

/** Estrutura das telas logadas: menu lateral + página atual + aviso flutuante. */
@Component({
  selector: 'md-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ComunicadoAvisoComponent, FlutuanteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
  styles: [
    `
      .md-ver-como {
        position: fixed;
        left: 76px;
        bottom: 12px;
        z-index: 30;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px 6px 12px;
        border-radius: 999px;
        border: 1px dashed var(--md-borda);
        background: var(--md-superficie);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
        font-size: 12px;
        color: var(--md-texto-medio);
      }
      .md-ver-como.simulando {
        border-style: solid;
        border-color: var(--md-destaque);
        color: var(--md-texto);
      }
      .md-ver-como select {
        min-height: 30px;
        border-radius: 999px;
        border: 1px solid var(--md-borda);
        background: var(--md-fundo);
        color: var(--md-texto);
        padding: 0 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);
  private readonly router = inject(Router);

  readonly inicial = computed(() => (this.auth.perfil()?.nome ?? '?').trim().charAt(0).toUpperCase());
  readonly pode = this.auth.pode;
  readonly papeis: { valor: PapelEmpresa; rotulo: string }[] = (['admin', 'supervisor', 'atendente'] as PapelEmpresa[]).map(
    (valor) => ({ valor, rotulo: ROTULO_PAPEL[valor] }),
  );
  readonly plataforma = computed(() => !!this.auth.perfil()?.plataforma);

  /** "Ver como…" (só em desenvolvimento): troca o papel e volta para o atendimento. */
  async verComo(e: Event): Promise<void> {
    this.auth.definirVerComo((e.target as HTMLSelectElement).value as PapelEmpresa);
    await this.router.navigateByUrl('/');
  }

  async sair(): Promise<void> {
    await this.auth.sair();
    await this.router.navigateByUrl('/entrar');
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/empresa/estrutura/shell.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/empresa/estrutura" "apps/painel/src/app/empresa/estrutura"; cp 'apps/painel/src/app/empresa/estrutura/shell.component.html' "$BACKUP/apps/painel/src/app/empresa/estrutura/shell.component.html" 2>/dev/null || true
cat > 'apps/painel/src/app/empresa/estrutura/shell.component.html' <<'__MOONDESK_FIM__'
<div class="md-app">
  <nav class="md-nav" aria-label="Menu principal">
    <svg class="md-logo" width="40" height="40" viewBox="0 0 72 72" role="img" aria-label="MoonDesk">
      <defs>
        <mask id="md-logo-mascara">
          <rect width="72" height="72" fill="#fff"></rect>
          <circle cx="47" cy="26" r="22" fill="#000"></circle>
        </mask>
      </defs>
      <circle cx="34" cy="36" r="24" mask="url(#md-logo-mascara)" [style.fill]="'var(--md-destaque)'"></circle>
    </svg>

    <a
      class="md-nav-btn"
      routerLink="/"
      routerLinkActive="ativo"
      [routerLinkActiveOptions]="{ exact: true }"
      aria-label="Atendimento"
      title="Atendimento"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"></path>
      </svg>
      @if (store.indicadores().naFila > 0) {
        <span class="md-nav-ponto" aria-hidden="true"></span>
      }
    </a>

    @if (pode().supervisor && config.tem('supervisor')) {
      <a class="md-nav-btn" routerLink="/supervisor" routerLinkActive="ativo" aria-label="Modo supervisor" title="Modo supervisor">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <rect x="2" y="4" width="20" height="13" rx="2"></rect>
          <path d="M8 21h8M12 17v4"></path>
        </svg>
      </a>
    } @else if (pode().conta) {
      <!-- Fora do plano: mostra o recurso com cadeado e leva para Minha conta, onde aparece o plano -->
      <a
        class="md-nav-btn md-nav-bloqueado"
        routerLink="/conta"
        aria-label="Modo supervisor: disponível a partir do plano Lua Nova"
        title="Modo supervisor · disponível a partir do plano Lua Nova"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <rect x="2" y="4" width="20" height="13" rx="2"></rect>
          <path d="M8 21h8M12 17v4"></path>
        </svg>
        <svg class="md-nav-cadeado" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true">
          <rect x="5" y="11" width="14" height="10" rx="2"></rect>
          <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
        </svg>
      </a>
    }

    <a class="md-nav-btn" routerLink="/contatos" routerLinkActive="ativo" aria-label="Contatos" title="Contatos">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <circle cx="9" cy="8" r="4"></circle>
        <path d="M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"></path>
      </svg>
    </a>

    <a class="md-nav-btn" routerLink="/desempenho" routerLinkActive="ativo" aria-label="Meu desempenho" title="Meu desempenho">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2"></path>
      </svg>
    </a>

    @if (pode().configuracoes) {
      <a class="md-nav-btn" routerLink="/configuracoes" routerLinkActive="ativo" aria-label="Configurações" title="Configurações">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"></path>
        </svg>
      </a>
    }

    @if (pode().conta) {
      <a class="md-nav-btn" routerLink="/conta" routerLinkActive="ativo" aria-label="Minha conta" title="Minha conta">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M15 9h4a2 2 0 0 1 2 2v10M9 7h2M9 11h2M9 15h2"></path>
        </svg>
      </a>
    }

    <div class="md-nav-rodape">
      @if (plataforma()) {
        <a class="md-nav-btn" routerLink="/admin" routerLinkActive="ativo" aria-label="Painel da plataforma" title="Painel da plataforma">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"></path>
            <path d="M9 12l2 2 4-4"></path>
          </svg>
        </a>
      }
      <a class="md-avatar" routerLink="/perfil" routerLinkActive="ativo" aria-label="Meu perfil" title="Meu perfil">{{ inicial() }}</a>
      <button type="button" class="md-nav-btn" aria-label="Sair" title="Sair" (click)="sair()">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"></path>
        </svg>
      </button>
    </div>
  </nav>

  <router-outlet />

  @if (auth.podeVerComo()) {
    <label class="md-ver-como" [class.simulando]="!!auth.verComo()" title="Só aparece em desenvolvimento">
      Ver como
      <select (change)="verComo($event)">
        @for (p of papeis; track p.valor) {
          <option [value]="p.valor" [selected]="auth.papel() === p.valor">{{ p.rotulo }}</option>
        }
      </select>
    </label>
  }

  <md-comunicado-aviso />
  <md-flutuante />

  @if (store.aviso(); as aviso) {
    <div class="md-aviso" role="status"><span class="ponto"></span>{{ aviso }}</div>
  }
</div>
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/empresa/estrutura/shell.component.html'
mkdir -p "$BACKUP/apps/painel/src/app/empresa/atendimento" "apps/painel/src/app/empresa/atendimento"; cp 'apps/painel/src/app/empresa/atendimento/novo-contato.component.ts' "$BACKUP/apps/painel/src/app/empresa/atendimento/novo-contato.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/empresa/atendimento/novo-contato.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, HostListener, computed, inject, output, signal } from '@angular/core';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { emailValido } from '../../compartilhado/validacao';

@Component({
  selector: 'md-novo-contato',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './novo-contato.component.html',
})
export class NovoContatoComponent {
  private readonly store = inject(ChamadosStore);
  readonly fechar = output<void>();

  readonly nome = signal('');
  readonly telefone = signal('');
  readonly email = signal('');
  readonly empresa = signal('');
  readonly iniciar = signal(true);
  readonly tentou = signal(false);

  /** Telefone no formato E.164. Aceita "11 98765-4321" ou "+55 11 98765-4321". */
  readonly telefoneE164 = computed(() => {
    let digitos = this.telefone().replace(/\D/g, '');
    if (digitos.length === 10 || digitos.length === 11) digitos = '55' + digitos;
    return digitos.length >= 12 && digitos.length <= 13 ? '+' + digitos : null;
  });

  readonly nomeValido = computed(() => this.nome().trim().length >= 2);
  readonly emailOk = computed(() => emailValido(this.email()));
  readonly valido = computed(() => this.nomeValido() && this.telefoneE164() !== null && this.emailOk());

  @HostListener('document:keydown.escape')
  aoEsc(): void {
    this.fechar.emit();
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  marcado(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }

  salvar(): void {
    this.tentou.set(true);
    const telefone = this.telefoneE164();
    if (!this.valido() || !telefone) return;

    const salvou = this.store.adicionarContato(
      {
        nome: this.nome().trim(),
        telefone,
        email: this.email().trim() || undefined,
        empresa: this.empresa().trim() || undefined,
      },
      this.iniciar(),
    );
    if (salvou) this.fechar.emit();
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/empresa/atendimento/novo-contato.component.ts'
mkdir -p "$BACKUP/apps/painel/src" "apps/painel/src"; cp 'apps/painel/src/recursos.scss' "$BACKUP/apps/painel/src/recursos.scss" 2>/dev/null || true
cat > 'apps/painel/src/recursos.scss' <<'__MOONDESK_FIM__'
// =====================================================================
// MoonDesk — painel do cliente, lembretes, mensagens agendadas
// e motivo de fechamento
// =====================================================================

// ------------------------------------------------------- painel do cliente

md-cliente {
  flex: 0 0 300px;
  min-width: 0;
  min-height: 0;
  display: flex;
  margin-left: 12px;
}

.md-cliente {
  flex: 1;
}

.md-cliente-topo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 10px 14px 16px;

  .md-avatar {
    flex: none;
  }

  .md-icone-btn {
    flex: none;
    width: 32px;
    height: 32px;
  }
}

.md-cliente-quem {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong {
    font-size: 14px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .md-contador {
    font-size: 12px;
    color: var(--md-texto-suave);
  }
}

.md-cliente-numeros {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--md-linha);
  border-bottom: 1px solid var(--md-linha);

  > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 12px 10px 16px;

    & + div {
      border-left: 1px solid var(--md-linha);
    }
  }

  .md-contador {
    font-size: 15px;
    font-weight: 600;
  }

  span:last-child {
    font-size: 11px;
    color: var(--md-texto-suave);
  }
}

.md-cliente-corpo {
  flex: 1;
  overflow-y: auto;
  padding: 4px 16px 16px;
}

.md-cliente-secao {
  padding: 14px 0;

  & + & {
    border-top: 1px solid var(--md-linha);
  }
}

.md-cliente-titulo {
  margin: 0 0 10px;
  font: 600 11px Inter, sans-serif;
  color: var(--md-texto-suave);
  text-transform: uppercase;
  letter-spacing: 0.08em;

  label {
    cursor: pointer;
  }
}

.md-cliente-dados {
  margin: 0;
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: 6px 10px;
  font-size: 13px;

  dt {
    color: var(--md-texto-suave);
  }

  dd {
    margin: 0;
    word-break: break-word;
  }
}

.md-cliente .md-chip {
  min-height: 24px;
  padding: 0 8px;
  font-size: 11px;
}

.md-cliente-obs {
  width: 100%;
  min-height: 64px;
  resize: vertical;
  background: transparent;
  border: 1px solid var(--md-linha);
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--md-texto);

  &:focus {
    outline: none;
    border-color: var(--md-destaque);
  }
}

.md-cliente-historico {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;

  button {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 10px;
    margin: 0 -10px;
    width: calc(100% + 20px);
    border: 0;
    border-radius: 8px;
    background: transparent;
    text-align: left;
    font-size: 12px;
    cursor: pointer;

    &:hover:not(:disabled) {
      background: var(--md-elevado);
    }

    &.atual {
      background: var(--md-elevado);
      cursor: default;
    }
  }
}

.md-cliente-hist-linha {
  display: flex;
  justify-content: space-between;
  color: var(--md-texto-suave);
}

.md-cliente-hist-assunto {
  font-size: 13px;
  font-weight: 500;
  color: var(--md-texto);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.md-cliente-hist-status {
  color: var(--md-texto-suave);

  &[data-status='resolvido'] {
    color: var(--md-lua-cheia);
  }
}

// ----------------------------------------------------------------- lembretes

.md-menu-direita {
  left: auto;
  right: 0;
}

.md-menu-lembrete {
  width: 300px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.md-lembrete-opcoes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.md-lembrete-livre {
  display: flex;
  gap: 6px;

  input {
    flex: 1;
    min-width: 0;
    min-height: 36px;
    background: var(--md-fundo);
    border: 1px solid var(--md-linha);
    border-radius: 8px;
    padding: 0 8px;
    font-size: 13px;
  }
}

.md-chip-lembrete {
  color: var(--md-destaque-texto);
  gap: 6px;
}

.md-chip-x {
  border: 0;
  background: transparent;
  color: var(--md-texto-suave);
  font-size: 15px;
  line-height: 1;
  padding: 0 0 0 2px;
  cursor: pointer;

  &:hover {
    color: var(--md-texto);
  }
}

.md-faixa-lembrete {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  background: color-mix(in srgb, var(--md-destaque) 14%, transparent);
  border-bottom: 1px solid var(--md-linha);
  color: var(--md-texto);
  font-size: 13px;

  svg {
    color: var(--md-destaque-texto);
    flex: none;
  }
}

.md-faixa-texto {
  flex: 1;
  min-width: 180px;
}

.md-item-lembrete {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--md-texto-suave);

  &.agora {
    color: var(--md-destaque-texto);
    font-weight: 600;
  }
}

// --------------------------------------------------------- mensagens agendadas

.md-agendadas {
  list-style: none;
  margin: 0 0 8px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;

  li {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: 8px;
    background: var(--md-elevado);
    font-size: 12px;
    color: var(--md-texto-suave);

    svg {
      flex: none;
    }
  }
}

.md-agendada-quando {
  flex: none;
  color: var(--md-texto);
  font-weight: 600;
}

.md-agendada-texto {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.md-link-acao {
  flex: none;
  border: 0;
  background: transparent;
  color: var(--md-destaque-texto);
  font-size: 12px;
  cursor: pointer;
  padding: 4px;

  &:hover {
    text-decoration: underline;
  }
}

.md-agendar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 8px 12px;
  margin-bottom: 8px;
  padding: 10px 12px;
  border: 1px dashed var(--md-borda);
  border-radius: 10px;

  .md-campo {
    flex: 0 1 240px;
  }

  .md-suave {
    flex: 1 1 200px;
    font-size: 12px;
  }

  .md-erro {
    flex-basis: 100%;
    margin: 0;
  }
}

.md-agendar-acoes {
  display: flex;
  gap: 6px;
  margin-left: auto;
}

// ------------------------------------------------------ motivo de fechamento

.md-motivos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;

  .md-opcao {
    min-height: 44px;
    font-size: 13px;
  }
}

.md-compositor.aviso strong {
  color: var(--md-texto);
}

// ------------------------------------------------------------- telas menores

@media (max-width: 1300px) {
  md-cliente {
    flex-basis: 260px;
  }
}

@media (max-width: 600px) {
  .md-motivos,
  .md-lembrete-opcoes {
    grid-template-columns: 1fr;
  }
}

// ---------------------------------------- telas médias e celular
// Lista + chat + painel do cliente não cabem lado a lado: o painel do
// cliente vira uma gaveta por cima do chat (abre e fecha pelo mesmo botão).
@media (max-width: 1200px) {
  md-cliente {
    position: fixed;
    z-index: 30;
    top: 12px;
    right: 12px;
    bottom: 12px;
    width: min(340px, 90vw);
    margin-left: 0;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
    border-radius: 12px;
  }
}

// Supervisor acompanhando chamado de outra pessoa: só nota interna
.md-compositor-dica {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--md-texto-suave);
}

.md-chip.acao:disabled {
  opacity: 0.45;
  cursor: default;
}

// ------------------------------------------- resumo (nenhum chamado aberto)
.md-resumo {
  padding: 24px;
  text-align: center;
}

.md-resumo-numeros {
  display: grid;
  grid-template-columns: repeat(4, minmax(110px, 1fr));
  gap: 10px;
  margin: 6px 0;

  > * {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 12px 14px;
    border: 1px solid var(--md-linha);
    border-radius: 12px;
    background: var(--md-fundo);
    color: var(--md-texto-suave);
    font-size: 12px;
  }

  button {
    cursor: pointer;

    &:hover {
      border-color: var(--md-destaque);
    }
  }

  strong {
    font: 600 22px Sora, sans-serif;
    color: var(--md-texto);
    font-variant-numeric: tabular-nums;
  }

  .alerta strong {
    color: var(--md-lua-nova, #e5484d);
  }
}

.md-resumo-proximo {
  margin: 4px 0 0;
  color: var(--md-texto-medio, var(--md-texto-suave));
}

.md-resumo-pegar {
  min-height: 48px;
  padding: 0 28px;
  font-size: 15px;
}

@media (max-width: 700px) {
  .md-resumo-numeros {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

// ------------------------------------------- modo flutuante (Picture-in-Picture)
body.md-flut-corpo {
  margin: 0;
  background: var(--md-fundo);
  color: var(--md-texto);
  font-family: Inter, system-ui, sans-serif;
  font-size: 13px;
}

.md-flut {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 100vh;
  padding: 12px;
  box-sizing: border-box;
  transition: box-shadow 0.2s;

  &.alerta {
    box-shadow: inset 0 0 0 3px var(--md-destaque);
  }
}

.md-flut-topo {
  display: flex;
  justify-content: space-between;
  align-items: center;

  strong {
    font: 600 15px Sora, sans-serif;
  }
}

.md-flut-quem {
  color: var(--md-texto-suave);
  font-size: 12px;
}

.md-flut-numeros {
  display: flex;
  gap: 6px;

  > * {
    flex: 1;
    padding: 6px 8px;
    border: 1px solid var(--md-linha);
    border-radius: 10px;
    background: transparent;
    color: var(--md-texto-suave);
    font: inherit;
    font-size: 11px;
    text-align: left;
  }

  button {
    cursor: pointer;
  }

  .ativo {
    border-color: var(--md-destaque);
    color: var(--md-texto);
  }

  b {
    display: block;
    font: 600 18px Sora, sans-serif;
    color: var(--md-texto);
  }

  .urgente b {
    color: var(--md-lua-nova, #ff3b5c);
  }
}

.md-flut-lista {
  list-style: none;
  margin: 0;
  padding: 0;
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;

  button {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px;
    border: 0;
    border-radius: 8px;
    background: var(--md-superficie);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;

    &:hover {
      background: var(--md-elevado);
    }
  }
}

.md-flut-nome {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.md-flut-badge {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--md-destaque);
  color: var(--md-fundo);
  font-size: 11px;
  font-weight: 700;
  text-align: center;
}

.md-flut-tempo {
  color: var(--md-texto-suave);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.md-flut-vazio {
  padding: 16px;
  text-align: center;
  color: var(--md-texto-suave);
}

.md-flut-largo {
  width: 100%;
}

.md-flut-chat {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}

.md-flut-chat-topo {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.md-flut-voltar {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 16px;
  cursor: pointer;
}

.md-flut-msgs {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.md-flut-msg {
  max-width: 85%;
  padding: 6px 8px;
  border-radius: 8px;
  background: var(--md-superficie);
  white-space: pre-wrap;

  &.eu {
    align-self: flex-end;
    background: color-mix(in srgb, var(--md-destaque) 22%, var(--md-superficie));
  }

  &.sistema {
    align-self: center;
    color: var(--md-texto-suave);
    font-size: 11px;
  }

  small {
    color: var(--md-texto-suave);
    font-size: 10px;
  }
}

.md-flut-resposta {
  display: flex;
  gap: 6px;

  textarea {
    flex: 1;
    resize: none;
    background: var(--md-superficie);
    border: 1px solid var(--md-borda);
    border-radius: 8px;
    padding: 6px 8px;
    color: inherit;
    font: inherit;
  }
}

/* ------------------------------------------------------------------
   Planos: recurso fora do plano no menu (cadeado)
------------------------------------------------------------------ */
.md-nav-bloqueado {
  position: relative;
  opacity: 0.55;
}
.md-nav-bloqueado:hover {
  opacity: 0.85;
}
.md-nav-cadeado {
  position: absolute;
  right: 6px;
  bottom: 6px;
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/recursos.scss'
mkdir -p "$BACKUP/apps/api/src/app/empresa" "apps/api/src/app/empresa"; cp 'apps/api/src/app/empresa/empresa.controller.ts' "$BACKUP/apps/api/src/app/empresa/empresa.controller.ts" 2>/dev/null || true
cat > 'apps/api/src/app/empresa/empresa.controller.ts' <<'__MOONDESK_FIM__'
import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtGuard, RequisicaoAutenticada } from '../auth/jwt.guard';
import { PoolClient } from 'pg';
import { DbService } from '../db/db.service';

export interface MembroEquipe {
  id: string;
  nome: string;
  email: string;
  papel: 'admin' | 'supervisor' | 'atendente';
  online: boolean;
  setores: string[];
}

export interface ContratoEmpresa {
  plano: 'minguante' | 'nova' | 'crescente' | 'cheia';
  recursosExtras: string[];
  limiteAtendentes: number;
  situacao: string;
  testeAte: string | null;
}

export interface DadosEmpresa {
  nome: string;
  equipe: MembroEquipe[];
  /** null quando a migration 003 (planos) ainda não rodou. */
  contrato: ContratoEmpresa | null;
}

/**
 * Dados da empresa de quem está logado.
 * Tudo roda com comoUsuario(): o RLS só deixa ver a própria empresa.
 */
@Controller('empresa')
@UseGuards(JwtGuard)
export class EmpresaController {
  constructor(private readonly db: DbService) {}

  /** GET /api/empresa → { nome, equipe, contrato } */
  @Get()
  dados(@Req() req: RequisicaoAutenticada): Promise<DadosEmpresa> {
    return this.db.comoUsuario(req.usuarioId, async (cliente) => {
      const empresa = await cliente.query<{ nome: string }>('select nome from empresas limit 1');
      const equipe = await cliente.query<MembroEquipe>(
        `select p.id, p.nome, p.email, p.papel::text as papel, p.online,
                coalesce(array_agg(s.nome order by s.nome) filter (where s.nome is not null), '{}') as setores
           from perfis p
           left join perfil_setores ps on ps.perfil_id = p.id
           left join setores s on s.id = ps.setor_id
          group by p.id
          order by (p.papel = 'admin') desc, (p.papel = 'supervisor') desc, p.nome`,
      );
      return { nome: empresa.rows[0]?.nome ?? '', equipe: equipe.rows, contrato: await this.contrato(cliente) };
    });
  }

  /** Plano e limites do contrato (meu_contrato() da migration 003). */
  private async contrato(cliente: PoolClient): Promise<ContratoEmpresa | null> {
    await cliente.query('savepoint antes_contrato');
    try {
      const r = await cliente.query<{
        plano: ContratoEmpresa['plano'];
        recursos_extras: string[];
        limite_atendentes: number;
        situacao: string;
        teste_ate: string | null;
      }>('select plano, recursos_extras, limite_atendentes, situacao, teste_ate::text from meu_contrato()');
      const c = r.rows[0];
      return c
        ? {
            plano: c.plano,
            recursosExtras: c.recursos_extras,
            limiteAtendentes: c.limite_atendentes,
            situacao: c.situacao,
            testeAte: c.teste_ate,
          }
        : null;
    } catch {
      // Função ainda não existe (migration 003 não rodou): o painel segue sem travas de plano
      await cliente.query('rollback to savepoint antes_contrato');
      return null;
    }
  }
}
__MOONDESK_FIM__
echo '  ok  apps/api/src/app/empresa/empresa.controller.ts'
mkdir -p "$BACKUP/database/migrations" "database/migrations"; cp 'database/migrations/003_planos.sql' "$BACKUP/database/migrations/003_planos.sql" 2>/dev/null || true
cat > 'database/migrations/003_planos.sql' <<'__MOONDESK_FIM__'
-- =====================================================================
-- MoonDesk — 003: plano no contrato
-- Rode no SQL Editor do Neon, uma vez, depois das migrations 001 e 002.
--
--   1. contratos ganha o plano (Lua Minguante, Nova, Crescente ou Cheia)
--      e os recursos liberados avulsos.
--   2. meu_contrato(): a equipe da empresa lê o próprio plano e limite,
--      sem ganhar acesso à tabela de contratos (que continua fechada).
--
-- O que cada plano tem fica no catálogo do código (compartilhado/planos.ts);
-- o banco guarda só qual plano o contrato usa.
-- =====================================================================

alter table contratos
  add column if not exists plano text not null default 'crescente'
    check (plano in ('minguante', 'nova', 'crescente', 'cheia')),
  add column if not exists recursos_extras text[] not null default '{}';

-- A MoonDesk Demo (contrato de 50 acessos) fica no Lua Cheia, sem nada travado
update contratos set plano = 'cheia' where limite_atendentes >= 25;

-- ---------------------------------------------------------------------
-- O contrato da empresa de quem está logado
-- ---------------------------------------------------------------------
create or replace function meu_contrato()
returns table (plano text, recursos_extras text[], limite_atendentes int, situacao text, teste_ate date)
language sql stable security definer set search_path = public as $$
  select c.plano, c.recursos_extras, c.limite_atendentes, c.situacao::text, c.teste_ate
    from contratos c
   where c.empresa_id = minha_empresa()
$$;

revoke all on function meu_contrato() from public;
grant execute on function meu_contrato() to moondesk_app;

-- Conferir
select e.nome, c.plano, c.limite_atendentes, c.situacao
  from empresas e join contratos c on c.empresa_id = e.id;

-- Para testar o cadeado no painel (volte para 'cheia' depois):
--   update contratos set plano = 'minguante' where empresa_id = (select id from empresas where nome = 'MoonDesk Demo');
__MOONDESK_FIM__
echo '  ok  database/migrations/003_planos.sql'
if [ -f .gitignore ] && ! grep -qxF ".backup*/" .gitignore; then echo ".backup*/" >> .gitignore; fi
echo "Pronto. Originais em $BACKUP"
