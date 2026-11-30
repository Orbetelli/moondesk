import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../core/auth.service';
import { novoId } from '../core/config.store';
import { Empresa, RegistroAcao, ROTULO_SITUACAO, Situacao, diasAte, hojeIso, somarDias } from './admin.dados';

export type NovaEmpresa = Omit<
  Empresa,
  'id' | 'atendentesAtivos' | 'situacao' | 'inicio' | 'testeAte' | 'conviteEnviadoEm' | 'conviteAceito' | 'chamadosMes'
> & { comecarEmTeste: boolean };

const DIAS_TESTE = 14;

/**
 * Estado do painel da plataforma (equipe MoonDesk).
 * Por enquanto com dados de exemplo; cada ação vira uma chamada à API /admin depois.
 * A plataforma NUNCA lê conversas das empresas — só dados de contrato e de uso.
 */
@Injectable({ providedIn: 'root' })
export class AdminStore {
  private readonly auth = inject(AuthService);

  readonly empresas = signal<Empresa[]>([]);
  readonly registro = signal<RegistroAcao[]>([]);
  readonly aviso = signal<string | null>(null);
  private timerAviso: ReturnType<typeof setTimeout> | undefined;

  readonly indicadores = computed(() => {
    const lista = this.empresas();
    const ativas = lista.filter((e) => e.situacao === 'ativa');
    const emTeste = lista.filter((e) => e.situacao === 'teste');
    return {
      total: lista.length,
      ativas: ativas.length,
      emTeste: emTeste.length,
      suspensas: lista.filter((e) => e.situacao === 'suspensa').length,
      atendentes: lista.filter((e) => e.situacao !== 'cancelada').reduce((s, e) => s + e.atendentesAtivos, 0),
      chamadosMes: lista.reduce((s, e) => s + e.chamadosMes, 0),
      testesAcabando: emTeste.filter((e) => e.testeAte && diasAte(e.testeAte) <= 3),
      convitesPendentes: lista.filter((e) => e.situacao !== 'cancelada' && !e.conviteAceito),
      noLimite: lista.filter((e) => e.situacao !== 'cancelada' && e.atendentesAtivos >= e.limiteAtendentes),
    };
  });

  porId(id: string): Empresa | undefined {
    return this.empresas().find((e) => e.id === id);
  }

  criar(dados: NovaEmpresa): string {
    const { comecarEmTeste, ...resto } = dados;
    const hoje = hojeIso();
    const empresa: Empresa = {
      ...resto,
      id: novoId(),
      atendentesAtivos: 0,
      situacao: comecarEmTeste ? 'teste' : 'ativa',
      inicio: hoje,
      testeAte: comecarEmTeste ? somarDias(hoje, DIAS_TESTE) : null,
      conviteEnviadoEm: new Date().toISOString(),
      conviteAceito: false,
      chamadosMes: 0,
    };
    this.empresas.update((l) => [empresa, ...l]);
    this.registrar(empresa, `Criou a empresa e enviou o convite para ${empresa.responsavel.email}`);
    this.avisar(`${empresa.nomeFantasia} criada. Convite enviado para ${empresa.responsavel.email}.`);
    return empresa.id;
  }

  mudarSituacao(id: string, situacao: Situacao, motivo = ''): void {
    const e = this.porId(id);
    if (!e || e.situacao === situacao) return;
    this.atualizar(id, {
      situacao,
      testeAte: situacao === 'teste' ? (e.testeAte ?? somarDias(hojeIso(), DIAS_TESTE)) : e.testeAte,
    });
    const texto = `Mudou a situação de ${ROTULO_SITUACAO[e.situacao]} para ${ROTULO_SITUACAO[situacao]}`;
    this.registrar(e, motivo.trim() ? `${texto} — ${motivo.trim()}` : texto);
    this.avisar(`${e.nomeFantasia}: ${ROTULO_SITUACAO[situacao].toLowerCase()}.`);
  }

  estenderTeste(id: string, dias: number): void {
    const e = this.porId(id);
    if (!e?.testeAte) return;
    const nova = somarDias(e.testeAte, dias);
    this.atualizar(id, { testeAte: nova });
    this.registrar(e, `Estendeu o teste em ${dias} dias`);
    this.avisar(`Teste de ${e.nomeFantasia} estendido em ${dias} dias.`);
  }

  mudarLimite(id: string, limite: number): void {
    const e = this.porId(id);
    if (!e || limite < 1 || limite === e.limiteAtendentes) return;
    if (limite < e.atendentesAtivos) {
      this.avisar(`A empresa já tem ${e.atendentesAtivos} atendentes ativos. Peça para desativar alguns antes.`);
      return;
    }
    this.atualizar(id, { limiteAtendentes: limite });
    this.registrar(e, `Mudou o limite de atendentes de ${e.limiteAtendentes} para ${limite}`);
    this.avisar('Limite atualizado.');
  }

  reenviarConvite(id: string): void {
    const e = this.porId(id);
    if (!e) return;
    this.atualizar(id, { conviteEnviadoEm: new Date().toISOString() });
    this.registrar(e, `Reenviou o convite para ${e.responsavel.email}`);
    this.avisar(`Convite reenviado para ${e.responsavel.email}.`);
  }

  salvarDados(id: string, dados: Partial<Empresa>): void {
    const e = this.porId(id);
    if (!e) return;
    this.atualizar(id, dados);
    this.registrar(e, 'Editou os dados da empresa');
    this.avisar('Dados salvos.');
  }

  avisar(texto: string): void {
    this.aviso.set(texto);
    clearTimeout(this.timerAviso);
    this.timerAviso = setTimeout(() => this.aviso.set(null), 3500);
  }

  private atualizar(id: string, dados: Partial<Empresa>): void {
    this.empresas.update((l) => l.map((e) => (e.id === id ? { ...e, ...dados } : e)));
  }

  private registrar(e: Empresa, acao: string): void {
    const item: RegistroAcao = {
      id: novoId(),
      em: new Date().toISOString(),
      por: this.auth.perfil()?.nome ?? 'Equipe MoonDesk',
      empresaId: e.id,
      empresaNome: e.nomeFantasia,
      acao,
    };
    this.registro.update((l) => [item, ...l]);
  }
}

