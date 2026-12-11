import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { JwtGuard, RequisicaoAutenticada } from '../auth/jwt.guard';
import { PlataformaGuard } from '../auth/plataforma.guard';
import { DbService } from '../db/db.service';

/**
 * /api/admin/empresas — empresas e contratos, só para a equipe MoonDesk.
 * Roda com o dono do banco (fora do RLS das empresas). Nunca lê conversas:
 * só cadastro, contrato e a lista de quem tem acesso.
 * Ler: Dono e Suporte. Criar e alterar: só o Dono.
 */

const PLANOS = ['minguante', 'nova', 'crescente', 'cheia'];
const SITUACOES = ['teste', 'ativa', 'suspensa', 'cancelada'];
const SEGMENTOS = ['varejo', 'saude', 'telerradiologia', 'comunicacao', 'servicos', 'educacao', 'tecnologia', 'outro'];

/** Campo do /admin → tabela e coluna no banco. */
const CAMPOS: Record<string, { tabela: 'empresas' | 'contratos'; coluna: string }> = {
  nomeFantasia: { tabela: 'empresas', coluna: 'nome' },
  razaoSocial: { tabela: 'empresas', coluna: 'razao_social' },
  cnpj: { tabela: 'empresas', coluna: 'documento' },
  segmento: { tabela: 'empresas', coluna: 'segmento' },
  pais: { tabela: 'empresas', coluna: 'pais' },
  cep: { tabela: 'empresas', coluna: 'cep' },
  estado: { tabela: 'empresas', coluna: 'estado' },
  cidade: { tabela: 'empresas', coluna: 'cidade' },
  endereco: { tabela: 'empresas', coluna: 'endereco' },
  telefone: { tabela: 'empresas', coluna: 'telefone' },
  emailContato: { tabela: 'empresas', coluna: 'email_contato' },
  situacao: { tabela: 'contratos', coluna: 'situacao' },
  limiteAtendentes: { tabela: 'contratos', coluna: 'limite_atendentes' },
  testeAte: { tabela: 'contratos', coluna: 'teste_ate' },
  observacoes: { tabela: 'contratos', coluna: 'observacoes_internas' },
  conviteEnviadoEm: { tabela: 'contratos', coluna: 'convite_enviado_em' },
  plano: { tabela: 'contratos', coluna: 'plano' },
  recursosExtras: { tabela: 'contratos', coluna: 'recursos_extras' },
  valorMensal: { tabela: 'contratos', coluna: 'valor_mensal' },
  diaVencimento: { tabela: 'contratos', coluna: 'dia_vencimento' },
};

interface LinhaEmpresa {
  id: string;
  nome: string;
  razao_social: string | null;
  documento: string | null;
  segmento: string;
  pais: string;
  cep: string | null;
  estado: string | null;
  cidade: string | null;
  endereco: string | null;
  telefone: string | null;
  email_contato: string | null;
  situacao: string;
  limite_atendentes: number;
  inicio: string;
  teste_ate: string | null;
  responsavel_nome: string;
  responsavel_email: string;
  responsavel_telefone: string | null;
  convite_enviado_em: string | null;
  convite_aceito_em: string | null;
  observacoes_internas: string | null;
  plano: string;
  recursos_extras: string[];
  valor_mensal: number;
  dia_vencimento: number;
  equipe: { id: string; nome: string; email: string; papel: string; trocarSenha: boolean; criadoEm: string }[];
}

const SELECT_EMPRESAS = `
  select e.id, e.nome, e.razao_social, e.documento, e.segmento, e.pais, e.cep, e.estado, e.cidade,
         e.endereco, e.telefone, e.email_contato,
         c.situacao::text as situacao, c.limite_atendentes, c.inicio::text as inicio, c.teste_ate::text as teste_ate,
         c.responsavel_nome, c.responsavel_email, c.responsavel_telefone,
         c.convite_enviado_em, c.convite_aceito_em, c.observacoes_internas,
         c.plano, c.recursos_extras, c.valor_mensal::float8 as valor_mensal, c.dia_vencimento,
         coalesce((
           select json_agg(json_build_object(
                    'id', p.id, 'nome', p.nome, 'email', p.email, 'papel', p.papel,
                    'trocarSenha', p.trocar_senha, 'criadoEm', p.criado_em) order by p.criado_em)
             from perfis p where p.empresa_id = e.id), '[]'::json) as equipe
    from empresas e
    join contratos c on c.empresa_id = e.id`;

@Controller('admin/empresas')
@UseGuards(JwtGuard, PlataformaGuard)
export class AdminEmpresasController {
  constructor(
    private readonly db: DbService,
    private readonly auth: AuthService,
  ) {}

  /** GET /api/admin/empresas → todas as empresas com contrato e equipe */
  @Get()
  async listar(): Promise<LinhaEmpresa[]> {
    return this.db.query<LinhaEmpresa>(`${SELECT_EMPRESAS} order by e.criada_em desc`);
  }

  /** POST /api/admin/empresas → cria empresa + contrato. Devolve a empresa criada. */
  @Post()
  async criar(@Req() req: RequisicaoAutenticada, @Body() corpo: Record<string, unknown>): Promise<LinhaEmpresa> {
    await this.exigirDono(req);
    const nome = texto(corpo['nomeFantasia'], 'Nome da empresa', true);
    const resp = (corpo['responsavel'] ?? {}) as Record<string, unknown>;
    const situacao = corpo['situacao'] === 'teste' ? 'teste' : 'ativa';
    const valores = [
      nome,
      slugDe(nome),
      texto(corpo['razaoSocial'], 'Razão social'),
      texto(corpo['cnpj'], 'CNPJ') || null,
      escolha(corpo['segmento'] ?? 'outro', SEGMENTOS, 'Segmento'),
      texto(corpo['pais'], 'País') || 'Brasil',
      texto(corpo['cep'], 'CEP'),
      texto(corpo['estado'], 'Estado'),
      texto(corpo['cidade'], 'Cidade'),
      texto(corpo['endereco'], 'Endereço'),
      texto(corpo['telefone'], 'Telefone'),
      texto(corpo['emailContato'], 'E-mail'),
      situacao,
      inteiro(corpo['limiteAtendentes'], 'Acessos', 1, 500),
      situacao === 'teste' ? data(corpo['testeAte'], 'Fim do teste') : null,
      texto(resp['nome'], 'Nome do responsável', true),
      texto(resp['email'], 'E-mail do responsável', true),
      texto(resp['telefone'], 'Telefone do responsável') || null,
      texto(corpo['observacoes'], 'Observações') || null,
      escolha(corpo['plano'] ?? 'crescente', PLANOS, 'Plano'),
      recursos(corpo['recursosExtras']),
      numero(corpo['valorMensal'], 'Valor mensal', 0, 1_000_000),
      inteiro(corpo['diaVencimento'] ?? 10, 'Dia do vencimento', 1, 28),
    ];
    try {
      // Um comando só: empresa e contrato nascem juntos ou nenhum dos dois
      const [{ id }] = await this.db.query<{ id: string }>(
        `with e as (
           insert into empresas (nome, slug, razao_social, documento, segmento, pais, cep, estado, cidade,
                                 endereco, telefone, email_contato)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           returning id
         ), c as (
           insert into contratos (empresa_id, situacao, limite_atendentes, teste_ate, responsavel_nome,
                                  responsavel_email, responsavel_telefone, observacoes_internas, plano,
                                  recursos_extras, valor_mensal, dia_vencimento, convite_enviado_em)
           select id, $13::situacao_contrato, $14, $15::date, $16, $17, $18, $19, $20, $21::text[], $22, $23, now() from e
         )
         select id from e`,
        valores,
      );
      await this.registrar(req.usuarioId, id, corpo['acao'] ?? `Criou a empresa ${nome}`);
      return this.buscar(id);
    } catch (erro) {
      throw traduzir(erro);
    }
  }

  /** PATCH /api/admin/empresas/:id → altera cadastro e/ou contrato (só os campos enviados). */
  @Patch(':id')
  @HttpCode(204)
  async alterar(
    @Req() req: RequisicaoAutenticada,
    @Param('id') id: string,
    @Body() corpo: Record<string, unknown>,
  ): Promise<void> {
    await this.exigirDono(req);
    const sets: Record<'empresas' | 'contratos', string[]> = { empresas: [], contratos: [] };
    const valores: unknown[] = [id];

    for (const [campo, bruto] of Object.entries(corpo)) {
      if (campo === 'responsavel') {
        const r = (bruto ?? {}) as Record<string, unknown>;
        valores.push(texto(r['nome'], 'Nome do responsável', true));
        sets.contratos.push(`responsavel_nome = $${valores.length}`);
        valores.push(texto(r['email'], 'E-mail do responsável', true));
        sets.contratos.push(`responsavel_email = $${valores.length}`);
        valores.push(texto(r['telefone'], 'Telefone do responsável') || null);
        sets.contratos.push(`responsavel_telefone = $${valores.length}`);
        continue;
      }
      if (campo === 'conviteAceito') {
        sets.contratos.push(bruto ? 'convite_aceito_em = coalesce(convite_aceito_em, now())' : 'convite_aceito_em = null');
        continue;
      }
      const destino = CAMPOS[campo];
      if (!destino) continue; // campos que ainda ficam só no navegador (faturas, frases...)
      valores.push(validar(campo, bruto));
      const cast = campo === 'situacao' ? '::situacao_contrato' : campo === 'recursosExtras' ? '::text[]' : campo === 'testeAte' ? '::date' : '';
      sets[destino.tabela].push(`${destino.coluna} = $${valores.length}${cast}`);
    }
    if (!sets.empresas.length && !sets.contratos.length) {
      // Só o registro de uma ação (ex.: "Reenviou o convite")
      if (typeof corpo['acao'] === 'string') await this.registrar(req.usuarioId, id, corpo['acao']);
      return;
    }

    try {
      // Um comando só, para as duas tabelas mudarem juntas
      const partes: string[] = [];
      if (sets.empresas.length) partes.push(`e as (update empresas set ${sets.empresas.join(', ')} where id = $1 returning id)`);
      if (sets.contratos.length) {
        partes.push(
          `c as (update contratos set ${sets.contratos.join(', ')}, atualizado_em = now() where empresa_id = $1 returning empresa_id)`,
        );
      }
      const linhas = await this.db.query<{ n: number }>(
        `with ${partes.join(', ')} select ${sets.empresas.length ? '(select count(*) from e)' : '(select count(*) from c)'}::int as n`,
        valores,
      );
      if (!linhas[0]?.n) throw new NotFoundException('Empresa não encontrada.');
      if (typeof corpo['acao'] === 'string') await this.registrar(req.usuarioId, id, corpo['acao']);
    } catch (erro) {
      throw traduzir(erro);
    }
  }

  private async buscar(id: string): Promise<LinhaEmpresa> {
    const [linha] = await this.db.query<LinhaEmpresa>(`${SELECT_EMPRESAS} where e.id = $1`, [id]);
    if (!linha) throw new NotFoundException('Empresa não encontrada.');
    return linha;
  }

  private async exigirDono(req: RequisicaoAutenticada): Promise<void> {
    if ((await this.auth.papelPlataforma(req.usuarioId)) !== 'dono') {
      throw new ForbiddenException('Só o Dono da plataforma altera empresas e contratos.');
    }
  }

  private async registrar(usuarioId: string, empresaId: string, acao: unknown): Promise<void> {
    if (typeof acao !== 'string' || !acao.trim()) return;
    await this.db.query('insert into plataforma_registro (usuario_id, empresa_id, acao) values ($1, $2, $3)', [
      usuarioId,
      empresaId,
      acao.trim().slice(0, 500),
    ]);
  }
}

// ------------------------------------------------------------ validação

function validar(campo: string, v: unknown): unknown {
  switch (campo) {
    case 'nomeFantasia':
      return texto(v, 'Nome da empresa', true);
    case 'segmento':
      return escolha(v, SEGMENTOS, 'Segmento');
    case 'situacao':
      return escolha(v, SITUACOES, 'Situação');
    case 'plano':
      return escolha(v, PLANOS, 'Plano');
    case 'limiteAtendentes':
      return inteiro(v, 'Acessos', 1, 500);
    case 'diaVencimento':
      return inteiro(v, 'Dia do vencimento', 1, 28);
    case 'valorMensal':
      return numero(v, 'Valor mensal', 0, 1_000_000);
    case 'testeAte':
      return v === null ? null : data(v, 'Fim do teste');
    case 'conviteEnviadoEm':
      return v === null ? null : new Date(String(v)).toISOString();
    case 'recursosExtras':
      return recursos(v);
    case 'cnpj':
    case 'observacoes':
      return texto(v, campo) || null;
    default:
      return texto(v, campo);
  }
}

function texto(v: unknown, nome: string, obrigatorio = false): string {
  if (v === undefined || v === null) v = '';
  if (typeof v !== 'string') throw new BadRequestException(`${nome}: texto inválido.`);
  const t = v.trim().slice(0, 500);
  if (obrigatorio && !t) throw new BadRequestException(`${nome}: obrigatório.`);
  return t;
}

function escolha(v: unknown, opcoes: string[], nome: string): string {
  if (typeof v !== 'string' || !opcoes.includes(v)) throw new BadRequestException(`${nome}: valor inválido.`);
  return v;
}

function inteiro(v: unknown, nome: string, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new BadRequestException(`${nome}: use um número de ${min} a ${max}.`);
  return n;
}

function numero(v: unknown, nome: string, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new BadRequestException(`${nome}: valor inválido.`);
  return Math.round(n * 100) / 100;
}

function data(v: unknown, nome: string): string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new BadRequestException(`${nome}: data inválida.`);
  return v;
}

function recursos(v: unknown): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.some((r) => typeof r !== 'string' || !/^[a-zA-Z]{2,40}$/.test(r))) {
    throw new BadRequestException('Recursos avulsos inválidos.');
  }
  return [...new Set(v as string[])];
}

function slugDe(nome: string): string {
  const base = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `${base || 'empresa'}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Erros do banco em mensagens que o ADM entende. */
function traduzir(erro: unknown): unknown {
  const e = erro as { code?: string; constraint?: string; message?: string };
  if (e?.code === '23505' && e.constraint === 'empresas_documento_unico') {
    return new ConflictException('Já existe uma empresa com esse CNPJ.');
  }
  if (e?.code === 'P0001') return new BadRequestException(e.message);
  if (e?.code === '23514') return new BadRequestException('Algum valor está fora do permitido.');
  return erro;
}
