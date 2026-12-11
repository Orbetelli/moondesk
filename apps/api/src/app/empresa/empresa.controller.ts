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
