import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DbService } from '../db/db.service';

export interface Perfil {
  id: string;
  empresa_id: string;
  nome: string;
  email: string;
  papel: 'admin' | 'supervisor' | 'atendente';
  tema: 'escuro' | 'claro';
  som_notificacao: boolean;
  trocar_senha: boolean;
  /** Papel na equipe MoonDesk (painel /admin). null = não é da plataforma. */
  plataforma: 'dono' | 'suporte' | null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DbService,
    private readonly jwt: JwtService,
  ) {}

  async entrar(email: string, senha: string): Promise<{ token: string; perfil: Perfil }> {
    // A senha é conferida no próprio banco (bcrypt do pgcrypto)
    const [usuario] = await this.db.query<{ id: string }>(
      'select id from auth.users where lower(email) = lower($1) and senha_hash = crypt($2, senha_hash)',
      [email.trim(), senha],
    );
    if (!usuario) throw new UnauthorizedException('E-mail ou senha incorretos.');

    const perfil = await this.perfil(usuario.id);
    if (!perfil) {
      throw new ForbiddenException('Sua conta ainda não está vinculada a uma empresa. Fale com o administrador.');
    }

    await this.db.query('update auth.users set ultimo_login = now() where id = $1', [usuario.id]);
    const token = await this.jwt.signAsync({ sub: usuario.id });
    return { token, perfil };
  }

  async perfil(usuarioId: string): Promise<Perfil | null> {
    const perfil = await this.db.comoUsuario(usuarioId, async (cliente) => {
      const r = await cliente.query<Omit<Perfil, 'plataforma'>>(
        `select id, empresa_id, nome, email, papel, tema, som_notificacao, trocar_senha
           from perfis where id = auth.uid()`,
      );
      return r.rows[0] ?? null;
    });
    if (!perfil) return null;
    return { ...perfil, plataforma: await this.papelPlataforma(usuarioId) };
  }

  /** Papel na equipe MoonDesk. Lido como dono do banco: a tabela fica fora do RLS das empresas. */
  async papelPlataforma(usuarioId: string): Promise<Perfil['plataforma']> {
    const [linha] = await this.db.query<{ papel: 'dono' | 'suporte' }>(
      'select papel from plataforma_usuarios where usuario_id = $1 and ativo',
      [usuarioId],
    );
    return linha?.papel ?? null;
  }

  async trocarSenha(usuarioId: string, novaSenha: string): Promise<void> {
    if (novaSenha.length < 8) throw new BadRequestException('A senha precisa ter pelo menos 8 caracteres.');

    const [igual] = await this.db.query(
      'select 1 from auth.users where id = $1 and senha_hash = crypt($2, senha_hash)',
      [usuarioId, novaSenha],
    );
    if (igual) throw new BadRequestException('A nova senha precisa ser diferente da atual.');

    await this.db.query("update auth.users set senha_hash = crypt($2, gen_salt('bf', 10)) where id = $1", [
      usuarioId,
      novaSenha,
    ]);
    await this.db.comoUsuario(usuarioId, (cliente) =>
      cliente.query('update perfis set trocar_senha = false where id = auth.uid()'),
    );
  }
}
