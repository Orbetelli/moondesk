import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtGuard, RequisicaoAutenticada } from '../auth/jwt.guard';
import { DbService } from '../db/db.service';

export interface MembroEquipe {
  id: string;
  nome: string;
  email: string;
  papel: 'admin' | 'supervisor' | 'atendente';
  online: boolean;
  setores: string[];
}

export interface DadosEmpresa {
  nome: string;
  equipe: MembroEquipe[];
}

/**
 * Dados da empresa de quem está logado.
 * Tudo roda com comoUsuario(): o RLS só deixa ver a própria empresa.
 */
@Controller('empresa')
@UseGuards(JwtGuard)
export class EmpresaController {
  constructor(private readonly db: DbService) {}

  /** GET /api/empresa → { nome, equipe } */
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
      return { nome: empresa.rows[0]?.nome ?? '', equipe: equipe.rows };
    });
  }
}
