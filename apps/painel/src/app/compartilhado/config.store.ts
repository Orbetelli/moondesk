import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { Atalho, Atendente, Contato, Cor, Etiqueta, HorarioDia, OrigemSla, Papel, PoliticaSla, Prioridade, Setor, SlaEspecial } from './models';

function paraMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function novoId(): string {
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Configurações da empresa (setores, etiquetas, SLA, horário, equipe e atalhos).
 * Por enquanto em memória; depois vira chamadas à API.
 */
@Injectable({ providedIn: 'root' })
export class ConfigStore {
  private readonly auth = inject(AuthService);

  /** Nome da empresa. Vem do banco depois do login (GET /empresa). */
  readonly empresa = signal('');

  /**
   * Contrato da empresa com a MoonDesk. Por enquanto um exemplo;
   * quando ligarmos na API, vem da tabela `contratos` (só leitura para a empresa).
   */
  readonly contrato = signal<{ situacao: 'teste' | 'ativa' | 'suspensa'; limite: number; desde: Date; testeAte: Date | null }>({
    situacao: 'ativa',
    limite: 10,
    desde: new Date(),
    testeAte: null,
  });

  /** Acesso do suporte MoonDesk ao painel da empresa: só com autorização do gestor, por tempo limitado. */
  readonly suporte = signal<{ ate: Date | null; historico: { em: Date; texto: string }[] }>({ ate: null, historico: [] });

  readonly setores = signal<Setor[]>([
    { id: 's1', nome: 'Suporte', cor: 'blue' },
    { id: 's2', nome: 'Vendas', cor: 'green' },
  ]);

  readonly etiquetas = signal<Etiqueta[]>([
    { id: 'e1', nome: 'Cliente VIP', cor: 'purple' },
    { id: 'e2', nome: 'Atacado', cor: 'teal' },
    { id: 'e3', nome: 'Troca', cor: 'orange' },
    { id: 'e4', nome: 'Financeiro', cor: 'yellow' },
    { id: 'e5', nome: 'Reclamação', cor: 'red' },
  ]);

  readonly politicas = signal<PoliticaSla[]>([
    { prioridade: 'baixa', primeiraRespostaMin: 60, resolucaoMin: 1440 },
    { prioridade: 'media', primeiraRespostaMin: 30, resolucaoMin: 480 },
    { prioridade: 'alta', primeiraRespostaMin: 15, resolucaoMin: 240 },
    { prioridade: 'urgente', primeiraRespostaMin: 5, resolucaoMin: 60 },
  ]);

  readonly usaHorarioComercial = signal(true);

  readonly horarios = signal<HorarioDia[]>([
    { dia: 1, nome: 'Segunda', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 2, nome: 'Terça', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 3, nome: 'Quarta', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 4, nome: 'Quinta', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 5, nome: 'Sexta', aberto: true, inicio: '08:00', fim: '18:00' },
    { dia: 6, nome: 'Sábado', aberto: true, inicio: '09:00', fim: '13:00' },
    { dia: 0, nome: 'Domingo', aberto: false, inicio: '09:00', fim: '13:00' },
  ]);

  /** Equipe da empresa. Vem do banco depois do login (ids reais dos perfis). */
  readonly equipe = signal<Atendente[]>([]);

  constructor() {
    // Ao entrar (ou trocar de usuário), busca empresa e equipe no banco
    effect(() => {
      const perfil = this.auth.perfil();
      if (perfil) {
        void this.carregarEmpresa(perfil.id);
      } else {
        // Saiu: não deixa a equipe e o nome da empresa para o próximo usuário
        this.empresa.set('');
        this.equipe.set([]);
      }
    });
  }

  private async carregarEmpresa(meuId: string): Promise<void> {
    try {
      const r = await this.auth.chamar<{
        nome: string;
        equipe: { id: string; nome: string; email: string; papel: Papel; online: boolean; setores: string[] }[];
      }>('GET', '/empresa');
      if (r.nome) this.empresa.set(r.nome);
      this.equipe.set(
        r.equipe.map((m) => ({
          id: m.id,
          nome: m.nome,
          email: m.email,
          papel: m.papel,
          setores: m.setores,
          ativo: true,
          online: m.id === meuId || m.online,
        })),
      );
    } catch {
      /* API fora do ar: o painel segue com o que já tem */
    }
  }

  readonly atalhos = signal<Atalho[]>([
    {
      id: 'a1',
      comando: 'bomdia',
      descricao: 'Saudação com o nome do cliente',
      conteudo: '{saudacao}, {cliente_nome}! Aqui é o {atendente} da {empresa}. Já estou verificando o seu chamado #{protocolo}.',
      escopo: 'empresa',
    },
    {
      id: 'a2',
      comando: 'rastreio',
      descricao: 'Link para acompanhar o chamado',
      conteudo: 'Você pode acompanhar seu chamado por aqui: {link_rastreio}',
      escopo: 'empresa',
    },
    {
      id: 'a3',
      comando: 'pix',
      descricao: 'Chave Pix e dados de pagamento',
      conteudo: 'Nossa chave Pix é o CNPJ 00.000.000/0001-00 ({empresa}). Assim que pagar, me envie o comprovante por aqui.',
      escopo: 'setor',
      setor: 'Vendas',
    },
    {
      id: 'a4',
      comando: 'obrigado',
      descricao: 'Encerramento cordial',
      conteudo: 'Obrigado pelo contato, {cliente_nome}! Qualquer coisa é só chamar.',
      escopo: 'empresa',
    },
  ]);

  readonly motivosFechamento = signal<string[]>([
    'Dúvida respondida',
    'Problema resolvido',
    'Troca ou devolução',
    'Venda realizada',
    'Cliente sem retorno',
    'Engano ou spam',
    'Outro',
  ]);

  adicionarMotivo(motivo: string): void {
    const m = motivo.trim();
    if (!m || this.motivosFechamento().some((x) => x.toLowerCase() === m.toLowerCase())) return;
    this.motivosFechamento.update((l) => [...l, m]);
  }

  removerMotivo(motivo: string): void {
    this.motivosFechamento.update((l) => l.filter((x) => x !== motivo));
  }

  readonly equipeAtiva = computed(() => this.equipe().filter((a) => a.ativo && !a.convitePendente));

  // ------------------------------------------------- fora do horário

  readonly foraHorarioAtivo = signal(true);
  readonly mensagemForaHorario = signal(
    'Olá! No momento estamos fora do horário de atendimento. Voltamos {proxima_abertura}. ' +
      'Sua mensagem já está na fila e vamos responder assim que abrirmos. Equipe {empresa}',
  );

  /** A empresa está aberta neste momento? */
  estaAberto(quando: Date = new Date()): boolean {
    const h = this.horarios().find((x) => x.dia === quando.getDay());
    if (!h?.aberto) return false;
    const agora = quando.getHours() * 60 + quando.getMinutes();
    return agora >= paraMinutos(h.inicio) && agora < paraMinutos(h.fim);
  }

  /** Próximo momento em que a empresa abre (null se nenhum dia está aberto). */
  proximaAbertura(depoisDe: Date = new Date()): Date | null {
    for (let i = 0; i <= 7; i++) {
      const dia = new Date(depoisDe);
      dia.setDate(depoisDe.getDate() + i);
      const h = this.horarios().find((x) => x.dia === dia.getDay());
      if (!h?.aberto) continue;
      const [hh, mm] = h.inicio.split(':').map(Number);
      dia.setHours(hh, mm, 0, 0);
      if (dia > depoisDe) return dia;
    }
    return null;
  }

  /** "hoje às 08:00", "amanhã às 08:00" ou "na segunda às 08:00". */
  textoProximaAbertura(depoisDe: Date = new Date()): string {
    const d = this.proximaAbertura(depoisDe);
    if (!d) return 'em breve';
    const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const hoje = new Date(depoisDe);
    hoje.setHours(0, 0, 0, 0);
    const alvo = new Date(d);
    alvo.setHours(0, 0, 0, 0);
    const dias = Math.round((alvo.getTime() - hoje.getTime()) / 86_400_000);
    if (dias === 0) return `hoje às ${hora}`;
    if (dias === 1) return `amanhã às ${hora}`;
    const nome = this.horarios().find((x) => x.dia === d.getDay())?.nome.toLowerCase() ?? '';
    return `${nome === 'sábado' || nome === 'domingo' ? 'no' : 'na'} ${nome} às ${hora}`;
  }

  renderizarForaHorario(quando: Date = new Date()): string {
    const valores: Record<string, string> = {
      proxima_abertura: this.textoProximaAbertura(quando),
      empresa: this.empresa(),
    };
    return this.mensagemForaHorario().replace(/\{(\w+)\}/g, (trecho, chave: string) => valores[chave] ?? trecho);
  }

  politicaDe(p: Prioridade): PoliticaSla {
    return this.politicas().find((x) => x.prioridade === p) ?? { prioridade: p, primeiraRespostaMin: 30, resolucaoMin: 480 };
  }

  /**
   * SLA especial de um contato: o dele primeiro; senão, o mais apertado entre as etiquetas dele.
   * null = usa o SLA normal da prioridade.
   */
  slaDoContato(contato: Contato): OrigemSla | null {
    if (contato.slaEspecial) return { ...contato.slaEspecial, origem: 'contato', rotulo: 'Cliente' };
    const comSla = (contato.etiquetas ?? [])
      .map((id) => this.etiqueta(id))
      .filter((e): e is Etiqueta & { sla: SlaEspecial } => !!e?.sla)
      .sort((a, b) => a.sla.resolucaoMin - b.sla.resolucaoMin);
    const e = comSla[0];
    return e ? { ...e.sla, origem: 'etiqueta', rotulo: e.nome } : null;
  }

  definirSlaEtiqueta(id: string, sla: SlaEspecial | null): void {
    this.etiquetas.update((l) => l.map((e) => (e.id === id ? { ...e, sla } : e)));
  }

  etiqueta(id: string): Etiqueta | undefined {
    return this.etiquetas().find((e) => e.id === id);
  }

  // ------------------------------------------------------------ atalhos

  /** Atalhos que quem está logado enxerga: os pessoais só aparecem para o dono. */
  readonly atalhosVisiveis = computed(() => {
    const meuId = this.auth.perfil()?.id;
    return this.atalhos().filter((a) => a.escopo !== 'pessoal' || (!!meuId && a.dono === meuId));
  });

  salvarAtalho(a: Atalho): void {
    // "Só eu" fica com o dono = quem salvou; nos outros escopos não há dono
    a = a.escopo === 'pessoal' ? { ...a, dono: a.dono ?? this.auth.perfil()?.id } : { ...a, dono: undefined };
    this.atalhos.update((l) => (l.some((x) => x.id === a.id) ? l.map((x) => (x.id === a.id ? a : x)) : [...l, a]));
  }

  removerAtalho(id: string): void {
    this.atalhos.update((l) => l.filter((x) => x.id !== id));
  }

  // ---------------------------------------------------------------- SLA

  definirPolitica(p: Prioridade, campo: 'primeiraRespostaMin' | 'resolucaoMin', valor: number): void {
    if (!Number.isFinite(valor) || valor <= 0) return;
    this.politicas.update((l) => l.map((x) => (x.prioridade === p ? { ...x, [campo]: Math.round(valor) } : x)));
  }

  definirHorario(dia: number, mudanca: Partial<HorarioDia>): void {
    this.horarios.update((l) => l.map((h) => (h.dia === dia ? { ...h, ...mudanca } : h)));
  }

  // ------------------------------------------------- setores e etiquetas

  adicionarSetor(nome: string, cor: Cor): void {
    if (!nome.trim() || this.setores().some((s) => s.nome.toLowerCase() === nome.trim().toLowerCase())) return;
    this.setores.update((l) => [...l, { id: novoId(), nome: nome.trim(), cor }]);
  }

  renomearSetor(id: string, nome: string): void {
    const antigo = this.setores().find((s) => s.id === id)?.nome;
    if (!antigo || !nome.trim()) return;
    this.setores.update((l) => l.map((s) => (s.id === id ? { ...s, nome: nome.trim() } : s)));
    this.equipe.update((l) => l.map((a) => ({ ...a, setores: a.setores.map((s) => (s === antigo ? nome.trim() : s)) })));
  }

  removerSetor(id: string): void {
    const nome = this.setores().find((s) => s.id === id)?.nome;
    this.setores.update((l) => l.filter((s) => s.id !== id));
    this.equipe.update((l) => l.map((a) => ({ ...a, setores: a.setores.filter((s) => s !== nome) })));
  }

  adicionarEtiqueta(nome: string, cor: Cor): void {
    if (!nome.trim() || this.etiquetas().some((e) => e.nome.toLowerCase() === nome.trim().toLowerCase())) return;
    this.etiquetas.update((l) => [...l, { id: novoId(), nome: nome.trim(), cor }]);
  }

  removerEtiqueta(id: string): void {
    this.etiquetas.update((l) => l.filter((e) => e.id !== id));
  }

  // -------------------------------------------------------------- equipe

  /** Pessoas ativas contam no limite do contrato (convites pendentes também). */
  readonly acessosEmUso = computed(() => this.equipe().filter((a) => a.ativo).length);
  readonly limiteAtingido = computed(() => this.acessosEmUso() >= this.contrato().limite);

  /** Retorna false quando o limite do contrato já foi atingido. */
  convidar(nome: string, email: string, papel: Papel, setores: string[]): boolean {
    if (this.limiteAtingido()) return false;
    this.equipe.update((l) => [
      ...l,
      { id: novoId(), nome: nome.trim(), email: email.trim(), papel, setores, ativo: true, online: false, convitePendente: true },
    ]);
    return true;
  }

  autorizarSuporte(horas: number, por: string): void {
    const ate = new Date(Date.now() + horas * 3_600_000);
    const quando = horas >= 24 ? `${horas / 24} dia(s)` : `${horas} hora(s)`;
    this.suporte.update((s) => ({
      ate,
      historico: [{ em: new Date(), texto: `${por} autorizou o suporte MoonDesk por ${quando}` }, ...s.historico],
    }));
  }

  revogarSuporte(por: string): void {
    this.suporte.update((s) => ({
      ate: null,
      historico: [{ em: new Date(), texto: `${por} encerrou o acesso do suporte MoonDesk` }, ...s.historico],
    }));
  }

  atualizarAtendente(id: string, mudanca: Partial<Atendente>): void {
    this.equipe.update((l) => l.map((a) => (a.id === id ? { ...a, ...mudanca } : a)));
  }
}
