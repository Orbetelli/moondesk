import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { AuthService } from './auth.service';
import { ConfigStore, novoId } from './config.store';
import { Aba, Anexo, Atalho, Chamado, Contato, Mensagem, OrigemSla, Prioridade, Usuario } from './models';
import { calcularSla } from './sla';
import { SomService } from './som.service';

const MIN = 60_000;

function lerPreferencia(chave: string, padrao: boolean): boolean {
  try {
    const v = localStorage.getItem(chave);
    return v === null ? padrao : v === '1';
  } catch {
    return padrao;
  }
}

/** "hoje 15:30", "amanhã 09:00" ou "30/11 09:00" */
export function dataCurta(d: Date): string {
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const alvo = new Date(d);
  alvo.setHours(0, 0, 0, 0);
  const dias = Math.round((alvo.getTime() - hoje.getTime()) / 86_400_000);
  if (dias === 0) return `hoje ${hora}`;
  if (dias === 1) return `amanhã ${hora}`;
  return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hora}`;
}

function minutosDepois(m: number): Date {
  return new Date(Date.now() + m * MIN);
}

/**
 * Estado do painel. Começa vazio até ligar na API;
 * depois as ações viram chamadas à API e o Socket.io alimenta os signals.
 */
function telaEstreita(): boolean {
  try {
    return window.matchMedia('(max-width: 1200px)').matches;
  } catch {
    return false;
  }
}

@Injectable({ providedIn: 'root' })
export class ChamadosStore {
  private readonly som = inject(SomService);
  private readonly config = inject(ConfigStore);

  private readonly auth = inject(AuthService);

  /** Quem está logado (id real do perfil no banco). */
  get eu(): Usuario {
    const p = this.auth.perfil();
    return { id: p?.id ?? '', nome: p?.nome.split(' ')[0] ?? 'Você' };
  }

  /** Nome de quem está logado como aparece na equipe (o mesmo usado em transferências e no supervisor). */
  private get euNomeEquipe(): string {
    const p = this.auth.perfil();
    return this.config.equipe().find((a) => a.id === p?.id)?.nome ?? p?.nome ?? 'Você';
  }

  readonly agora = signal(Date.now());
  readonly chamados = signal<Chamado[]>([]);
  readonly contatos = signal<Contato[]>(contatosUnicos(this.chamados()));
  readonly selecionadoId = signal<string | null>(null);
  readonly aba = signal<Aba>('meus');
  readonly busca = signal('');
  readonly aviso = signal<string | null>(null);

  /** Coluna "Painel do cliente" ao lado do chat (preferência salva). */
  // Em telas até 1200px o painel do cliente é uma gaveta por cima do chat: começa fechado
  readonly painelCliente = signal<boolean>(
    !telaEstreita() && lerPreferencia('moondesk:painel-cliente', true),
  );

  /** Atalhos que este atendente pode usar: da empresa, dos setores dele e os pessoais. */
  readonly atalhos = computed(() => {
    const meusSetores = this.config.equipe().find((a) => a.id === this.eu.id)?.setores ?? [];
    return this.config
      .atalhosVisiveis()
      .filter((a) => a.escopo !== 'setor' || (a.setor !== undefined && meusSetores.includes(a.setor)));
  });

  private readonly ativos = computed(() => this.chamados().filter((c) => c.status !== 'resolvido'));

  readonly meus = computed(() =>
    this.filtrar(
      this.chamados().filter(
        (c) => c.atendenteId === this.eu.id && (c.status === 'em_atendimento' || c.status === 'aguardando_cliente'),
      ),
    ).sort((a, b) => Number(!!b.lembrete?.disparado) - Number(!!a.lembrete?.disparado)),
  );

  /** Fila ordenada pela fase da lua: quem está mais perto de estourar vem primeiro. */
  readonly fila = computed(() => {
    const agora = this.agora();
    return this.filtrar(this.chamados().filter((c) => c.status === 'fila')).sort(
      (a, b) => calcularSla(b, agora).pct - calcularSla(a, agora).pct,
    );
  });

  /** Supervisor e gestor podem agir em qualquer chamado. */
  readonly souSupervisor = computed(() => this.auth.pode().supervisor);

  /**
   * Aba "Todos": supervisor/gestor veem tudo; o atendente vê os chamados
   * dos setores dele (e os que estão com ele).
   */
  readonly todos = computed(() => {
    if (this.souSupervisor()) return this.filtrar(this.chamados());
    const eu = this.eu.id;
    const meusSetores = this.config.equipe().find((a) => a.id === eu)?.setores ?? [];
    return this.filtrar(this.chamados().filter((c) => c.atendenteId === eu || meusSetores.includes(c.setor)));
  });

  /** Pode transferir, etiquetar e mudar prioridade: é dele, está na fila, ou é supervisor. */
  podeMexer(c: Chamado): boolean {
    if (c.status === 'resolvido') return false;
    return this.souSupervisor() || c.status === 'fila' || c.atendenteId === this.eu.id;
  }

  readonly listaAtual = computed(() => {
    const listas: Record<Aba, Chamado[]> = { meus: this.meus(), fila: this.fila(), todos: this.todos() };
    return listas[this.aba()];
  });

  readonly selecionado = computed(() => this.chamados().find((c) => c.id === this.selecionadoId()) ?? null);

  /** Resumo para a área central quando nenhum chamado está aberto. */
  readonly resumo = computed(() => {
    const agora = this.agora();
    const meus = this.meus();
    const aguardando = meus.filter((c) => c.status === 'aguardando_cliente').length;
    const proximo = this.fila()[0] ?? null;
    const urgentes = [...meus, ...this.fila()].filter((c) => {
      const f = calcularSla(c, agora).fase;
      return f === 'crescente' || f === 'nova';
    }).length;
    return {
      meus: meus.length - aguardando,
      aguardando,
      fila: this.fila().length,
      urgentes,
      proximo,
      proximoSla: proximo ? calcularSla(proximo, agora) : null,
    };
  });

  readonly indicadores = computed(() => {
    const agora = this.agora();
    const ativos = this.ativos();
    const estourados = ativos.filter((c) => calcularSla(c, agora).fase === 'nova').length;
    return {
      slaPct: ativos.length ? Math.round((1 - estourados / ativos.length) * 100) : 100,
      naFila: this.chamados().filter((c) => c.status === 'fila').length,
      estourados,
    };
  });

  constructor() {
    setInterval(() => this.agora.set(Date.now()), 15_000);
    setInterval(() => this.verificarHorarios(), 5_000);
    this.selecionadoId.set(this.meus()[0]?.id ?? null);

    // Trocou de usuário (saiu, ou entrou outra pessoa): limpa tudo o que era do anterior
    let anterior: string | null | undefined;
    effect(() => {
      const atual = this.auth.perfil()?.id ?? null;
      untracked(() => {
        if (anterior !== undefined && anterior !== atual) this.limpar();
        anterior = atual;
      });
    });

    // Mudou o SLA de uma etiqueta ou a política de SLA: vale para os chamados abertos
    effect(() => {
      this.config.etiquetas();
      this.config.politicas();
      untracked(() => this.recalcularAbertos());
    });
  }

  /** Esvazia chamados, contatos e seleção (usado ao trocar de usuário). */
  limpar(): void {
    this.chamados.set([]);
    this.contatos.set([]);
    this.selecionadoId.set(null);
    this.aba.set('meus');
    this.busca.set('');
    this.aviso.set(null);
  }

  // ----------------------------------------------------------- chamados

  selecionar(id: string): void {
    this.selecionadoId.set(id);
    this.atualizar(id, (c) => ({ ...c, naoLidas: 0 }));
  }

  assumir(id: string): void {
    this.atualizar(id, (c) => {
      // Supervisor assumindo o chamado de outra pessoa: fica registrado numa nota
      const deOutro = c.atendenteId && c.atendenteId !== this.eu.id;
      const notas = deOutro
        ? [...c.notas, { id: novoId(), autorNome: this.eu.nome, texto: `Assumiu o chamado (estava com ${c.atendenteNome}).`, criadaEm: new Date() }]
        : c.notas;
      return { ...c, status: 'em_atendimento', atendenteId: this.eu.id, atendenteNome: this.euNomeEquipe, notas };
    });
    this.aba.set('meus');
    this.selecionar(id);
  }

  pegarProximo(): void {
    const proximo = this.fila()[0];
    if (proximo) this.assumir(proximo.id);
  }

  alternarAguardando(id: string): void {
    const c = this.buscar(id);
    if (!c) return;
    if (c.status === 'aguardando_cliente') {
      this.retomar(id);
      return;
    }
    this.atualizar(id, (x) => ({ ...x, status: 'aguardando_cliente', pausadoEm: new Date() }));
  }

  receberMensagem(id: string, texto: string): void {
    const c = this.buscar(id);
    if (!c) return;
    if (c.status === 'aguardando_cliente') this.retomar(id);

    const msg: Mensagem = { id: novoId(), autor: 'contato', texto, criadaEm: new Date() };
    const aberto = this.selecionadoId() === id;
    this.atualizar(id, (x) => ({
      ...x,
      status: x.status === 'resolvido' ? 'fila' : x.status,
      mensagens: [...x.mensagens, msg],
      naoLidas: aberto ? 0 : x.naoLidas + 1,
    }));

    this.som.tocar('mensagem');
    this.avisar(`${c.contato.nome.split(' ')[0]} respondeu. O SLA voltou a contar.`);
  }

  enviar(id: string, texto: string, anexo?: Anexo): void {
    const msg: Mensagem = { id: novoId(), autor: 'atendente', autorNome: this.eu.nome, texto, anexo, criadaEm: new Date() };
    this.atualizar(id, (c) => ({ ...c, mensagens: [...c.mensagens, msg] }));
  }

  adicionarNota(id: string, texto: string): void {
    this.atualizar(id, (c) => ({
      ...c,
      notas: [...c.notas, { id: novoId(), autorNome: this.eu.nome, texto, criadaEm: new Date() }],
    }));
  }

  resolver(id: string, motivo: string, comentario = ''): void {
    this.atualizar(id, (c) => ({
      ...c,
      status: 'resolvido',
      pausadoEm: null,
      lembrete: null,
      fechamento: { motivo, comentario: comentario.trim() || undefined, em: new Date(), porNome: this.eu.nome },
    }));
    this.selecionadoId.set(this.meus()[0]?.id ?? id);
    this.avisar('Chamado resolvido.');
  }

  // ------------------------------------------------ agendadas e lembretes

  agendar(id: string, texto: string, enviarEm: Date): void {
    this.atualizar(id, (c) => ({
      ...c,
      agendadas: [...(c.agendadas ?? []), { id: novoId(), texto, enviarEm }].sort(
        (a, b) => a.enviarEm.getTime() - b.enviarEm.getTime(),
      ),
    }));
    this.avisar(`Mensagem agendada para ${dataCurta(enviarEm)}.`);
  }

  cancelarAgendada(id: string, agendadaId: string): void {
    this.atualizar(id, (c) => ({ ...c, agendadas: (c.agendadas ?? []).filter((a) => a.id !== agendadaId) }));
  }

  definirLembrete(id: string, quando: Date, nota: string): void {
    this.atualizar(id, (c) => ({ ...c, lembrete: { quando, nota: nota.trim(), disparado: false } }));
    this.avisar(`Lembrete marcado para ${dataCurta(quando)}.`);
  }

  removerLembrete(id: string): void {
    this.atualizar(id, (c) => ({ ...c, lembrete: null }));
  }

  /** Envia as mensagens agendadas e dispara os lembretes que chegaram na hora. */
  private verificarHorarios(): void {
    const agora = Date.now();
    for (const c of this.chamados()) {
      const vencidas = (c.agendadas ?? []).filter((a) => a.enviarEm.getTime() <= agora);
      if (vencidas.length) {
        this.atualizar(c.id, (x) => ({
          ...x,
          agendadas: (x.agendadas ?? []).filter((a) => a.enviarEm.getTime() > agora),
          mensagens: [
            ...x.mensagens,
            ...vencidas.map((a) => ({
              id: novoId(),
              autor: 'atendente' as const,
              autorNome: this.eu.nome,
              texto: a.texto,
              criadaEm: new Date(),
            })),
          ],
        }));
        this.avisar(`Mensagem agendada enviada para ${c.contato.nome.split(' ')[0]}.`);
      }

      if (c.lembrete && !c.lembrete.disparado && c.lembrete.quando.getTime() <= agora) {
        this.atualizar(c.id, (x) => (x.lembrete ? { ...x, lembrete: { ...x.lembrete, disparado: true } } : x));
        this.som.tocar('alerta');
        this.avisar(`Lembrete: retornar para ${c.contato.nome.split(' ')[0]}${c.lembrete.nota ? ' · ' + c.lembrete.nota : ''}`);
      }
    }
  }

  alternarPainelCliente(): void {
    const novo = !this.painelCliente();
    this.painelCliente.set(novo);
    try {
      localStorage.setItem('moondesk:painel-cliente', novo ? '1' : '0');
    } catch {
      /* sem localStorage */
    }
  }

  /** Passa o chamado para outro atendente, ou devolve para a fila de um setor. */
  transferir(id: string, setor: string, atendenteId: string | null, nota: string): void {
    const destino = atendenteId ? this.config.equipe().find((a) => a.id === atendenteId) : undefined;
    const para = destino ? destino.nome : `fila de ${setor}`;
    const texto = `Transferido para ${para}.${nota.trim() ? ' ' + nota.trim() : ''}`;

    this.atualizar(id, (c) => ({
      ...c,
      setor,
      status: destino ? (c.status === 'aguardando_cliente' ? c.status : 'em_atendimento') : 'fila',
      atendenteId: destino?.id ?? null,
      atendenteNome: destino?.nome ?? null,
      notas: [...c.notas, { id: novoId(), autorNome: this.eu.nome, texto, criadaEm: new Date() }],
    }));
    this.selecionadoId.set(this.meus()[0]?.id ?? null);
    this.avisar(`Chamado transferido para ${para}.`);
  }

  /** Muda a prioridade e recalcula o prazo. Com SLA especial, vale o mais apertado dos dois. */
  definirPrioridade(id: string, prioridade: Prioridade): void {
    this.atualizar(id, (c) => this.comPrazo({ ...c, prioridade }));
  }

  /**
   * SLA especial de um chamado: o do próprio contato vale mais; senão, o mais
   * apertado entre as etiquetas do contato e as etiquetas do chamado.
   */
  private slaDoChamado(contato: Contato, etiquetasChamado: string[]): OrigemSla | null {
    const doContato = this.config.slaDoContato(contato);
    if (doContato?.origem === 'contato') return doContato;
    const candidatos: OrigemSla[] = doContato ? [doContato] : [];
    for (const id of this.config.tem('slaEtiqueta') ? etiquetasChamado : []) {
      const e = this.config.etiqueta(id);
      if (e?.sla) candidatos.push({ ...e.sla, origem: 'etiqueta', rotulo: e.nome });
    }
    candidatos.sort((a, b) => a.resolucaoMin - b.resolucaoMin);
    return candidatos[0] ?? null;
  }

  /** Recalcula SLA especial e prazo de um chamado aberto (prioridade, contato e etiquetas atuais). */
  private comPrazo(c: Chamado): Chamado {
    if (c.status === 'resolvido') return c;
    const especial = this.slaDoChamado(c.contato, c.etiquetas);
    const minutos = Math.min(this.config.politicaDe(c.prioridade).resolucaoMin, especial?.resolucaoMin ?? Infinity);
    const prazo = new Date(c.slaInicio.getTime() + minutos * MIN);
    const igual = prazo.getTime() === c.prazoResolucao.getTime() && JSON.stringify(especial) === JSON.stringify(c.slaEspecial ?? null);
    return igual ? c : { ...c, slaEspecial: especial, prazoResolucao: prazo };
  }

  /** Recalcula todos os chamados abertos (ex.: mudou o SLA de uma etiqueta ou a política). */
  private recalcularAbertos(): void {
    this.chamados.update((l) => {
      const nova = l.map((c) => this.comPrazo(c));
      return nova.some((c, i) => c !== l[i]) ? nova : l;
    });
  }

  /** Prazo de um chamado novo: o mais apertado entre a prioridade e o SLA especial do cliente/etiqueta. */
  private prazoInicial(contato: Contato, prioridade: Prioridade): { minutos: number; slaEspecial: OrigemSla | null } {
    const especial = this.slaDoChamado(contato, []);
    const minutos = Math.min(this.config.politicaDe(prioridade).resolucaoMin, especial?.resolucaoMin ?? Infinity);
    return { minutos, slaEspecial: especial };
  }

  alternarEtiqueta(id: string, etiquetaId: string): void {
    this.atualizar(id, (c) =>
      this.comPrazo({
        ...c,
        etiquetas: c.etiquetas.includes(etiquetaId) ? c.etiquetas.filter((e) => e !== etiquetaId) : [...c.etiquetas, etiquetaId],
      }),
    );
  }

  // ----------------------------------------------------------- contatos

  /** false = o plano não deixa salvar mais contatos (o aviso explica). */
  adicionarContato(dados: Omit<Contato, 'id'>, iniciarConversa: boolean): boolean {
    if (this.config.cheio('contatos', this.contatos().length)) {
      this.avisar(this.config.textoLimite('contatos'));
      return false;
    }
    const contato: Contato = { id: novoId(), criadoEm: new Date(), etiquetas: [], ...dados };
    this.contatos.update((l) => [contato, ...l]);
    if (iniciarConversa) this.iniciarConversa(contato.id);
    else this.avisar(`${contato.nome} foi adicionado aos contatos.`);
    return true;
  }

  atualizarContato(contato: Contato): void {
    this.contatos.update((l) => l.map((c) => (c.id === contato.id ? contato : c)));
    // O SLA especial do contato (ou das etiquetas dele) vale também para o chamado que já está aberto
    this.chamados.update((l) => l.map((c) => (c.contato.id === contato.id ? this.comPrazo({ ...c, contato }) : c)));
    this.avisar('Contato atualizado.');
  }

  chamadosDoContato(contatoId: string): Chamado[] {
    return this.chamados()
      .filter((c) => c.contato.id === contatoId)
      .sort((a, b) => b.protocolo - a.protocolo);
  }

  iniciarConversa(contatoId: string): void {
    const contato = this.contatos().find((c) => c.id === contatoId);
    if (!contato) return;
    const prazo = this.prazoInicial(contato, 'media');
    const chamado: Chamado = {
      id: novoId(),
      protocolo: this.proximoProtocolo(),
      contato,
      assunto: 'Conversa iniciada pela empresa',
      setor: 'Suporte',
      prioridade: 'media',
      etiquetas: [],
      status: 'em_atendimento',
      atendenteId: this.eu.id,
      atendenteNome: this.euNomeEquipe,
      slaInicio: new Date(),
      prazoResolucao: minutosDepois(prazo.minutos),
      slaEspecial: prazo.slaEspecial,
      pausadoEm: null,
      mensagens: [
        {
          id: novoId(),
          autor: 'sistema',
          texto: 'Conversa iniciada. A primeira mensagem precisa ser um modelo aprovado do WhatsApp.',
          criadaEm: new Date(),
        },
      ],
      notas: [],
      naoLidas: 0,
    };
    this.chamados.update((l) => [chamado, ...l]);
    this.aba.set('meus');
    this.selecionar(chamado.id);
  }

  // ----------------------------------------------------- atalhos/rastreio

  codigoRastreio(c: Chamado): string {
    return `MD${c.protocolo}`;
  }

  linkRastreio(c: Chamado): string {
    return `${location.origin}/r/${this.codigoRastreio(c)}`;
  }

  buscarPorCodigo(codigo: string): Chamado | undefined {
    return this.chamados().find((c) => this.codigoRastreio(c).toLowerCase() === codigo.toLowerCase());
  }

  renderizarAtalho(a: Atalho, c: Chamado): string {
    const hora = new Date().getHours();
    const valores: Record<string, string> = {
      saudacao: hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite',
      cliente_nome: c.contato.nome.split(' ')[0],
      atendente: this.eu.nome,
      empresa: this.config.empresa(),
      protocolo: String(c.protocolo),
      link_rastreio: this.linkRastreio(c),
    };
    return a.conteudo.replace(/\{(\w+)\}/g, (trecho, chave: string) => valores[chave] ?? trecho);
  }

  avisar(texto: string): void {
    this.aviso.set(texto);
    clearTimeout(this.avisoTimer);
    this.avisoTimer = setTimeout(() => this.aviso.set(null), 4_500);
  }

  // ----------------------------------------------------------- internos

  private avisoTimer: ReturnType<typeof setTimeout> | undefined;

  private retomar(id: string): void {
    this.atualizar(id, (c) => {
      if (!c.pausadoEm) return { ...c, status: 'em_atendimento' };
      const pausa = Date.now() - c.pausadoEm.getTime();
      return {
        ...c,
        status: 'em_atendimento',
        pausadoEm: null,
        slaInicio: new Date(c.slaInicio.getTime() + pausa),
        prazoResolucao: new Date(c.prazoResolucao.getTime() + pausa),
      };
    });
  }

  /**
   * Simula um cliente mandando mensagem (até ligarmos o WhatsApp).
   * Com um contato existente: se ele tem chamado aberto, a mensagem cai nele; senão abre um novo.
   */
  simularCliente(nome?: string, texto?: string, existente?: Contato): void {
    if (existente) {
      texto ??= 'Oi, preciso de ajuda de novo.';
      const aberto = this.chamadosDoContato(existente.id).find((c) => c.status !== 'resolvido');
      if (aberto) {
        this.receberMensagem(aberto.id, texto);
        return;
      }
    }
    const exemplos = [
      ['Gabriel Nunes', 'Vocês abrem amanhã? Preciso retirar um pedido.'],
      ['Aline Ferraz', 'Quero saber o prazo de entrega para o CEP 09750-000.'],
      ['Thiago Moura', 'A nota fiscal do meu pedido não chegou no e-mail.'],
      ['Camila Duarte', 'Tem esse produto na cor preta?'],
    ];
    const [nomeEx, textoEx] = exemplos[Math.floor(Math.random() * exemplos.length)];
    nome ??= existente?.nome ?? nomeEx;
    texto ??= textoEx;

    const agora = new Date();
    const contato: Contato = existente ?? { id: novoId(), nome, telefone: '+5511900000000', etiquetas: [], criadoEm: agora };
    const prazo = this.prazoInicial(contato, 'media');
    const mensagens: Mensagem[] = [{ id: novoId(), autor: 'contato', texto, criadaEm: agora }];

    // Fora do horário: resposta automática
    const fechado = this.config.foraHorarioAtivo() && !this.config.estaAberto(agora);
    if (fechado) {
      mensagens.push({
        id: novoId(),
        autor: 'atendente',
        autorNome: 'Automático',
        texto: this.config.renderizarForaHorario(agora),
        criadaEm: new Date(agora.getTime() + 1000),
      });
    }

    const chamado: Chamado = {
      id: novoId(),
      protocolo: this.proximoProtocolo(),
      contato,
      assunto: texto,
      setor: 'Suporte',
      prioridade: 'media',
      etiquetas: [],
      status: 'fila',
      atendenteId: null,
      atendenteNome: null,
      slaInicio: agora,
      prazoResolucao: minutosDepois(prazo.minutos),
      slaEspecial: prazo.slaEspecial,
      pausadoEm: null,
      mensagens,
      notas: [],
      naoLidas: 1,
    };
    if (!existente) this.contatos.update((l) => [contato, ...l]);
    this.chamados.update((l) => [...l, chamado]);
    this.som.tocar('mensagem');
    this.avisar(
      fechado
        ? `Novo chamado na fila: ${nome}. Fora do horário: a mensagem automática foi enviada.`
        : `Novo chamado na fila: ${nome}`,
    );
  }

  private proximoProtocolo(): number {
    // Começa em 1001 quando ainda não há chamados (Math.max() de lista vazia dá -Infinity)
    return Math.max(1000, ...this.chamados().map((c) => c.protocolo)) + 1;
  }

  private filtrar(lista: Chamado[]): Chamado[] {
    const q = this.busca().trim().toLowerCase().replace('#', '');
    if (!q) return lista;
    return lista.filter(
      (c) =>
        c.contato.nome.toLowerCase().includes(q) ||
        c.assunto.toLowerCase().includes(q) ||
        String(c.protocolo).includes(q),
    );
  }

  private buscar(id: string): Chamado | undefined {
    return this.chamados().find((c) => c.id === id);
  }

  private atualizar(id: string, fn: (c: Chamado) => Chamado): void {
    this.chamados.update((l) => l.map((c) => (c.id === id ? { ...fn(c), atualizadoEm: new Date() } : c)));
  }
}

// ------------------------------------------------------------------- exemplos

function contatosUnicos(chamados: Chamado[]): Contato[] {
  const mapa = new Map<string, Contato>();
  for (const c of chamados) mapa.set(c.contato.id, c.contato);
  return [...mapa.values()];
}
