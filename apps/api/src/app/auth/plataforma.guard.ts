import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RequisicaoAutenticada } from './jwt.guard';

/**
 * Rotas /api/admin: só para a equipe MoonDesk.
 * Use sempre depois do JwtGuard:  @UseGuards(JwtGuard, PlataformaGuard)
 */
@Injectable()
export class PlataformaGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<RequisicaoAutenticada>();
    const papel = await this.auth.papelPlataforma(req.usuarioId);
    if (!papel) throw new ForbiddenException('Acesso só para a equipe MoonDesk.');
    return true;
  }
}