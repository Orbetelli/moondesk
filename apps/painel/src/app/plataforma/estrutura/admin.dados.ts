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
