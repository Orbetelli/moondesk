import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../compartilhado/auth.service';
import { novoId } from '../../compartilhado/config.store';
import { LISTA_PLANOS, PLANOS, PlanoId, ROTULO_RECURSO, Recurso } from '../../compartilhado/planos';
import {
  Alerta,
  Comunicado,
  Empresa,
  ConfigPlataforma,
  Fatura,
  MembroPlataforma,
  PapelPlataforma,
  ROTULO_PAPEL_PLATAFORMA,
  configPadrao,
  FraseEmpresa,
  MembroEquipe,
  PapelEquipe,
  RegistroAcao,
  ROTULO_PAPEL_EQUIPE,
  ROTULO_SITUACAO,
  Situacao,
  competenciaAtual,
  diasAte,
  emailValido,
  situacaoFatura,
  vencimentoDe,
  hojeIso,
  metricasVazias,
  somarDias,
} from './admin.dados';

export type NovaEmpresa = Omit<
  Empresa,
  | 'id'
  | 'atendentesAtivos'
  | 'situacao'
  | 'inicio'
  | 'testeAte'
  | 'conviteEnviadoEm'
  | 'conviteAceito'
  | 'chamadosMes'
  | 'equipe'
  | 'frases'
  | 'metricas'
  | 'faturas'
> & { comecarEmTeste: boolean };

const CHAVE_VISTOS = 'moondesk:alertas-vistos';

function lerVistos(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CHAVE_VISTOS) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Estado do painel da plataforma (equipe MoonDesk).
 * Por enquanto fica só no navegador; cada ação vira uma chamada à API /admin depois.
 * A plataforma NUNCA lê conversas das empresas — só dados de contrato e de uso.
 */
@Injectable({ providedIn: 'root' })
export class AdminStore {
  private readonly auth = inject(AuthService);

  readonly empresas = signal<Empresa[]>([]);
  readonly registro = signal<RegistroAcao[]>([]);
  readonly comunicados = signal<Comunicado[]>([]);
  readonly config = signal<ConfigPlataforma>(configPadrao());

  /** Equipe MoonDesk. Começa com quem está logado como Dono. */
  readonly equipePlataforma = signal<MembroPlataforma[]>([]);

  /** Dono faz tudo; Suporte vê e ajuda, mas não mexe em contrato, dinheiro, configurações nem equipe. */
  readonly souDono = computed(() => this.auth.perfil()?.plataforma === 'dono');
  readonly aviso = signal<string | null>(null);

  /** Alertas que o ADM já viu no pop-up (continuam no sino, mas não sobem de novo). */
  readonly vistos = signal<string[]>(lerVistos());

  constructor() {
    const p = this.auth.perfil();
    if (p) {
      this.equipePlataforma.set([
        {
          id: p.id,
          nome: p.nome,
          email: p.email,
          papel: p.plataforma === 'suporte' ? 'suporte' : 'dono',
          ativo: true,
          convitePendente: false,
          criadoEm: new Date().toISOString(),
        },
      ]);
    }
    this.rotinaDiaria();
    setInterval(() => this.rotinaDiaria(), 60_000);
  }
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
      /** Empresas (sem as canceladas) e faturamento das ativas, por plano. */
      porPlano: LISTA_PLANOS.map((p) => {
        const doPlano = lista.filter((e) => e.situacao !== 'cancelada' && (e.plano ?? 'crescente') === p.id);
        return {
          plano: p,
          empresas: doPlano.length,
          faturamento: doPlano.filter((e) => e.situacao === 'ativa').reduce((s, e) => s + e.valorMensal, 0),
        };
      }),
    };
  });

  // ------------------------------------------------------------ alertas

  readonly alertas = computed<Alerta[]>(() => {
    const lista: Alerta[] = [];
    for (const e of this.empresas()) {
      if (e.situacao === 'cancelada') continue;
      const base = { empresaId: e.id, empresaNome: e.nomeFantasia };

      if (e.situacao === 'teste' && e.testeAte) {
        const d = diasAte(e.testeAte);
        if (d <= this.config().alertaTesteDias) {
          const quando = d <= 0 ? 'acaba hoje' : d === 1 ? 'acaba amanhã' : `acaba em ${d} dias`;
          lista.push({
            ...base,
            chave: `teste-${e.id}-${e.testeAte}-${d <= 0 ? 'hoje' : d === 1 ? 'amanha' : 'breve'}`,
            nivel: d <= 1 ? 'urgente' : 'aviso',
            texto: `O teste grátis ${quando}. Ative o contrato ou estenda o teste.`,
          });
        }
      }
      if (e.situacao === 'suspensa' && e.testeAte && diasAte(e.testeAte) < 0 && e.faturas.length === 0) {
        lista.push({
          ...base,
          chave: `teste-vencido-${e.id}-${e.testeAte}`,
          nivel: 'urgente',
          texto: 'O teste grátis acabou e a empresa foi suspensa automaticamente.',
        });
      }
      for (const f of e.faturas) {
        if (situacaoFatura(f) === 'atrasada') {
          lista.push({
            ...base,
            chave: `fatura-${f.id}`,
            nivel: 'urgente',
            texto: `Fatura de ${f.competencia.split('-').reverse().join('/')} atrasada desde ${f.vencimento.split('-').reverse().join('/')}.`,
          });
        }
      }
      if (e.atendentesAtivos >= e.limiteAtendentes) {
        lista.push({
          ...base,
          chave: `limite-${e.id}-${e.limiteAtendentes}`,
          nivel: 'aviso',
          texto: `Usando todos os ${e.limiteAtendentes} acessos. Boa hora para oferecer mais.`,
        });
      }
      const diasConvite = this.config().alertaConviteDias;
      if (!e.conviteAceito && e.conviteEnviadoEm && Date.now() - new Date(e.conviteEnviadoEm).getTime() > diasConvite * 86_400_000) {
        lista.push({
          ...base,
          chave: `convite-${e.id}-${e.conviteEnviadoEm}`,
          nivel: 'aviso',
          texto: `O gestor ainda não aceitou o convite enviado há mais de ${diasConvite} dias.`,
        });
      }
    }
    return lista.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === 'urgente' ? -1 : 1));
  });

  readonly alertasNovos = computed(() => {
    const vistos = new Set(this.vistos());
    return this.alertas().filter((a) => !vistos.has(a.chave));
  });

  marcarVistos(chaves: string[]): void {
    const todos = [...new Set([...this.vistos(), ...chaves])].slice(-500);
    this.vistos.set(todos);
    try {
      localStorage.setItem(CHAVE_VISTOS, JSON.stringify(todos));
    } catch {
      /* navegador sem localStorage */
    }
  }

  // ---------------------------------------------------------- financeiro

  readonly financeiro = computed(() => {
    const comp = competenciaAtual();
    const faturas = this.empresas().flatMap((e) => e.faturas.map((f) => ({ ...f, empresa: e })));
    const doMes = faturas.filter((f) => f.competencia === comp);
    const soma = (l: { valor: number }[]) => l.reduce((s, f) => s + f.valor, 0);
    return {
      mrr: soma(this.empresas().filter((e) => e.situacao === 'ativa').map((e) => ({ valor: e.valorMensal }))),
      recebidoMes: soma(doMes.filter((f) => f.pagaEm)),
      aReceberMes: soma(doMes.filter((f) => situacaoFatura(f) === 'aberta')),
      atrasado: soma(faturas.filter((f) => situacaoFatura(f) === 'atrasada')),
      faturas: faturas.sort((a, b) => b.vencimento.localeCompare(a.vencimento)),
    };
  });

  marcarPaga(empresaId: string, faturaId: string): void {
    const e = this.porId(empresaId);
    const f = e?.faturas.find((x) => x.id === faturaId);
    if (!e || !f) return;
    this.atualizar(empresaId, {
      faturas: e.faturas.map((x) => (x.id === faturaId ? { ...x, pagaEm: new Date().toISOString() } : x)),
    });
    this.registrar(e, `Marcou como paga a fatura de ${f.competencia.split('-').reverse().join('/')}`);
    this.avisar('Pagamento registrado.');
  }

  desfazerPagamento(empresaId: string, faturaId: string): void {
    const e = this.porId(empresaId);
    const f = e?.faturas.find((x) => x.id === faturaId);
    if (!e || !f) return;
    this.atualizar(empresaId, { faturas: e.faturas.map((x) => (x.id === faturaId ? { ...x, pagaEm: null } : x)) });
    this.registrar(e, `Desfez o pagamento da fatura de ${f.competencia.split('-').reverse().join('/')}`);
  }

  mudarCobranca(empresaId: string, valorMensal: number, diaVencimento: number): void {
    const e = this.porId(empresaId);
    if (!e || valorMensal < 0 || diaVencimento < 1 || diaVencimento > 28) return;
    // A fatura do mês que ainda não foi paga acompanha o novo valor e vencimento
    const comp = competenciaAtual();
    const faturas = e.faturas.map((f) =>
      f.competencia === comp && !f.pagaEm ? { ...f, valor: valorMensal, vencimento: vencimentoDe(comp, diaVencimento) } : f,
    );
    this.atualizar(empresaId, { valorMensal, diaVencimento, faturas });
    this.registrar(e, `Mudou a cobrança para ${valorMensal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} todo dia ${diaVencimento}`);
    this.avisar('Cobrança atualizada.');
    this.gerarFaturas();
  }

  // ---------------------------------------------------------- comunicados

  publicarComunicado(c: Omit<Comunicado, 'id' | 'criadoEm' | 'encerrado' | 'por'>): void {
    const novo: Comunicado = {
      ...c,
      id: novoId(),
      criadoEm: new Date().toISOString(),
      encerrado: false,
      por: this.auth.perfil()?.nome ?? 'Equipe MoonDesk',
    };
    this.comunicados.update((l) => [novo, ...l]);
    this.registrarGeral(`Publicou o comunicado "${novo.titulo}"`);
    this.avisar('Comunicado publicado.');
  }

  encerrarComunicado(id: string): void {
    const c = this.comunicados().find((x) => x.id === id);
    if (!c) return;
    this.comunicados.update((l) => l.map((x) => (x.id === id ? { ...x, encerrado: true } : x)));
    this.registrarGeral(`Encerrou o comunicado "${c.titulo}"`);
  }

  // ------------------------------------------------------ configurações

  salvarConfig(c: ConfigPlataforma): void {
    this.config.set(structuredClone(c));
    this.registrarGeral('Alterou as configurações da plataforma');
    this.avisar('Configurações salvas.');
  }

  restaurarModelos(): void {
    this.config.update((c) => ({ ...c, segmentos: configPadrao().segmentos }));
    this.registrarGeral('Restaurou os modelos de segmento originais');
    this.avisar('Modelos restaurados.');
  }

  // --------------------------------------------------------- equipe MoonDesk

  convidarPlataforma(dados: { nome: string; email: string; papel: PapelPlataforma }): string | null {
    const nome = dados.nome.trim();
    const email = dados.email.trim().toLowerCase();
    if (nome.length < 2) return 'Informe o nome.';
    if (!emailValido(email)) return 'Informe um e-mail válido.';
    if (this.equipePlataforma().some((m) => m.email === email)) return 'Esse e-mail já está na equipe.';
    const membro: MembroPlataforma = {
      id: novoId(),
      nome,
      email,
      papel: dados.papel,
      ativo: true,
      convitePendente: true,
      criadoEm: new Date().toISOString(),
    };
    this.equipePlataforma.update((l) => [...l, membro]);
    this.registrarGeral(`Convidou ${nome} para a equipe MoonDesk (${ROTULO_PAPEL_PLATAFORMA[dados.papel]})`);
    this.avisar(`Convite enviado para ${email}.`);
    return null;
  }

  mudarPapelPlataforma(id: string, papel: PapelPlataforma): void {
    const m = this.equipePlataforma().find((x) => x.id === id);
    if (!m || m.papel === papel) return;
    if (m.papel === 'dono' && this.donosAtivos() === 1) {
      this.avisar('A plataforma precisa de pelo menos um Dono ativo.');
      return;
    }
    this.equipePlataforma.update((l) => l.map((x) => (x.id === id ? { ...x, papel } : x)));
    this.registrarGeral(`Mudou ${m.nome} para ${ROTULO_PAPEL_PLATAFORMA[papel]}`);
  }

  alternarAtivoPlataforma(id: string): void {
    const m = this.equipePlataforma().find((x) => x.id === id);
    if (!m) return;
    if (m.ativo && m.papel === 'dono' && this.donosAtivos() === 1) {
      this.avisar('A plataforma precisa de pelo menos um Dono ativo.');
      return;
    }
    this.equipePlataforma.update((l) => l.map((x) => (x.id === id ? { ...x, ativo: !x.ativo } : x)));
    this.registrarGeral(`${m.ativo ? 'Desativou' : 'Reativou'} ${m.nome} na equipe MoonDesk`);
  }

  private donosAtivos(): number {
    return this.equipePlataforma().filter((m) => m.ativo && m.papel === 'dono').length;
  }

  // ------------------------------------------------------------ empresas

  porId(id: string): Empresa | undefined {
    return this.empresas().find((e) => e.id === id);
  }

  criar(dados: NovaEmpresa): string {
    const { comecarEmTeste, ...resto } = dados;
    const hoje = hojeIso();
    const agora = new Date().toISOString();
    const gestor: MembroEquipe = {
      id: novoId(),
      nome: resto.responsavel.nome,
      email: resto.responsavel.email,
      papel: 'admin',
      ativo: true,
      convitePendente: true,
      criadoEm: agora,
    };
    // A empresa já começa com as frases do segmento
    const frases: FraseEmpresa[] = this.config().segmentos[resto.segmento].atalhos.map((a) => ({
      id: novoId(),
      comando: a.comando.replace(/^\//, ''),
      descricao: '',
      conteudo: a.conteudo,
      criadaPor: 'plataforma',
    }));
    const empresa: Empresa = {
      ...resto,
      id: novoId(),
      atendentesAtivos: 1,
      situacao: comecarEmTeste ? 'teste' : 'ativa',
      inicio: hoje,
      testeAte: comecarEmTeste ? somarDias(hoje, this.config().diasTeste) : null,
      conviteEnviadoEm: new Date().toISOString(),
      conviteAceito: false,
      chamadosMes: 0,
      equipe: [gestor],
      frases,
      metricas: metricasVazias(),
      faturas: [],
    };
    this.empresas.update((l) => [empresa, ...l]);
    this.registrar(empresa, `Criou a empresa e enviou o convite para ${empresa.responsavel.email}`);
    this.gerarFaturas();
    this.avisar(`${empresa.nomeFantasia} criada. Convite enviado para ${empresa.responsavel.email}.`);
    return empresa.id;
  }

  mudarSituacao(id: string, situacao: Situacao, motivo = ''): void {
    const e = this.porId(id);
    if (!e || e.situacao === situacao) return;
    this.atualizar(id, {
      situacao,
      testeAte: situacao === 'teste' ? (e.testeAte ?? somarDias(hojeIso(), this.config().diasTeste)) : e.testeAte,
    });
    const texto = `Mudou a situação de ${ROTULO_SITUACAO[e.situacao]} para ${ROTULO_SITUACAO[situacao]}`;
    this.registrar(e, motivo.trim() ? `${texto} — ${motivo.trim()}` : texto);
    this.avisar(`${e.nomeFantasia}: ${ROTULO_SITUACAO[situacao].toLowerCase()}.`);
    this.gerarFaturas();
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

  // ------------------------------------------------------------ planos

  /**
   * Troca o plano do contrato. Os acessos extras continuam; o valor mensal passa a ser o informado.
   * Não deixa descer para um plano com menos acessos que a equipe ativa.
   */
  trocarPlano(id: string, plano: PlanoId, valorMensal: number): boolean {
    const e = this.porId(id);
    if (!e) return false;
    const atual = PLANOS[e.plano ?? 'crescente'];
    const novo = PLANOS[plano];
    const extras = Math.max(0, e.limiteAtendentes - atual.limites.acessos);
    const limite = novo.limites.acessos + extras;
    if (e.atendentesAtivos > limite) {
      this.avisar(
        `${e.nomeFantasia} tem ${e.atendentesAtivos} acessos ativos e o ${novo.nome} permite ${limite}. Desative alguns antes de trocar.`,
      );
      return false;
    }
    if (novo.id === atual.id && valorMensal === e.valorMensal) return true;
    // A fatura do mês que ainda não foi paga acompanha o novo valor
    const comp = competenciaAtual();
    const faturas = e.faturas.map((f) => (f.competencia === comp && !f.pagaEm ? { ...f, valor: valorMensal } : f));
    this.atualizar(id, {
      plano,
      limiteAtendentes: limite,
      valorMensal,
      faturas,
      // Avulso que o novo plano já inclui deixa de ser avulso
      recursosExtras: (e.recursosExtras ?? []).filter((r) => !novo.recursos.includes(r)),
    });
    const valor = valorMensal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    this.registrar(
      e,
      novo.id === atual.id ? `Mudou o valor do ${novo.nome} para ${valor}` : `Trocou o plano de ${atual.nome} para ${novo.nome} (${valor})`,
    );
    this.avisar(`${e.nomeFantasia}: ${novo.nome}.`);
    this.gerarFaturas();
    return true;
  }

  /** Libera ou tira um recurso avulso, fora do plano. */
  alternarRecursoExtra(id: string, recurso: Recurso): void {
    const e = this.porId(id);
    if (!e || PLANOS[e.plano ?? 'crescente'].recursos.includes(recurso)) return;
    const atuais = e.recursosExtras ?? [];
    const tinha = atuais.includes(recurso);
    this.atualizar(id, { recursosExtras: tinha ? atuais.filter((r) => r !== recurso) : [...atuais, recurso] });
    this.registrar(e, `${tinha ? 'Tirou' : 'Liberou'} o avulso: ${ROTULO_RECURSO[recurso]}`);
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

  // ------------------------------------------------------------ equipe

  /** Convida alguém para a equipe da empresa. Retorna a mensagem de erro, ou null se deu certo. */
  adicionarMembro(empresaId: string, dados: { nome: string; email: string; papel: PapelEquipe }): string | null {
    const e = this.porId(empresaId);
    if (!e) return 'Empresa não encontrada.';
    const nome = dados.nome.trim();
    const email = dados.email.trim().toLowerCase();
    if (nome.length < 2) return 'Informe o nome.';
    if (!emailValido(email)) return 'Informe um e-mail válido.';
    if (e.equipe.some((m) => m.email === email)) return 'Esse e-mail já está na equipe.';
    if (e.atendentesAtivos >= e.limiteAtendentes) {
      return `A empresa já usa ${e.atendentesAtivos} de ${e.limiteAtendentes} acessos. Aumente o limite no Resumo.`;
    }
    if (dados.papel === 'supervisor' && !this.temSupervisor(e)) {
      return `O ${PLANOS[e.plano ?? 'crescente'].nome} não tem o papel de supervisor. Troque o plano ou libere o avulso.`;
    }

    const membro: MembroEquipe = {
      id: novoId(),
      nome,
      email,
      papel: dados.papel,
      ativo: true,
      convitePendente: true,
      criadoEm: new Date().toISOString(),
    };
    this.mudarEquipe(empresaId, [...e.equipe, membro]);
    this.registrar(e, `Convidou ${nome} (${ROTULO_PAPEL_EQUIPE[dados.papel]}) — ${email}`);
    this.avisar(`Convite enviado para ${email}.`);
    return null;
  }

  mudarPapelMembro(empresaId: string, membroId: string, papel: PapelEquipe): void {
    const e = this.porId(empresaId);
    const m = e?.equipe.find((x) => x.id === membroId);
    if (!e || !m || m.papel === papel) return;
    if (m.papel === 'admin' && this.gestoresAtivos(e) === 1) {
      this.avisar('A empresa precisa de pelo menos um gestor ativo.');
      return;
    }
    if (papel === 'supervisor' && !this.temSupervisor(e)) {
      this.avisar(`O ${PLANOS[e.plano ?? 'crescente'].nome} não tem o papel de supervisor.`);
      return;
    }
    this.mudarEquipe(empresaId, e.equipe.map((x) => (x.id === membroId ? { ...x, papel } : x)));
    this.registrar(e, `Mudou ${m.nome} de ${ROTULO_PAPEL_EQUIPE[m.papel]} para ${ROTULO_PAPEL_EQUIPE[papel]}`);
  }

  alternarMembroAtivo(empresaId: string, membroId: string): void {
    const e = this.porId(empresaId);
    const m = e?.equipe.find((x) => x.id === membroId);
    if (!e || !m) return;
    if (m.ativo && m.papel === 'admin' && this.gestoresAtivos(e) === 1) {
      this.avisar('A empresa precisa de pelo menos um gestor ativo.');
      return;
    }
    if (!m.ativo && e.atendentesAtivos >= e.limiteAtendentes) {
      this.avisar(`Limite de ${e.limiteAtendentes} acessos atingido. Aumente o limite no Resumo.`);
      return;
    }
    this.mudarEquipe(empresaId, e.equipe.map((x) => (x.id === membroId ? { ...x, ativo: !x.ativo } : x)));
    this.registrar(e, `${m.ativo ? 'Desativou' : 'Reativou'} ${m.nome}`);
    this.avisar(m.ativo ? `${m.nome} não entra mais no painel.` : `${m.nome} foi reativado.`);
  }

  reenviarConviteMembro(empresaId: string, membroId: string): void {
    const e = this.porId(empresaId);
    const m = e?.equipe.find((x) => x.id === membroId);
    if (!e || !m) return;
    this.registrar(e, `Reenviou o convite para ${m.email}`);
    this.avisar(`Convite reenviado para ${m.email}.`);
  }

  // ------------------------------------------------------------ frases

  /** Cria ou atualiza uma frase. Retorna a mensagem de erro, ou null se deu certo. */
  salvarFrase(empresaId: string, frase: FraseEmpresa): string | null {
    const e = this.porId(empresaId);
    if (!e) return 'Empresa não encontrada.';
    const comando = frase.comando.trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,30}$/.test(comando)) return 'O comando precisa ter de 2 a 30 letras, números, "-" ou "_".';
    if (!frase.conteudo.trim()) return 'Escreva a mensagem.';
    if (e.frases.some((f) => f.comando === comando && f.id !== frase.id)) return `Já existe a frase /${comando}.`;

    const nova: FraseEmpresa = { ...frase, comando, descricao: frase.descricao.trim(), conteudo: frase.conteudo.trim() };
    const existe = e.frases.some((f) => f.id === frase.id);
    this.atualizar(empresaId, {
      frases: existe ? e.frases.map((f) => (f.id === frase.id ? nova : f)) : [...e.frases, nova],
    });
    this.registrar(e, `${existe ? 'Editou' : 'Cadastrou'} a frase /${comando}`);
    this.avisar(`Frase /${comando} salva.`);
    return null;
  }

  removerFrase(empresaId: string, fraseId: string): void {
    const e = this.porId(empresaId);
    const f = e?.frases.find((x) => x.id === fraseId);
    if (!e || !f) return;
    this.atualizar(empresaId, { frases: e.frases.filter((x) => x.id !== fraseId) });
    this.registrar(e, `Removeu a frase /${f.comando}`);
    this.avisar(`Frase /${f.comando} removida.`);
  }

  avisar(texto: string): void {
    this.aviso.set(texto);
    clearTimeout(this.timerAviso);
    this.timerAviso = setTimeout(() => this.aviso.set(null), 3500);
  }

  /** Roda ao abrir e a cada minuto: suspende testes vencidos e gera as faturas do mês. */
  private rotinaDiaria(): void {
    for (const e of this.empresas()) {
      if (this.config().suspenderAoVencer && e.situacao === 'teste' && e.testeAte && diasAte(e.testeAte) < 0) {
        this.atualizar(e.id, { situacao: 'suspensa' });
        this.registrar(e, 'Suspendeu automaticamente: o teste grátis acabou', 'Sistema');
      }
    }
    this.gerarFaturas();
  }

  /** Cria a fatura do mês para cada empresa ativa com valor definido. */
  private gerarFaturas(): void {
    const comp = competenciaAtual();
    for (const e of this.empresas()) {
      if (e.situacao !== 'ativa' || e.valorMensal <= 0) continue;
      if (e.faturas.some((f) => f.competencia === comp)) continue;
      const fatura: Fatura = {
        id: novoId(),
        competencia: comp,
        vencimento: vencimentoDe(comp, e.diaVencimento),
        valor: e.valorMensal,
        pagaEm: null,
      };
      this.atualizar(e.id, { faturas: [fatura, ...e.faturas] });
    }
  }

  /** O plano (ou um avulso) libera o papel de supervisor. */
  private temSupervisor(e: Empresa): boolean {
    return PLANOS[e.plano ?? 'crescente'].recursos.includes('supervisor') || (e.recursosExtras ?? []).includes('supervisor');
  }

  private gestoresAtivos(e: Empresa): number {
    return e.equipe.filter((m) => m.ativo && m.papel === 'admin').length;
  }

  /** Atualiza a equipe e recalcula quantos acessos estão em uso. */
  private mudarEquipe(id: string, equipe: MembroEquipe[]): void {
    this.atualizar(id, { equipe, atendentesAtivos: equipe.filter((m) => m.ativo).length });
  }

  private atualizar(id: string, dados: Partial<Empresa>): void {
    this.empresas.update((l) => l.map((e) => (e.id === id ? { ...e, ...dados } : e)));
  }

  private registrarGeral(acao: string): void {
    const item: RegistroAcao = {
      id: novoId(),
      em: new Date().toISOString(),
      por: this.auth.perfil()?.nome ?? 'Equipe MoonDesk',
      empresaId: null,
      empresaNome: null,
      acao,
    };
    this.registro.update((l) => [item, ...l]);
  }

  private registrar(e: Empresa, acao: string, por?: string): void {
    const item: RegistroAcao = {
      id: novoId(),
      em: new Date().toISOString(),
      por: por ?? this.auth.perfil()?.nome ?? 'Equipe MoonDesk',
      empresaId: e.id,
      empresaNome: e.nomeFantasia,
      acao,
    };
    this.registro.update((l) => [item, ...l]);
  }
}
