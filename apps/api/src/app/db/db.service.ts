import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient, QueryResultRow } from 'pg';

/**
 * Acesso ao Postgres (Neon).
 *
 * - query(): roda como dono do banco. Usar só para login e tarefas do sistema.
 * - comoUsuario(): roda dentro de uma transação com o papel "moondesk_app"
 *   e o id do usuário logado. O RLS do banco garante que cada um só vê
 *   os dados da própria empresa e dos próprios setores.
 */
@Injectable()
export class DbService implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor() {
    const url = process.env['DATABASE_URL'];
    if (!url) throw new Error('DATABASE_URL não definida. Confira o arquivo .env na raiz do projeto.');
    this.pool = new Pool({ connectionString: url, max: 10 });
  }

  async query<T extends QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
    const resultado = await this.pool.query<T>(sql, params);
    return resultado.rows;
  }

  async comoUsuario<T>(usuarioId: string, fn: (cliente: PoolClient) => Promise<T>): Promise<T> {
    const cliente = await this.pool.connect();
    try {
      await cliente.query('begin');
      await cliente.query('set local role moondesk_app');
      await cliente.query("select set_config('app.usuario_id', $1, true)", [usuarioId]);
      const resultado = await fn(cliente);
      await cliente.query('commit');
      return resultado;
    } catch (erro) {
      await cliente.query('rollback');
      throw erro;
    } finally {
      cliente.release();
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}