import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const prefixo = 'api';
  app.setGlobalPrefix(prefixo);

  // Só o painel pode chamar a API pelo navegador
  app.enableCors({ origin: process.env['PAINEL_URL'] ?? 'http://localhost:4200' });

  const porta = process.env['PORT'] ?? 3000;
  await app.listen(porta);
  Logger.log(`MoonDesk API rodando em http://localhost:${porta}/${prefixo}`);
}

bootstrap();