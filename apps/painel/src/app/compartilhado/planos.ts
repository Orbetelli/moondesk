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
