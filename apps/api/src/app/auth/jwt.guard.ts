import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export interface RequisicaoAutenticada {
  headers: { authorization?: string };
  usuarioId: string;
}

/** Exige o cabeçalho "Authorization: Bearer <token>" válido. */
@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<RequisicaoAutenticada>();
    const [tipo, token] = (req.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new UnauthorizedException('Faça login para continuar.');

    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
      req.usuarioId = payload.sub;
      return true;
    } catch {
      throw new UnauthorizedException('Sua sessão expirou. Entre de novo.');
    }
  }
}