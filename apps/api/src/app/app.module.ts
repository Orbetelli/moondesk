import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { JwtGuard } from './auth/jwt.guard';
import { PlataformaGuard } from './auth/plataforma.guard';
import { DbService } from './db/db.service';
import { EmpresaController } from './empresa/empresa.controller';
import { AdminEmpresasController } from './admin/admin-empresas.controller';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env['JWT_SECRET'];
        if (!secret) throw new Error('JWT_SECRET não definida. Confira o arquivo .env na raiz do projeto.');
        return { secret, signOptions: { expiresIn: '12h' } };
      },
    }),
  ],
  controllers: [AppController, AuthController, EmpresaController, AdminEmpresasController],
  providers: [AppService, DbService, AuthService, JwtGuard, PlataformaGuard],
})
export class AppModule {}
