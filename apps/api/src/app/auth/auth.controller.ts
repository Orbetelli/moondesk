import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthService, Perfil } from './auth.service';
import { JwtGuard, RequisicaoAutenticada } from './jwt.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** POST /api/auth/entrar  { email, senha } → { token, perfil } */
  @Post('entrar')
  @HttpCode(200)
  entrar(@Body() body: { email?: string; senha?: string }) {
    if (!body?.email || !body?.senha) throw new BadRequestException('Preencha e-mail e senha.');
    return this.auth.entrar(body.email, body.senha);
  }

  /** GET /api/auth/eu → perfil do usuário logado */
  @Get('eu')
  @UseGuards(JwtGuard)
  async eu(@Req() req: RequisicaoAutenticada): Promise<Perfil> {
    const perfil = await this.auth.perfil(req.usuarioId);
    if (!perfil) throw new UnauthorizedException('Faça login para continuar.');
    return perfil;
  }

  /** POST /api/auth/trocar-senha  { novaSenha } */
  @Post('trocar-senha')
  @HttpCode(204)
  @UseGuards(JwtGuard)
  async trocarSenha(@Req() req: RequisicaoAutenticada, @Body() body: { novaSenha?: string }): Promise<void> {
    await this.auth.trocarSenha(req.usuarioId, body?.novaSenha ?? '');
  }
}