// Tipos, listas fixas e utilitários do painel da plataforma (/admin).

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
  limiteAtendentes: number;
  atendentesAtivos: number;
  situacao: Situacao;
  inicio: string; // AAAA-MM-DD
  testeAte: string | null; // AAAA-MM-DD
  observacoes: string;
  conviteEnviadoEm: string | null; // ISO
  conviteAceito: boolean;
  chamadosMes: number;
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

export async function consultarCnpj(cnpj: string): Promise<DadosCnpj | null> {
  try {
    const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${soDigitos(cnpj)}`);
    if (!r.ok) return null;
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
    return null;
  }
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