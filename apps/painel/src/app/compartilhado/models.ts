export type StatusChamado = 'fila' | 'em_atendimento' | 'aguardando_cliente' | 'resolvido';

export type Prioridade = 'baixa' | 'media' | 'alta' | 'urgente';

export type Papel = 'admin' | 'supervisor' | 'atendente';

export type Cor = 'gray' | 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'purple' | 'magenta';

export type FaseLua =
  | 'cheia'
  | 'minguante'
  | 'meia'
  | 'crescente'
  | 'nova'
  | 'pausado'
  | 'resolvido';

export type Aba = 'meus' | 'fila' | 'todos';

/** Prazo especial que vale no lugar do SLA da prioridade (por contato ou por etiqueta). */
export interface SlaEspecial {
  primeiraRespostaMin: number;
  resolucaoMin: number;
}

/** De onde veio o SLA especial do chamado (para o selo ⚡ na tela). */
export interface OrigemSla extends SlaEspecial {
  origem: 'contato' | 'etiqueta';
  rotulo: string; // "Cliente" ou o nome da etiqueta
}

export interface Contato {
  id: string;
  nome: string;
  telefone: string; // E.164: +5511987654321
  email?: string;
  empresa?: string;
  observacoes?: string;
  etiquetas?: string[]; // ids de Etiqueta
  /** SLA só deste cliente. Vale mais que o das etiquetas e o da prioridade. */
  slaEspecial?: SlaEspecial | null;
  criadoEm?: Date;
}

export interface Anexo {
  nome: string;
  tipo: 'imagem' | 'documento';
  url: string;
  tamanho: number; // bytes
}

export interface Mensagem {
  id: string;
  autor: 'contato' | 'atendente' | 'sistema';
  autorNome?: string;
  texto: string;
  audio?: string; // duração do áudio, ex.: "2:14"
  anexo?: Anexo;
  criadaEm: Date;
}

export interface MensagemAgendada {
  id: string;
  texto: string;
  enviarEm: Date;
}

export interface Lembrete {
  quando: Date;
  nota: string;
  disparado: boolean;
}

export interface Fechamento {
  motivo: string;
  comentario?: string;
  em: Date;
  porNome: string;
}

export interface NotaInterna {
  id: string;
  autorNome: string;
  texto: string;
  criadaEm: Date;
}

export interface Chamado {
  id: string;
  protocolo: number;
  contato: Contato;
  assunto: string;
  setor: string;
  prioridade: Prioridade;
  etiquetas: string[]; // ids de Etiqueta
  status: StatusChamado;
  atendenteId: string | null;
  atendenteNome: string | null;
  slaInicio: Date;
  prazoResolucao: Date;
  pausadoEm: Date | null;
  resumoLuna?: string;
  mensagens: Mensagem[];
  notas: NotaInterna[];
  naoLidas: number;
  atualizadoEm?: Date;
  agendadas?: MensagemAgendada[];
  lembrete?: Lembrete | null;
  fechamento?: Fechamento;
  /** Preenchido quando o chamado nasceu com SLA especial (do contato ou de uma etiqueta). */
  slaEspecial?: OrigemSla | null;
}

export interface Atalho {
  id: string;
  comando: string;
  descricao: string;
  conteudo: string;
  escopo: 'empresa' | 'setor' | 'pessoal';
  setor?: string;
  /** Id de quem criou. Só vale para escopo 'pessoal': os outros não veem. */
  dono?: string;
}

export interface Usuario {
  id: string;
  nome: string;
}

export interface Atendente {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  setores: string[]; // nomes dos setores
  ativo: boolean;
  online: boolean;
  convitePendente?: boolean;
}

export interface Setor {
  id: string;
  nome: string;
  cor: Cor;
}

export interface Etiqueta {
  id: string;
  nome: string;
  cor: Cor;
  /** Contatos com esta etiqueta herdam este SLA (ex.: "VIP", "Cliente exigente"). */
  sla?: SlaEspecial | null;
}

export interface PoliticaSla {
  prioridade: Prioridade;
  primeiraRespostaMin: number;
  resolucaoMin: number;
}

export interface HorarioDia {
  dia: number; // 0 = domingo
  nome: string;
  aberto: boolean;
  inicio: string; // "08:00"
  fim: string; // "18:00"
}

export const ROTULO_PRIORIDADE: Record<Prioridade, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  urgente: 'Urgente',
};

export const ROTULO_PAPEL: Record<Papel, string> = {
  admin: 'Gestor',
  supervisor: 'Supervisor',
  atendente: 'Atendente',
};

export const CORES: Cor[] = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'magenta'];
