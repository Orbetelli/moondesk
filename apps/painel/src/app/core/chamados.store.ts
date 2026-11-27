import { Injectable, computed, inject, signal } from '@angular/core';
import { ConfigStore, novoId } from './config.store';
import { Aba, Anexo, Atalho, Chamado, Contato, Mensagem, Prioridade, Usuario } from './models';
import { calcularSla } from './sla';
import { SomService } from './som.service';

const MIN = 60_000;

function minutosAtras(m: number): Date {
  return new Date(Date.now() - m * MIN);
}

function minutosDepois(m: number): Date {
  return new Date(Date.now() + m * MIN);
}

/**
 * Estado do painel. Por enquanto usa dados de exemplo;
 * depois as ações viram chamadas à API e o Socket.io alimenta os signals.
 */
@Injectable({ providedIn: 'root' })
export class ChamadosStore {
  private readonly som = inject(SomService);
  private readonly config = inject(ConfigStore);

  readonly eu: Usuario = { id: 'eu', nome: 'Ricardo' };

  readonly agora = signal(Date.now());
  readonly chamados = signal<Chamado[]>(criarExemplos(this.eu));
  readonly contatos = signal<Contato[]>(contatosUnicos(this.chamados()));
  readonly selecionadoId = signal<string | null>(null);
  readonly aba = signal<Aba>('meus');
  readonly busca = signal('');
  readonly aviso = signal<string | null>(null);

  /** Atalhos que este atendente pode usar: da empresa, dos setores dele e os pessoais. */
  readonly atalhos = computed(() => {
    const meusSetores = this.config.equipe().find((a) => a.id === this.eu.id)?.setores ?? [];
    return this.config
      .atalhos()
      .filter((a) => a.escopo !== 'setor' || (a.setor !== undefined && meusSetores.includes(a.setor)));
  });

  private readonly ativos = computed(() => this.chamados().filter((c) => c.status !== 'resolvido'));

  readonly meus = computed(() =>
    this.filtrar(
      this.chamados().filter(
        (c) => c.atendenteId === this.eu.id && (c.status === 'em_atendimento' || c.status === 'aguardando_cliente'),
      ),
    ),
  );

  /** Fila ordenada pela fase da lua: quem está mais perto de estourar vem primeiro. */
  readonly fila = computed(() => {
    const agora = this.agora();
    return this.filtrar(this.chamados().filter((c) => c.status === 'fila')).sort(
      (a, b) => calcularSla(b, agora).pct - calcularSla(a, agora).pct,
    );
  });

  readonly todos = computed(() => this.filtrar(this.chamados()));

  readonly listaAtual = computed(() => {
    const listas: Record<Aba, Chamado[]> = { meus: this.meus(), fila: this.fila(), todos: this.todos() };
    return listas[this.aba()];
  });

  readonly selecionado = computed(() => this.chamados().find((c) => c.id === this.selecionadoId()) ?? null);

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
    this.selecionadoId.set(this.meus()[0]?.id ?? null);

    // Simulação: novos clientes entrando na fila
    setTimeout(() => this.simularCliente('Gustavo Henrique', 'Meu cupom de frete grátis sumiu'), 40_000);
    setTimeout(() => this.simularCliente('Larissa Prado', 'Vocês entregam em Santo André?'), 110_000);
  }

  // ----------------------------------------------------------- chamados

  selecionar(id: string): void {
    this.selecionadoId.set(id);
    this.atualizar(id, (c) => ({ ...c, naoLidas: 0 }));
  }

  assumir(id: string): void {
    this.atualizar(id, (c) => ({ ...c, status: 'em_atendimento', atendenteId: this.eu.id, atendenteNome: this.eu.nome }));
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

    // Simulação: o cliente responde depois de alguns segundos
    if (c.contato.nome === 'Juliana Mendes') {
      setTimeout(() => {
        if (this.buscar(id)?.status === 'aguardando_cliente') {
          this.receberMensagem(id, 'Ah, entendi! Então chega na sexta mesmo? Obrigada!');
        }
      }, 8_000);
    }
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

  resolver(id: string): void {
    this.atualizar(id, (c) => ({ ...c, status: 'resolvido', pausadoEm: null }));
    this.selecionadoId.set(this.meus()[0]?.id ?? id);
    this.avisar('Chamado resolvido. A pesquisa de satisfação foi enviada ao cliente.');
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

  /** Muda a prioridade e recalcula o prazo pela política de SLA. */
  definirPrioridade(id: string, prioridade: Prioridade): void {
    const politica = this.config.politicaDe(prioridade);
    this.atualizar(id, (c) => ({
      ...c,
      prioridade,
      prazoResolucao: new Date(c.slaInicio.getTime() + politica.resolucaoMin * MIN),
    }));
  }

  alternarEtiqueta(id: string, etiquetaId: string): void {
    this.atualizar(id, (c) => ({
      ...c,
      etiquetas: c.etiquetas.includes(etiquetaId) ? c.etiquetas.filter((e) => e !== etiquetaId) : [...c.etiquetas, etiquetaId],
    }));
  }

  // ----------------------------------------------------------- contatos

  adicionarContato(dados: Omit<Contato, 'id'>, iniciarConversa: boolean): void {
    const contato: Contato = { id: novoId(), criadoEm: new Date(), etiquetas: [], ...dados };
    this.contatos.update((l) => [contato, ...l]);
    if (iniciarConversa) this.iniciarConversa(contato.id);
    else this.avisar(`${contato.nome} foi adicionado aos contatos.`);
  }

  atualizarContato(contato: Contato): void {
    this.contatos.update((l) => l.map((c) => (c.id === contato.id ? contato : c)));
    this.chamados.update((l) => l.map((c) => (c.contato.id === contato.id ? { ...c, contato } : c)));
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
    const politica = this.config.politicaDe('media');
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
      atendenteNome: this.eu.nome,
      slaInicio: new Date(),
      prazoResolucao: minutosDepois(politica.resolucaoMin),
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

  /** Simula um cliente mandando a primeira mensagem (até ligarmos o WhatsApp). */
  simularCliente(nome?: string, texto?: string): void {
    const exemplos = [
      ['Gabriel Nunes', 'Vocês abrem amanhã? Preciso retirar um pedido.'],
      ['Aline Ferraz', 'Quero saber o prazo de entrega para o CEP 09750-000.'],
      ['Thiago Moura', 'A nota fiscal do meu pedido não chegou no e-mail.'],
      ['Camila Duarte', 'Tem esse produto na cor preta?'],
    ];
    const [nomeEx, textoEx] = exemplos[Math.floor(Math.random() * exemplos.length)];
    nome ??= nomeEx;
    texto ??= textoEx;

    const agora = new Date();
    const contato: Contato = { id: novoId(), nome, telefone: '+5511900000000', etiquetas: [], criadoEm: agora };
    const politica = this.config.politicaDe('media');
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
      prazoResolucao: minutosDepois(politica.resolucaoMin),
      pausadoEm: null,
      mensagens,
      notas: [],
      naoLidas: 1,
    };
    this.contatos.update((l) => [contato, ...l]);
    this.chamados.update((l) => [...l, chamado]);
    this.som.tocar('mensagem');
    this.avisar(
      fechado
        ? `Novo chamado na fila: ${nome}. Fora do horário: a mensagem automática foi enviada.`
        : `Novo chamado na fila: ${nome}`,
    );
  }

  private proximoProtocolo(): number {
    return Math.max(...this.chamados().map((c) => c.protocolo)) + 1;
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

function criarExemplos(eu: Usuario): Chamado[] {
  const contatos: Record<string, Contato> = {};
  const contato = (nome: string, telefone: string, extra: Partial<Contato> = {}): Contato =>
    (contatos[nome] ??= { id: novoId(), nome, telefone, etiquetas: [], criadoEm: minutosAtras(60 * 24 * 30), ...extra });

  const c = (
    protocolo: number,
    pessoa: Contato,
    assunto: string,
    status: Chamado['status'],
    inicioMin: number,
    prazoMin: number,
    atendente: Usuario | null,
    mensagens: Mensagem[],
    extra: Partial<Chamado> = {},
  ): Chamado => ({
    id: novoId(),
    protocolo,
    contato: pessoa,
    assunto,
    setor: 'Suporte',
    prioridade: 'media',
    etiquetas: [],
    status,
    atendenteId: atendente?.id ?? null,
    atendenteNome: atendente?.nome ?? null,
    slaInicio: minutosAtras(inicioMin),
    prazoResolucao: minutosDepois(prazoMin),
    pausadoEm: status === 'aguardando_cliente' ? minutosAtras(10) : null,
    mensagens,
    notas: [],
    naoLidas: 0,
    ...extra,
  });

  const msg = (texto: string, minAtras: number, autor: Mensagem['autor'] = 'contato', audio?: string): Mensagem => ({
    id: novoId(),
    autor,
    texto,
    audio,
    autorNome: autor === 'atendente' ? eu.nome : undefined,
    criadaEm: minutosAtras(minAtras),
  });

  const ana: Usuario = { id: 'ana', nome: 'Ana' };
  const pedro: Usuario = { id: 'pedro', nome: 'Pedro' };

  const juliana = contato('Juliana Mendes', '+5511987654321', { email: 'juliana@email.com', etiquetas: ['e1'] });
  const andre = contato('André Costa', '+5511912345678');

  return [
    c(4821, juliana, 'Pedido #8812', 'em_atendimento', 20, 228, eu,
      [
        msg('Oi, boa tarde. Comprei um vestido de vocês semana passada e até agora nada, o rastreio parou de atualizar...', 20, 'contato', '2:14'),
        msg('Boa tarde, Juliana! Aqui é o Ricardo. Já estou verificando o seu pedido #8812.', 15, 'atendente'),
      ],
      {
        etiquetas: ['e1'],
        resumoLuna:
          'Cliente comprou um vestido no dia 20 e o pedido #8812 ainda não chegou. O rastreio não atualiza há 3 dias. Tom: chateada, quer saber se chega antes do fim de semana.',
        notas: [{ id: novoId(), autorNome: 'Ana', texto: 'A transportadora confirmou atraso na rota, nova previsão é sexta.', criadaEm: minutosAtras(8) }],
      },
    ),
    c(4822, contato('Carlos Pereira', '+5511955554444'), 'Troca de tamanho', 'em_atendimento', 144, 96, eu,
      [msg('Quero trocar o tamanho da camisa, veio M e preciso de G.', 144)], { etiquetas: ['e3'] }),
    c(4823, contato('Fernanda Lima', '+5511944443333'), 'Agendar visita', 'em_atendimento', 200, 40, eu,
      [msg('Gostaria de agendar uma visita ao apartamento no sábado.', 200)], { setor: 'Vendas', prioridade: 'alta' }),
    c(4824, contato('Roberto Alves', '+5511933332222'), 'Boleto não chegou', 'fila', 254, -14, null,
      [msg('O boleto da segunda parcela não chegou no meu e-mail.', 254)], { naoLidas: 1, etiquetas: ['e4'] }),
    c(4825, contato('Patrícia Souza', '+5511922221111'), 'Pedido veio errado', 'fila', 57, 3, null,
      [msg('Pedi a cor azul e veio a vermelha. Preciso trocar urgente.', 57, 'contato', '1:08')],
      { naoLidas: 2, prioridade: 'urgente', etiquetas: ['e5'] }),
    c(4826, contato('Marcos Oliveira', '+5511911110000', { empresa: 'Oliveira Uniformes' }), 'Orçamento para 50 unidades', 'fila', 140, 100, null,
      [msg('Vocês fazem preço para 50 unidades? É para a empresa.', 140)], { naoLidas: 1, setor: 'Vendas', etiquetas: ['e2'] }),
    c(4827, contato('Beatriz Rocha', '+5511900009999'), 'Dúvida sobre o plano anual', 'fila', 20, 220, null,
      [msg('O plano anual pode ser parcelado?', 20)], { naoLidas: 1, prioridade: 'baixa' }),
    c(4818, contato('Lucas Martins', '+5511988887777'), 'Cupom não aplica', 'em_atendimento', 60, 180, ana,
      [msg('O cupom BEMVINDO10 não está funcionando.', 60)]),
    c(4815, contato('Sofia Ribeiro', '+5511977776666'), 'Nota fiscal da compra', 'aguardando_cliente', 90, 150, pedro,
      [msg('Preciso da nota fiscal da compra do dia 18.', 90)], { etiquetas: ['e4'] }),
    c(4810, andre, 'Produto com defeito', 'resolvido', 1500, -1200, ana,
      [msg('O produto chegou com defeito.', 1500)], { etiquetas: ['e3'] }),
    c(4790, juliana, 'Troca de vestido', 'resolvido', 20000, -18000, ana,
      [msg('Quero trocar o vestido por outro modelo.', 20000)]),
  ];
}