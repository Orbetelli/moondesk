#!/usr/bin/env bash
# MoonDesk — Planos: select mostra o plano certo e textos de limite no singular
set -e
if [ ! -f nx.json ]; then echo "Rode na pasta do projeto (onde fica o nx.json)."; exit 1; fi
BACKUP=".backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP/apps/painel/src/app/compartilhado" "apps/painel/src/app/compartilhado"; cp 'apps/painel/src/app/compartilhado/config.store.ts' "$BACKUP/apps/painel/src/app/compartilhado/config.store.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/compartilhado/config.store.ts' <<'__MOONDESK_FIM__'
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { ChaveLimite, PLANOS, PlanoId, ROTULO_LIMITE, Recurso, limiteDe, planoValido, temRecurso } from './planos';
import { Atalho, Atendente, Contato, Cor, Etiqueta, HorarioDia, OrigemSla, Papel, PoliticaSla, Prioridade, Setor, SlaEspecial } from './models';

function paraMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Nome do limite no singular, para "até 1 setor". */
const SINGULAR: Partial<Record<ChaveLimite, string>> = {
  acessos: 'Acesso',
  setores: 'Setor',
  etiquetas: 'Etiqueta',
  atalhosEmpresa: 'Atalho da empresa',
  contatos: 'Contato salvo',
};

/** Promessa que alguém libera depois (marca se já foi liberada). */
function novaEspera(): { promessa: Promise<void>; liberar: () => void; pronta: boolean } {
  const espera = { pronta: false, liberar: () => undefined as void, promessa: Promise.resolve() };
  espera.promessa = new Promise<void>((ok) => {
    espera.liberar = () => {
      espera.pronta = true;
      ok();
    };
  });
  return espera;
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
   * Contrato da empresa com a MoonDesk: vem da tabela `contratos` (GET /empresa, só leitura).
   * Sem a migration 003 na API, fica no Lua Cheia (nada travado).
   */
  readonly contrato = signal<{
    situacao: 'teste' | 'ativa' | 'suspensa';
    limite: number;
    desde: Date;
    testeAte: Date | null;
    plano: PlanoId;
    recursosExtras: Recurso[];
  }>({
    situacao: 'ativa',
    limite: PLANOS.cheia.limites.acessos,
    desde: new Date(),
    testeAte: null,
    plano: 'cheia',
    recursosExtras: [],
  });

  /** O plano do contrato (nome, limites e recursos). */
  readonly plano = computed(() => PLANOS[this.contrato().plano]);

  /** O plano (ou um avulso do contrato) libera este recurso? */
  tem(r: Recurso): boolean {
    const c = this.contrato();
    return temRecurso({ plano: c.plano, recursosExtras: c.recursosExtras, limiteAcessos: c.limite }, r);
  }

  /** Limite do plano (null = sem limite). Acessos = o do contrato, com os extras. */
  limite(chave: ChaveLimite): number | null {
    const c = this.contrato();
    return limiteDe({ plano: c.plano, recursosExtras: c.recursosExtras, limiteAcessos: c.limite }, chave);
  }

  /** Já usou tudo o que o plano permite? */
  cheio(chave: ChaveLimite, usado: number): boolean {
    const l = this.limite(chave);
    return l !== null && usado >= l;
  }

  /** "O Lua Minguante permite até 10 etiquetas. Para mais, troque de plano." */
  textoLimite(chave: ChaveLimite): string {
    const l = this.limite(chave);
    const nome = l === 1 ? (SINGULAR[chave] ?? ROTULO_LIMITE[chave]) : ROTULO_LIMITE[chave];
    return `O ${this.plano().nome} permite até ${l} ${nome.toLowerCase()}. Para mais, fale com a MoonDesk sobre trocar de plano.`;
  }

  /** Quanto de cada limite a empresa usa (o que fica neste store). */
  readonly uso = computed(() => ({
    setores: this.setores().length,
    etiquetas: this.etiquetas().length,
    atalhosEmpresa: this.atalhos().filter((a) => a.escopo !== 'pessoal').length,
  }));

  /** Primeira carga da empresa e do contrato depois do login (os guards esperam por ela). */
  private carga = novaEspera();

  /** Espera a empresa e o contrato chegarem da API (usado pelos guards). */
  aguardarEmpresa(): Promise<void> {
    return this.carga.promessa;
  }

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
        // Uma espera por usuário: a do login, ou uma nova se trocou de usuário
        if (this.carga.pronta) this.carga = novaEspera();
        const espera = this.carga;
        void this.carregarEmpresa(perfil.id).finally(() => espera.liberar());
      } else {
        // Saiu: não deixa a equipe e o nome da empresa para o próximo usuário
        this.empresa.set('');
        this.equipe.set([]);
        this.contrato.update((c) => ({ ...c, plano: 'cheia', recursosExtras: [], limite: PLANOS.cheia.limites.acessos }));
      }
    });
  }

  private async carregarEmpresa(meuId: string): Promise<void> {
    try {
      const r = await this.auth.chamar<{
        nome: string;
        equipe: { id: string; nome: string; email: string; papel: Papel; online: boolean; setores: string[] }[];
        contrato?: {
          plano: string;
          recursosExtras: string[];
          limiteAtendentes: number;
          situacao: string;
          testeAte: string | null;
        } | null;
      }>('GET', '/empresa');
      if (r.nome) this.empresa.set(r.nome);
      if (r.contrato && planoValido(r.contrato.plano)) {
        const c = r.contrato;
        this.contrato.update((atual) => ({
          ...atual,
          plano: c.plano as PlanoId,
          recursosExtras: c.recursosExtras as Recurso[],
          limite: c.limiteAtendentes,
          situacao: c.situacao === 'teste' || c.situacao === 'suspensa' ? c.situacao : 'ativa',
          testeAte: c.testeAte ? new Date(c.testeAte + 'T12:00:00') : null,
        }));
      }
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
    if (contato.slaEspecial && this.tem('slaCliente')) return { ...contato.slaEspecial, origem: 'contato', rotulo: 'Cliente' };
    if (!this.tem('slaEtiqueta')) return null;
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

  /** Devolve a mensagem de erro, ou null quando salvou. Atalhos "Só eu" não contam no limite do plano. */
  salvarAtalho(a: Atalho): string | null {
    // "Só eu" fica com o dono = quem salvou; nos outros escopos não há dono
    a = a.escopo === 'pessoal' ? { ...a, dono: a.dono ?? this.auth.perfil()?.id } : { ...a, dono: undefined };
    const antes = this.atalhos().find((x) => x.id === a.id);
    const passaAContar = a.escopo !== 'pessoal' && (!antes || antes.escopo === 'pessoal');
    if (passaAContar && this.cheio('atalhosEmpresa', this.uso().atalhosEmpresa)) return this.textoLimite('atalhosEmpresa');
    this.atalhos.update((l) => (l.some((x) => x.id === a.id) ? l.map((x) => (x.id === a.id ? a : x)) : [...l, a]));
    return null;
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

  /** Devolve a mensagem de erro, ou null quando adicionou. */
  adicionarSetor(nome: string, cor: Cor): string | null {
    if (!nome.trim()) return 'Informe o nome do setor.';
    if (this.setores().some((s) => s.nome.toLowerCase() === nome.trim().toLowerCase())) return 'Já existe um setor com esse nome.';
    if (this.cheio('setores', this.setores().length)) return this.textoLimite('setores');
    this.setores.update((l) => [...l, { id: novoId(), nome: nome.trim(), cor }]);
    return null;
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

  /** Devolve a mensagem de erro, ou null quando adicionou. */
  adicionarEtiqueta(nome: string, cor: Cor): string | null {
    if (!nome.trim()) return 'Informe o nome da etiqueta.';
    if (this.etiquetas().some((e) => e.nome.toLowerCase() === nome.trim().toLowerCase())) return 'Já existe uma etiqueta com esse nome.';
    if (this.cheio('etiquetas', this.etiquetas().length)) return this.textoLimite('etiquetas');
    this.etiquetas.update((l) => [...l, { id: novoId(), nome: nome.trim(), cor }]);
    return null;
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
    if (papel === 'supervisor' && !this.tem('supervisor')) return false;
    this.equipe.update((l) => [
      ...l,
      { id: novoId(), nome: nome.trim(), email: email.trim(), papel, setores, ativo: true, online: false, convitePendente: true },
    ]);
    return true;
  }

  autorizarSuporte(horas: number, por: string): void {
    const ate = new Date(Date.now() + horas * 3_600_000);
    const dias = horas / 24;
    const quando = horas >= 24 ? `${dias} ${dias === 1 ? 'dia' : 'dias'}` : `${horas} ${horas === 1 ? 'hora' : 'horas'}`;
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
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/compartilhado/config.store.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/paginas" "apps/painel/src/app/plataforma/paginas"; cp 'apps/painel/src/app/plataforma/paginas/configuracoes-plataforma.component.ts' "$BACKUP/apps/painel/src/app/plataforma/paginas/configuracoes-plataforma.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/paginas/configuracoes-plataforma.component.ts' <<'__MOONDESK_FIM__'
import { LISTA_PLANOS, planoValido } from '../../compartilhado/planos';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ConfigPlataforma, LISTA_SEGMENTOS, Segmento } from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';

type CampoNumero = 'diasTeste' | 'limitePadrao' | 'valorPadrao' | 'diaVencimentoPadrao' | 'alertaTesteDias' | 'alertaConviteDias';

/** /admin/configuracoes — padrões da plataforma e modelos de cada segmento. Só o Dono. */
@Component({
  selector: 'md-admin-configuracoes',
  host: { class: 'md-pagina' },
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      <header class="ad-topo">
        <h1>Configurações da plataforma</h1>
        <span class="md-espaco"></span>
        @if (alterado()) {
          <button type="button" class="md-btn" (click)="descartar()">Descartar</button>
        }
        <button type="button" class="md-btn primario" [disabled]="!alterado() || !!erro()" (click)="salvar()">Salvar</button>
      </header>
      @if (erro()) {
        <div class="ad-alerta perigo" role="alert">{{ erro() }}</div>
      }

      <div class="ad-grade">
        <section class="ad-cartao">
          <h2>Novas empresas</h2>
          <div class="ad-form" style="grid-template-columns: repeat(2, 1fr)">
            <label class="ad-campo">
              <span>Dias de teste grátis</span>
              <input type="number" min="1" max="90" [value]="c().diasTeste" (input)="numero('diasTeste', $event)" />
            </label>
            <label class="ad-campo">
              <span>Plano do teste grátis</span>
              <select (change)="escolherPlanoTeste($event)">
                @for (p of planos; track p.id) {
                  <option [value]="p.id" [selected]="p.id === c().planoTeste">{{ p.nome }}</option>
                }
              </select>
              <small>Já vem escolhido na Nova empresa; acessos e valor vêm do plano.</small>
            </label>
            <label class="ad-campo">
              <span>Dia de vencimento padrão</span>
              <input type="number" min="1" max="28" [value]="c().diaVencimentoPadrao" (input)="numero('diaVencimentoPadrao', $event)" />
            </label>
          </div>
        </section>

        <section class="ad-cartao">
          <h2>Alertas e automações</h2>
          <div class="ad-form" style="grid-template-columns: repeat(2, 1fr)">
            <label class="ad-campo">
              <span>Avisar fim do teste com</span>
              <input type="number" min="1" max="30" [value]="c().alertaTesteDias" (input)="numero('alertaTesteDias', $event)" />
              <small>dias de antecedência</small>
            </label>
            <label class="ad-campo">
              <span>Convite parado há mais de</span>
              <input type="number" min="1" max="30" [value]="c().alertaConviteDias" (input)="numero('alertaConviteDias', $event)" />
              <small>dias</small>
            </label>
            <label class="ad-opcao-linha">
              <input type="checkbox" [checked]="c().suspenderAoVencer" (change)="alternarSuspender($event)" />
              Suspender a empresa sozinho quando o teste grátis acabar
            </label>
          </div>
        </section>
      </div>

      <section class="ad-cartao">
        <h2>
          Modelos por segmento
          <span class="md-suave">· o que cada empresa nova já recebe</span>
          <span class="md-espaco"></span>
          <button type="button" class="md-btn pequeno" (click)="store.restaurarModelos(); descartar()">Restaurar originais</button>
        </h2>

        <div class="ad-segmentos" role="group" aria-label="Segmento">
          @for (s of segmentos; track s.valor) {
            <button type="button" [attr.aria-pressed]="seg() === s.valor" (click)="seg.set(s.valor)">{{ s.rotulo }}</button>
          }
        </div>

        @let m = c().segmentos[seg()];
        <div class="ad-grade">
          <div class="ad-campo">
            <span>Setores</span>
            <div class="ad-acoes">
              @for (x of m.setores; track x; let i = $index) {
                <span class="ad-chip">{{ x }} <button type="button" [attr.aria-label]="'Remover ' + x" (click)="remover('setores', i)">×</button></span>
              }
            </div>
            <div class="ad-com-botao">
              <input #novoSetor placeholder="Novo setor" (keydown.enter)="adicionar('setores', novoSetor)" />
              <button type="button" class="md-btn pequeno" (click)="adicionar('setores', novoSetor)">Adicionar</button>
            </div>
          </div>
          <div class="ad-campo">
            <span>Motivos de fechamento</span>
            <div class="ad-acoes">
              @for (x of m.motivos; track x; let i = $index) {
                <span class="ad-chip">{{ x }} <button type="button" [attr.aria-label]="'Remover ' + x" (click)="remover('motivos', i)">×</button></span>
              }
            </div>
            <div class="ad-com-botao">
              <input #novoMotivo placeholder="Novo motivo" (keydown.enter)="adicionar('motivos', novoMotivo)" />
              <button type="button" class="md-btn pequeno" (click)="adicionar('motivos', novoMotivo)">Adicionar</button>
            </div>
          </div>
        </div>

        <div class="ad-campo">
          <span>Frases prontas</span>
          <ul class="ad-lista">
            @for (a of m.atalhos; track a.comando; let i = $index) {
              <li>
                <code class="ad-comando">{{ a.comando }}</code>
                <span class="ad-frase-texto" style="flex: 1">{{ a.conteudo }}</span>
                <button type="button" class="md-btn pequeno" (click)="removerFrase(i)">Remover</button>
              </li>
            } @empty {
              <li class="md-suave">Nenhuma frase neste modelo.</li>
            }
          </ul>
          <div class="ad-form" style="max-width: none">
            <label class="ad-campo ad-c2">
              <span class="sr-only">Comando</span>
              <input #cmd placeholder="/comando" />
            </label>
            <label class="ad-campo ad-c4">
              <span class="sr-only">Mensagem</span>
              <input #txt placeholder="Mensagem (pode usar {cliente_nome}, {protocolo}...)" />
            </label>
          </div>
          <div class="ad-acoes">
            <button type="button" class="md-btn pequeno" (click)="adicionarFrase(cmd, txt)">Adicionar frase</button>
          </div>
        </div>
        <p class="ad-vazio">Mudanças aqui valem para as próximas empresas. As que já existem não mudam.</p>
      </section>
    </main>
  `,
})
export class ConfiguracoesPlataformaComponent {
  readonly store = inject(AdminStore);
  readonly segmentos = LISTA_SEGMENTOS;

  /** Rascunho: só vai para a plataforma quando clicar em Salvar. */
  readonly c = signal<ConfigPlataforma>(structuredClone(this.store.config()));
  readonly seg = signal<Segmento>('varejo');
  readonly alterado = computed(() => JSON.stringify(this.c()) !== JSON.stringify(this.store.config()));

  readonly erro = computed(() => {
    const c = this.c();
    if (!(c.diasTeste >= 1 && c.diasTeste <= 90)) return 'Dias de teste: entre 1 e 90.';
    if (!(c.limitePadrao >= 1 && c.limitePadrao <= 500)) return 'Limite padrão: entre 1 e 500.';
    if (!(c.valorPadrao >= 0)) return 'Valor padrão inválido.';
    if (!(c.diaVencimentoPadrao >= 1 && c.diaVencimentoPadrao <= 28)) return 'Dia de vencimento: entre 1 e 28.';
    if (!(c.alertaTesteDias >= 1 && c.alertaTesteDias <= 30)) return 'Aviso do teste: entre 1 e 30 dias.';
    if (!(c.alertaConviteDias >= 1 && c.alertaConviteDias <= 30)) return 'Aviso de convite: entre 1 e 30 dias.';
    return null;
  });

  readonly planos = LISTA_PLANOS;

  escolherPlanoTeste(ev: Event): void {
    const v = (ev.target as HTMLSelectElement).value;
    if (planoValido(v)) this.c.update((c) => ({ ...c, planoTeste: v }));
  }

  numero(campo: CampoNumero, ev: Event): void {
    const n = Number((ev.target as HTMLInputElement).value);
    const v = !Number.isFinite(n) ? 0 : campo === 'valorPadrao' ? Math.round(n * 100) / 100 : Math.round(n);
    this.c.update((c) => ({ ...c, [campo]: v }));
  }

  alternarSuspender(ev: Event): void {
    const v = (ev.target as HTMLInputElement).checked;
    this.c.update((c) => ({ ...c, suspenderAoVencer: v }));
  }

  adicionar(lista: 'setores' | 'motivos', input: HTMLInputElement): void {
    const v = input.value.trim();
    if (!v) return;
    this.mudarModelo((m) => (m[lista].includes(v) ? m : { ...m, [lista]: [...m[lista], v] }));
    input.value = '';
  }

  remover(lista: 'setores' | 'motivos', i: number): void {
    this.mudarModelo((m) => ({ ...m, [lista]: m[lista].filter((_, j) => j !== i) }));
  }

  adicionarFrase(cmd: HTMLInputElement, txt: HTMLInputElement): void {
    const comando = '/' + cmd.value.trim().toLowerCase().replace(/^\//, '').replace(/[^a-z0-9_-]/g, '');
    const conteudo = txt.value.trim();
    if (comando.length < 3 || !conteudo) return;
    this.mudarModelo((m) =>
      m.atalhos.some((a) => a.comando === comando) ? m : { ...m, atalhos: [...m.atalhos, { comando, conteudo }] },
    );
    cmd.value = '';
    txt.value = '';
  }

  removerFrase(i: number): void {
    this.mudarModelo((m) => ({ ...m, atalhos: m.atalhos.filter((_, j) => j !== i) }));
  }

  salvar(): void {
    if (this.erro()) return;
    this.store.salvarConfig(this.c());
  }

  descartar(): void {
    this.c.set(structuredClone(this.store.config()));
  }

  private mudarModelo(fn: (m: ConfigPlataforma['segmentos'][Segmento]) => ConfigPlataforma['segmentos'][Segmento]): void {
    const s = this.seg();
    this.c.update((c) => ({ ...c, segmentos: { ...c.segmentos, [s]: fn(c.segmentos[s]) } }));
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/paginas/configuracoes-plataforma.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/plataforma/empresas" "apps/painel/src/app/plataforma/empresas"; cp 'apps/painel/src/app/plataforma/empresas/empresa-detalhe.component.ts' "$BACKUP/apps/painel/src/app/plataforma/empresas/empresa-detalhe.component.ts" 2>/dev/null || true
cat > 'apps/painel/src/app/plataforma/empresas/empresa-detalhe.component.ts' <<'__MOONDESK_FIM__'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  EquipeEmpresaComponent,
  FinanceiroEmpresaComponent,
  FrasesEmpresaComponent,
  RelatorioEmpresaComponent,
} from './empresa-abas.component';
import {
  Empresa,
  ROTULO_SITUACAO,
  SEGMENTOS,
  Situacao,
  dataBr,
  dataHoraBr,
  diasAte,
  emailValido,
  formatarCnpj,
  reais,
  situacaoFatura,
} from '../estrutura/admin.dados';
import { AdminStore } from '../estrutura/admin.store';
import { LISTA_PLANOS, PLANOS, Plano, PlanoId, RECURSOS_PRONTOS, ROTULO_RECURSO, Recurso } from '../../compartilhado/planos';

type Aba = 'resumo' | 'dados' | 'atendentes' | 'frases' | 'financeiro' | 'relatorio' | 'historico';

type Edicao = Pick<Empresa, 'nomeFantasia' | 'razaoSocial' | 'cidade' | 'estado' | 'endereco' | 'telefone' | 'emailContato'> & {
  respNome: string;
  respEmail: string;
  respTelefone: string;
};

/** /admin/empresas/:id — contrato, uso, convite e histórico de uma empresa. */
@Component({
  selector: 'md-admin-empresa-detalhe',
  host: { class: 'md-pagina' },
  standalone: true,
  imports: [RouterLink, EquipeEmpresaComponent, FrasesEmpresaComponent, RelatorioEmpresaComponent, FinanceiroEmpresaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="ad-main">
      @if (empresa(); as e) {
        <header class="ad-topo">
          <a class="ad-voltar" routerLink="/admin/empresas">← Empresas</a>
          <h1>{{ e.nomeFantasia }} <span>· {{ segmento(e) }}</span></h1>
          <span [class]="'ad-situacao ' + e.situacao">{{ rotulo[e.situacao] }}</span>
          <span class="ad-plano-chip" [attr.data-plano]="planoDe(e).id">{{ planoDe(e).nome }}</span>
        </header>

        @if (e.situacao === 'suspensa') {
          <div class="ad-alerta perigo">Empresa suspensa: ninguém da equipe dela consegue entrar no painel até ser reativada.</div>
        }
        @if (e.situacao === 'teste' && e.testeAte) {
          <div class="ad-alerta">Teste grátis {{ restante(e.testeAte) }} ({{ data(e.testeAte) }}).</div>
        }

        <nav class="ad-abas" role="tablist" aria-label="Seções da empresa">
          @for (a of abas(); track a.id) {
            <button type="button" role="tab" class="ad-aba" [class.ativa]="aba() === a.id" [attr.aria-selected]="aba() === a.id" (click)="aba.set(a.id)">
              {{ a.rotulo }}
              @if (a.qtd !== null) {
                <span class="ad-aba-qtd">{{ a.qtd }}</span>
              }
            </button>
          }
        </nav>

        @switch (aba()) {
        @case ('dados') {
        <div class="ad-grade">
          <section class="ad-cartao">
            <h2>
              Dados da empresa
              <span class="md-espaco"></span>
              @if (!editando()) {
                <button type="button" class="md-btn pequeno" (click)="comecarEdicao(e)">Editar</button>
              }
            </h2>

            @if (editando(); as ed) {
              <div class="ad-form" style="grid-template-columns: repeat(2, 1fr)">
                <label class="ad-campo"><span>Nome</span><input [value]="ed.nomeFantasia" (input)="editar('nomeFantasia', $event)" /></label>
                <label class="ad-campo"><span>Razão social</span><input [value]="ed.razaoSocial" (input)="editar('razaoSocial', $event)" /></label>
                <label class="ad-campo"><span>Cidade</span><input [value]="ed.cidade" (input)="editar('cidade', $event)" /></label>
                <label class="ad-campo"><span>Estado</span><input [value]="ed.estado" (input)="editar('estado', $event)" /></label>
                <label class="ad-campo ad-c6" style="grid-column: span 2"><span>Endereço</span><input [value]="ed.endereco" (input)="editar('endereco', $event)" /></label>
                <label class="ad-campo"><span>Telefone</span><input [value]="ed.telefone" (input)="editar('telefone', $event)" /></label>
                <label class="ad-campo"><span>E-mail da empresa</span><input [value]="ed.emailContato" (input)="editar('emailContato', $event)" /></label>
                <label class="ad-campo"><span>Responsável</span><input [value]="ed.respNome" (input)="editar('respNome', $event)" /></label>
                <label class="ad-campo" [class.erro]="!emailOk(ed.respEmail)">
                  <span>E-mail do responsável</span><input [value]="ed.respEmail" (input)="editar('respEmail', $event)" />
                </label>
              </div>
              <div class="ad-acoes">
                <button type="button" class="md-btn primario pequeno" [disabled]="!podeSalvar()" (click)="salvarEdicao(e)">Salvar</button>
                <button type="button" class="md-btn pequeno" (click)="editando.set(null)">Cancelar</button>
              </div>
            } @else {
              <dl class="ad-dados">
                <dt>Razão social</dt><dd>{{ e.razaoSocial }}</dd>
                <dt>{{ e.pais === 'Brasil' ? 'CNPJ' : 'Documento' }}</dt><dd>{{ cnpj(e) }}</dd>
                <dt>Local</dt><dd>{{ e.cidade }} · {{ e.estado }} · {{ e.pais }}</dd>
                @if (e.endereco) {
                  <dt>Endereço</dt><dd>{{ e.endereco }}{{ e.cep ? ' · ' + e.cep : '' }}</dd>
                }
                <dt>Telefone</dt><dd>{{ e.telefone || '—' }}</dd>
                <dt>E-mail</dt><dd>{{ e.emailContato || '—' }}</dd>
                <dt>Responsável</dt><dd>{{ e.responsavel.nome }}</dd>
                <dt>Contato</dt><dd>{{ e.responsavel.email }}{{ e.responsavel.telefone ? ' · ' + e.responsavel.telefone : '' }}</dd>
              </dl>
            }
          </section>

        </div>
        }

        @case ('resumo') {
        <div class="ad-grade">
          <section class="ad-cartao">
            <h2>Contrato</h2>
            <dl class="ad-dados">
              <dt>Situação</dt><dd><span [class]="'ad-situacao ' + e.situacao">{{ rotulo[e.situacao] }}</span></dd>
              <dt>Cliente desde</dt><dd>{{ data(e.inicio) }}</dd>
              @if (e.testeAte) {
                <dt>Teste até</dt><dd>{{ data(e.testeAte) }}</dd>
              }
              <dt>Plano</dt><dd>{{ planoDe(e).nome }}</dd>
              <dt>Acessos</dt>
              <dd>
                <div class="ad-uso" [class.cheio]="e.atendentesAtivos >= e.limiteAtendentes">
                  <span class="ad-num">{{ e.atendentesAtivos }} de {{ e.limiteAtendentes }}</span>
                  <span class="ad-uso-barra" aria-hidden="true"><i [style.width.%]="uso(e)"></i></span>
                </div>
              </dd>
              <dt>Chamados no mês</dt><dd class="ad-num">{{ e.chamadosMes.toLocaleString('pt-BR') }}</dd>
            </dl>

            @if (store.souDono()) {
            <div class="ad-linha-acao">
              <label class="ad-campo">
                <span>Acessos ({{ planoDe(e).limites.acessos }} do plano{{ extras(e) > 0 ? ' + ' + extras(e) + ' extra(s)' : '' }})</span>
                <input type="number" min="1" max="500" [value]="e.limiteAtendentes" (input)="limite.set(numero($event))" />
              </label>
              <button type="button" class="md-btn pequeno" [disabled]="!limite() || limite() === e.limiteAtendentes" (click)="salvarLimite(e)">
                Salvar limite
              </button>
            </div>

            <div class="ad-acoes">
              @switch (e.situacao) {
                @case ('teste') {
                  <button type="button" class="md-btn primario pequeno" (click)="store.mudarSituacao(e.id, 'ativa', 'teste convertido')">Ativar contrato</button>
                  <button type="button" class="md-btn pequeno" (click)="store.estenderTeste(e.id, 7)">Estender teste 7 dias</button>
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('suspensa')">Suspender</button>
                }
                @case ('ativa') {
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('suspensa')">Suspender</button>
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('cancelada')">Cancelar contrato</button>
                }
                @case ('suspensa') {
                  <button type="button" class="md-btn primario pequeno" (click)="store.mudarSituacao(e.id, 'ativa', 'reativada')">Reativar</button>
                  <button type="button" class="md-btn pequeno" (click)="pedirMotivo('cancelada')">Cancelar contrato</button>
                }
                @case ('cancelada') {
                  <button type="button" class="md-btn pequeno" (click)="store.mudarSituacao(e.id, 'ativa', 'contrato retomado')">Retomar contrato</button>
                }
              }
            </div>
            } @else {
              <p class="ad-vazio">Mudanças de contrato e limite ficam com o Dono da plataforma.</p>
            }

            @if (acaoPendente(); as acao) {
              <div class="ad-linha-acao">
                <label class="ad-campo">
                  <span>Motivo para {{ acao === 'suspensa' ? 'suspender' : 'cancelar' }}</span>
                  <input [value]="motivo()" placeholder="Ex.: falta de pagamento" (input)="motivo.set(texto($event))" />
                </label>
                <button type="button" class="md-btn pequeno" [disabled]="!motivo().trim()" (click)="confirmar(e, acao)">Confirmar</button>
                <button type="button" class="md-btn pequeno" (click)="acaoPendente.set(null)">Voltar</button>
              </div>
            }
          </section>

          <section class="ad-cartao">
            <h2>
              Plano
              <span class="md-espaco"></span>
              <a class="md-btn pequeno" routerLink="/admin/planos">Ver os planos</a>
            </h2>
            <dl class="ad-dados">
              <dt>Plano</dt><dd><span class="ad-plano-chip" [attr.data-plano]="planoDe(e).id">{{ planoDe(e).nome }}</span></dd>
              <dt>Valor</dt>
              <dd>
                {{ reais(e.valorMensal) }}/mês
                @if (e.valorMensal !== planoDe(e).precoSugerido) {
                  <span class="md-suave">· sugerido {{ reais(planoDe(e).precoSugerido) }}</span>
                }
              </dd>
              <dt>Suporte</dt><dd>{{ planoDe(e).suporte }}</dd>
              @if ((e.recursosExtras ?? []).length) {
                <dt>Avulsos</dt><dd>{{ nomesExtras(e) }}</dd>
              }
            </dl>

            @if (store.souDono()) {
              <div class="ad-linha-acao">
                <label class="ad-campo">
                  <span>Trocar para</span>
                  <select (change)="escolherPlano(e, $event)">
                    @for (p of planos; track p.id) {
                      <option [value]="p.id" [selected]="p.id === (novoPlano() ?? planoDe(e).id)">{{ p.nome }} · {{ p.limites.acessos }} acessos · {{ reais(p.precoSugerido) }}</option>
                    }
                  </select>
                </label>
                <label class="ad-campo">
                  <span>Valor mensal (R$)</span>
                  <input type="number" min="0" step="0.01" [value]="novoValor() ?? e.valorMensal" (input)="novoValor.set(valor($event))" />
                </label>
                <button type="button" class="md-btn primario pequeno" [disabled]="!mudouPlano(e)" (click)="trocarPlano(e)">
                  {{ (novoPlano() ?? planoDe(e).id) === planoDe(e).id ? 'Salvar valor' : 'Trocar plano' }}
                </button>
              </div>
              @if (descendo(e)) {
                <p class="ad-vazio">
                  O {{ planoAlvo(e).nome }} tem menos recursos. O que a empresa já criou continua guardado; os recursos a mais ficam com cadeado.
                </p>
              }

              <h2 style="margin-top: 6px">Avulsos <span class="md-suave">· recursos fora do plano</span></h2>
              @if (foraDoPlano(e).length === 0) {
                <p class="ad-vazio">O {{ planoDe(e).nome }} já inclui todos os recursos.</p>
              } @else {
                <div class="ad-avulsos">
                  @for (r of foraDoPlano(e); track r) {
                    <label class="ad-opcao-linha">
                      <input type="checkbox" [checked]="(e.recursosExtras ?? []).includes(r)" (change)="store.alternarRecursoExtra(e.id, r)" />
                      {{ rotuloRecurso[r] }}
                      @if (!prontos.includes(r)) {
                        <span class="md-suave">· em breve</span>
                      }
                    </label>
                  }
                </div>
              }
            }
          </section>

          <section class="ad-cartao">
            <h2>Acesso do gestor</h2>
            @if (e.conviteAceito) {
              <p class="ad-vazio">{{ e.responsavel.nome }} já entrou no MoonDesk.</p>
            } @else {
              <p class="ad-vazio">
                Convite enviado para {{ e.responsavel.email }}{{ e.conviteEnviadoEm ? ' em ' + dataHora(e.conviteEnviadoEm) : '' }}, ainda não aceito.
              </p>
              <div class="ad-acoes">
                <button type="button" class="md-btn pequeno" (click)="store.reenviarConvite(e.id)">Reenviar convite</button>
              </div>
            }

            <h2 style="margin-top: 6px">Suporte</h2>
            <p class="ad-vazio">
              Entrar no painel da empresa só com autorização do gestor, por tempo limitado e registrado aqui.
            </p>
            <div class="ad-acoes">
              <button type="button" class="md-btn pequeno" disabled title="Em breve">Entrar como suporte</button>
            </div>
          </section>

          <section class="ad-cartao">
            <h2>Observações internas <span class="md-suave">· só a equipe MoonDesk vê</span></h2>
            <label class="ad-campo">
              <span class="sr-only">Observações</span>
              <textarea rows="4" [value]="e.observacoes" (input)="obs.set(texto($event))"></textarea>
            </label>
            <div class="ad-acoes">
              <button type="button" class="md-btn pequeno" [disabled]="obs() === null || obs() === e.observacoes" (click)="salvarObs(e)">Salvar</button>
            </div>
          </section>

        </div>
        }

        @case ('atendentes') {
          <md-admin-empresa-equipe [empresa]="e" />
        }
        @case ('frases') {
          <md-admin-empresa-frases [empresa]="e" />
        }
        @case ('financeiro') {
          <md-admin-empresa-financeiro [empresa]="e" />
        }
        @case ('relatorio') {
          <md-admin-empresa-relatorio [empresa]="e" />
        }

        @case ('historico') {
        <div class="ad-grade">
          <section class="ad-cartao">
            <h2>Histórico</h2>
            @if (historico().length === 0) {
              <p class="ad-vazio">Nenhuma ação registrada.</p>
            } @else {
              <ul class="ad-lista">
                @for (r of historico(); track r.id) {
                  <li>
                    <span class="ad-registro-quando">{{ dataHora(r.em) }}</span>
                    <span>{{ r.acao }} <span class="md-suave">· {{ r.por }}</span></span>
                  </li>
                }
              </ul>
            }
          </section>
        </div>
        }
        }
      } @else {
        <header class="ad-topo">
          <a class="ad-voltar" routerLink="/admin/empresas">← Empresas</a>
          <h1>Empresa não encontrada</h1>
        </header>
      }
    </main>
  `,
})
export class EmpresaDetalheComponent {
  readonly store = inject(AdminStore);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly empresa = computed(() => this.store.porId(this.id));
  readonly historico = computed(() => this.store.registro().filter((r) => r.empresaId === this.id));
  readonly rotulo = ROTULO_SITUACAO;

  readonly aba = signal<Aba>('resumo');
  readonly abas = computed(() => {
    const e = this.empresa();
    return [
      { id: 'resumo' as Aba, rotulo: 'Resumo', qtd: null },
      { id: 'dados' as Aba, rotulo: 'Dados', qtd: null },
      { id: 'atendentes' as Aba, rotulo: 'Atendentes', qtd: e ? `${e.atendentesAtivos}/${e.limiteAtendentes}` : null },
      { id: 'frases' as Aba, rotulo: 'Frases', qtd: e ? String(e.frases.length) : null },
      ...(this.store.souDono() ? [{ id: 'financeiro' as Aba, rotulo: 'Financeiro', qtd: e ? this.atrasadas(e) : null }] : []),
      { id: 'relatorio' as Aba, rotulo: 'Relatório', qtd: null },
      { id: 'historico' as Aba, rotulo: 'Histórico', qtd: null },
    ];
  });

  readonly limite = signal(0);
  readonly planos = LISTA_PLANOS;
  readonly rotuloRecurso = ROTULO_RECURSO;
  readonly prontos = RECURSOS_PRONTOS;
  readonly reais = reais;
  readonly novoPlano = signal<PlanoId | null>(null);
  readonly novoValor = signal<number | null>(null);
  readonly obs = signal<string | null>(null);
  readonly acaoPendente = signal<Extract<Situacao, 'suspensa' | 'cancelada'> | null>(null);
  readonly motivo = signal('');
  readonly editando = signal<Edicao | null>(null);

  readonly podeSalvar = computed(() => {
    const ed = this.editando();
    return !!ed && !!ed.nomeFantasia.trim() && !!ed.respNome.trim() && emailValido(ed.respEmail);
  });

  /** Mostra "1 atrasada" na aba Financeiro quando houver atraso. */
  private atrasadas(e: Empresa): string | null {
    const n = e.faturas.filter((f) => situacaoFatura(f) === 'atrasada').length;
    return n ? `${n} atrasada${n > 1 ? 's' : ''}` : null;
  }

  segmento(e: Empresa): string {
    return SEGMENTOS[e.segmento].rotulo;
  }

  cnpj(e: Empresa): string {
    return e.pais === 'Brasil' ? formatarCnpj(e.cnpj) : e.cnpj;
  }

  uso(e: Empresa): number {
    return Math.min(100, Math.round((e.atendentesAtivos / Math.max(e.limiteAtendentes, 1)) * 100));
  }

  restante(iso: string): string {
    const d = diasAte(iso);
    if (d < 0) return 'acabou';
    if (d === 0) return 'acaba hoje';
    if (d === 1) return 'acaba amanhã';
    return `acaba em ${d} dias`;
  }

  data(iso: string): string {
    return dataBr(iso);
  }

  dataHora(iso: string): string {
    return dataHoraBr(iso);
  }

  emailOk(v: string): boolean {
    return emailValido(v);
  }

  texto(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }

  numero(ev: Event): number {
    const n = Number((ev.target as HTMLInputElement).value);
    return Number.isFinite(n) ? Math.round(n) : 0;
  }

  planoDe(e: Empresa): Plano {
    return PLANOS[e.plano ?? 'crescente'];
  }

  planoAlvo(e: Empresa): Plano {
    return PLANOS[this.novoPlano() ?? this.planoDe(e).id];
  }

  extras(e: Empresa): number {
    return Math.max(0, e.limiteAtendentes - this.planoDe(e).limites.acessos);
  }

  nomesExtras(e: Empresa): string {
    return (e.recursosExtras ?? []).map((r) => ROTULO_RECURSO[r]).join(', ');
  }

  /** Recursos que o plano atual não tem (podem ser liberados avulsos). */
  foraDoPlano(e: Empresa): Recurso[] {
    const doPlano = this.planoDe(e).recursos;
    return (Object.keys(ROTULO_RECURSO) as Recurso[]).filter((r) => !doPlano.includes(r));
  }

  descendo(e: Empresa): boolean {
    return this.planoAlvo(e).ordem < this.planoDe(e).ordem;
  }

  mudouPlano(e: Empresa): boolean {
    const plano = this.novoPlano() ?? this.planoDe(e).id;
    const valor = this.novoValor() ?? e.valorMensal;
    return valor >= 0 && (plano !== this.planoDe(e).id || valor !== e.valorMensal);
  }

  /** Ao escolher outro plano, o valor vem o sugerido do plano (pode ser ajustado). */
  escolherPlano(e: Empresa, ev: Event): void {
    const id = (ev.target as HTMLSelectElement).value as PlanoId;
    this.novoPlano.set(id);
    this.novoValor.set(id === this.planoDe(e).id ? e.valorMensal : PLANOS[id].precoSugerido);
  }

  valor(ev: Event): number {
    const n = Number((ev.target as HTMLInputElement).value);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }

  trocarPlano(e: Empresa): void {
    const ok = this.store.trocarPlano(e.id, this.novoPlano() ?? this.planoDe(e).id, this.novoValor() ?? e.valorMensal);
    if (ok) {
      this.novoPlano.set(null);
      this.novoValor.set(null);
    }
  }

  salvarLimite(e: Empresa): void {
    this.store.mudarLimite(e.id, this.limite());
  }

  pedirMotivo(acao: 'suspensa' | 'cancelada'): void {
    this.motivo.set('');
    this.acaoPendente.set(acao);
  }

  confirmar(e: Empresa, acao: 'suspensa' | 'cancelada'): void {
    this.store.mudarSituacao(e.id, acao, this.motivo());
    this.acaoPendente.set(null);
  }

  salvarObs(e: Empresa): void {
    const v = this.obs();
    if (v === null) return;
    this.store.salvarDados(e.id, { observacoes: v });
    this.obs.set(null);
  }

  comecarEdicao(e: Empresa): void {
    this.editando.set({
      nomeFantasia: e.nomeFantasia,
      razaoSocial: e.razaoSocial,
      cidade: e.cidade,
      estado: e.estado,
      endereco: e.endereco,
      telefone: e.telefone,
      emailContato: e.emailContato,
      respNome: e.responsavel.nome,
      respEmail: e.responsavel.email,
      respTelefone: e.responsavel.telefone,
    });
  }

  editar(c: keyof Edicao, ev: Event): void {
    const v = this.texto(ev);
    this.editando.update((ed) => (ed ? { ...ed, [c]: v } : ed));
  }

  salvarEdicao(e: Empresa): void {
    const ed = this.editando();
    if (!ed || !this.podeSalvar()) return;
    const { respNome, respEmail, respTelefone, ...resto } = ed;
    this.store.salvarDados(e.id, {
      ...resto,
      nomeFantasia: resto.nomeFantasia.trim(),
      responsavel: { nome: respNome.trim(), email: respEmail.trim().toLowerCase(), telefone: respTelefone },
    });
    this.editando.set(null);
  }
}
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/plataforma/empresas/empresa-detalhe.component.ts'
mkdir -p "$BACKUP/apps/painel/src/app/empresa/gestao/configuracoes" "apps/painel/src/app/empresa/gestao/configuracoes"; cp 'apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.html' "$BACKUP/apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.html" 2>/dev/null || true
cat > 'apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.html' <<'__MOONDESK_FIM__'
<main class="md-main">
  <header class="md-topo">
    <h1 class="md-titulo">Configurações <span>· {{ config.empresa() }}</span></h1>
  </header>

  <nav class="md-abas-pagina" role="tablist" aria-label="Seções das configurações">
    @for (a of abas(); track a.id) {
      <button
        type="button"
        role="tab"
        class="md-aba"
        [class.ativa]="aba() === a.id"
        [attr.aria-selected]="aba() === a.id"
        (click)="aba.set(a.id); novoNome.set('')"
      >
        {{ a.rotulo }}
      </button>
    }
  </nav>

  <div class="md-config-conteudo">
    @switch (aba()) {
      @case ('atalhos') {
        <div class="md-config-grade">
          <section class="md-col md-cartao">
            <div class="md-cartao-topo">
              <div>
                <h2 class="md-subtitulo">Atalhos</h2>
                <p class="md-suave">Digite / no chat para usar. As variáveis entre chaves são trocadas sozinhas.</p>
                @if (config.limite('atalhosEmpresa') !== null) {
                  <p class="md-dica">
                    Atalhos da empresa: {{ config.uso().atalhosEmpresa }} de {{ config.limite('atalhosEmpresa') }} no {{ config.plano().nome }}. Os "Só eu" não contam.
                  </p>
                }
              </div>
              <button type="button" class="md-btn primario" (click)="novoAtalho()">Novo atalho</button>
            </div>
            <ul class="md-linhas">
              @for (a of config.atalhosVisiveis(); track a.id) {
                <li class="md-linha" [class.selecionada]="atalho()?.id === a.id">
                  <button type="button" class="md-linha-principal" (click)="editarAtalho(a)">
                    <span class="md-cmd">/{{ a.comando }}</span>
                    <span>{{ a.descricao || a.conteudo }}</span>
                    <span class="md-suave">{{ escopoTexto(a) }}</span>
                  </button>
                  <button type="button" class="md-icone-btn" (click)="removerAtalho(a)" [attr.aria-label]="'Remover /' + a.comando">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                    </svg>
                  </button>
                </li>
              }
            </ul>
          </section>

          @if (atalho(); as a) {
            <section class="md-col md-cartao" aria-label="Editar atalho">
              <h2 class="md-subtitulo">{{ a.comando ? '/' + a.comando : 'Novo atalho' }}</h2>

              <label class="md-campo">
                Comando
                <span class="md-prefixo">
                  <span>/</span>
                  <input [value]="a.comando" (input)="campoAtalho('comando', $event)" placeholder="bomdia" maxlength="32" />
                </span>
              </label>
              <label class="md-campo">
                Descrição (aparece na lista ao digitar /)
                <input [value]="a.descricao" (input)="campoAtalho('descricao', $event)" placeholder="Saudação com o nome do cliente" />
              </label>
              <label class="md-campo">
                Texto
                <textarea #conteudoAtalho rows="5" [value]="a.conteudo" (input)="campoAtalho('conteudo', $event)"></textarea>
              </label>
              <div class="md-chips">
                @for (v of variaveis; track v.nome) {
                  <button type="button" class="md-chip acao" (click)="inserirVariavel(v.nome)">{{ v.rotulo }}</button>
                }
              </div>

              <div class="md-linha-campos">
                <label class="md-campo">
                  Quem pode usar
                  <select (change)="escopoAtalho($event)">
                    <option value="empresa" [selected]="a.escopo === 'empresa'">Toda a empresa</option>
                    <option value="setor" [selected]="a.escopo === 'setor'">Um setor</option>
                    <option value="pessoal" [selected]="a.escopo === 'pessoal'">Só eu</option>
                  </select>
                </label>
                @if (a.escopo === 'setor') {
                  <label class="md-campo">
                    Setor
                    <select (change)="setorAtalho($event)">
                      @for (s of config.setores(); track s.id) {
                        <option [value]="s.nome" [selected]="s.nome === a.setor">{{ s.nome }}</option>
                      }
                    </select>
                  </label>
                }
              </div>

              @if (previa()) {
                <div class="md-campo">
                  Prévia
                  <div class="md-msg minha md-previa">{{ previa() }}</div>
                </div>
              }

              @if (erroAtalho()) {
                <p class="md-erro-caixa" role="alert">{{ erroAtalho() }}</p>
              }

              <div class="md-dialogo-rodape">
                <button type="button" class="md-btn" (click)="atalho.set(null)">Cancelar</button>
                <button type="button" class="md-btn primario" (click)="salvarAtalho()">Salvar atalho</button>
              </div>
            </section>
          }
        </div>
      }

      @case ('sla') {
        <section class="md-col md-cartao md-cartao-medio">
          <h2 class="md-subtitulo">Prazos de SLA por prioridade</h2>
          <p class="md-suave">
            O prazo conta só enquanto o atendente precisa responder. Em "aguardando retorno", ele pausa.
          </p>
          <div class="md-tabela-rolagem">
            <table class="md-tabela">
              <thead>
                <tr>
                  <th>Prioridade</th>
                  <th>Primeira resposta (min)</th>
                  <th>Resolução (horas)</th>
                </tr>
              </thead>
              <tbody>
                @for (p of config.politicas(); track p.prioridade) {
                  <tr>
                    <td>
                      <span class="md-prioridade-rotulo">
                        <span class="md-prioridade" [attr.data-prioridade]="p.prioridade"></span>
                        {{ rotuloPrioridade[p.prioridade] }}
                      </span>
                    </td>
                    <td>
                      <input
                        class="md-numero"
                        type="number"
                        min="1"
                        [value]="p.primeiraRespostaMin"
                        (change)="mudarSla(p.prioridade, 'primeiraRespostaMin', $event)"
                        [attr.aria-label]="'Primeira resposta, prioridade ' + rotuloPrioridade[p.prioridade]"
                      />
                    </td>
                    <td>
                      <input
                        class="md-numero"
                        type="number"
                        min="0.5"
                        step="0.5"
                        [value]="horas(p.resolucaoMin)"
                        (change)="mudarSla(p.prioridade, 'resolucaoMin', $event)"
                        [attr.aria-label]="'Resolução, prioridade ' + rotuloPrioridade[p.prioridade]"
                      />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <label class="md-check">
            <input type="checkbox" [checked]="config.usaHorarioComercial()" (change)="config.usaHorarioComercial.set(marcado($event))" />
            Contar o SLA só dentro do horário comercial
          </label>
        </section>
      }

      @case ('setores') {
        <section class="md-col md-cartao md-cartao-medio">
          <h2 class="md-subtitulo">Setores</h2>
          <p class="md-suave">Cada atendente vê os chamados dos setores dele. Renomeie clicando no nome.</p>
          <ul class="md-linhas">
            @for (s of config.setores(); track s.id) {
              <li class="md-linha">
                <span class="md-chip-ponto" [attr.data-cor]="s.cor"></span>
                <label class="sr-only" [attr.for]="'setor-' + s.id">Nome do setor</label>
                <input
                  class="md-inline"
                  [id]="'setor-' + s.id"
                  [value]="s.nome"
                  (change)="config.renomearSetor(s.id, valor($event))"
                />
                <span class="md-suave">{{ atendentesDoSetor(s.nome) }} atendente(s)</span>
                <button
                  type="button"
                  class="md-icone-btn"
                  (click)="config.removerSetor(s.id)"
                  [disabled]="config.setores().length <= 1"
                  [attr.aria-label]="'Remover setor ' + s.nome"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                  </svg>
                </button>
              </li>
            }
          </ul>
          <div class="md-adicionar">
            <label class="sr-only" for="novo-setor">Nome do novo setor</label>
            <input id="novo-setor" placeholder="Novo setor, ex.: Financeiro" [value]="novoNome()" (input)="novoNome.set(valor($event))" (keydown.enter)="adicionarSetor()" />
            <label class="sr-only" for="cor-setor">Cor</label>
            <select id="cor-setor" (change)="novaCor.set($any(valor($event)))">
              @for (c of cores; track c.valor) {
                <option [value]="c.valor" [selected]="c.valor === novaCor()">{{ c.rotulo }}</option>
              }
            </select>
            <button type="button" class="md-btn primario" (click)="adicionarSetor()" [disabled]="!novoNome().trim()">Adicionar</button>
          </div>
          @if (config.limite('setores') !== null) {
            <p class="md-dica">Setores: {{ config.uso().setores }} de {{ config.limite('setores') }} no {{ config.plano().nome }}.</p>
          }
        </section>
      }

      @case ('etiquetas') {
        <section class="md-col md-cartao md-cartao-medio">
          <h2 class="md-subtitulo">Etiquetas</h2>
          <p class="md-suave">
            Use para marcar chamados e contatos: VIP, atacado, troca... Com <b>SLA especial</b>, todo contato com a etiqueta
            herda o prazo (ex.: "Cliente exigente" resolve em 30 min). O SLA do próprio contato vale mais.
          </p>
          <ul class="md-linhas">
            @for (e of config.etiquetas(); track e.id) {
              <li class="md-linha">
                <span class="md-chip"><span class="md-chip-ponto" [attr.data-cor]="e.cor"></span>{{ e.nome }}</span>
                <span class="md-espaco"></span>
                <label style="display: flex; align-items: center; gap: 6px; font-size: 13px">
                  <input type="checkbox" [checked]="!!e.sla && config.tem('slaEtiqueta')" [disabled]="!config.tem('slaEtiqueta')" (change)="alternarSlaEtiqueta(e.id, $event)" />
                  SLA especial
                  @if (!config.tem('slaEtiqueta')) {
                    <md-cadeado recurso="slaEtiqueta" [curto]="true" />
                  }
                </label>
                @if (config.tem('slaEtiqueta') && e.sla; as s) {
                  <label style="display: flex; align-items: center; gap: 6px; font-size: 13px">
                    resolver em
                    <input type="number" min="1" style="width: 72px" [value]="s.resolucaoMin" [attr.aria-label]="'Minutos para resolver, etiqueta ' + e.nome" (change)="mudarSlaEtiqueta(e.id, 'resolucaoMin', $event)" />
                    min
                  </label>
                  <label style="display: flex; align-items: center; gap: 6px; font-size: 13px">
                    1ª resposta
                    <input type="number" min="1" style="width: 64px" [value]="s.primeiraRespostaMin" [attr.aria-label]="'Minutos para a primeira resposta, etiqueta ' + e.nome" (change)="mudarSlaEtiqueta(e.id, 'primeiraRespostaMin', $event)" />
                    min
                  </label>
                }
                <button type="button" class="md-icone-btn" (click)="config.removerEtiqueta(e.id)" [attr.aria-label]="'Remover etiqueta ' + e.nome">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                  </svg>
                </button>
              </li>
            }
          </ul>
          <div class="md-adicionar">
            <label class="sr-only" for="nova-etiqueta">Nome da nova etiqueta</label>
            <input id="nova-etiqueta" placeholder="Nova etiqueta" [value]="novoNome()" (input)="novoNome.set(valor($event))" (keydown.enter)="adicionarEtiqueta()" />
            <label class="sr-only" for="cor-etiqueta">Cor</label>
            <select id="cor-etiqueta" (change)="novaCor.set($any(valor($event)))">
              @for (c of cores; track c.valor) {
                <option [value]="c.valor" [selected]="c.valor === novaCor()">{{ c.rotulo }}</option>
              }
            </select>
            <button type="button" class="md-btn primario" (click)="adicionarEtiqueta()" [disabled]="!novoNome().trim()">Adicionar</button>
          </div>
          @if (config.limite('etiquetas') !== null) {
            <p class="md-dica">Etiquetas: {{ config.uso().etiquetas }} de {{ config.limite('etiquetas') }} no {{ config.plano().nome }}.</p>
          }
        </section>
      }

      @case ('motivos') {
        <section class="md-col md-cartao md-cartao-medio">
          <h2 class="md-subtitulo">Motivos de fechamento</h2>
          <p class="md-suave">O atendente escolhe um destes ao resolver o chamado. Eles aparecem nos gráficos do supervisor.</p>
          <ul class="md-linhas">
            @for (m of config.motivosFechamento(); track m) {
              <li class="md-linha">
                <span>{{ m }}</span>
                <span class="md-espaco"></span>
                <span class="md-suave">{{ usosDoMotivo(m) }} chamado(s)</span>
                <button
                  type="button"
                  class="md-icone-btn"
                  (click)="config.removerMotivo(m)"
                  [disabled]="config.motivosFechamento().length <= 1"
                  [attr.aria-label]="'Remover motivo ' + m"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                  </svg>
                </button>
              </li>
            }
          </ul>
          <div class="md-adicionar">
            <label class="sr-only" for="novo-motivo">Novo motivo</label>
            <input id="novo-motivo" placeholder="Novo motivo, ex.: Orçamento enviado" [value]="novoNome()" (input)="novoNome.set(valor($event))" (keydown.enter)="adicionarMotivo()" />
            <button type="button" class="md-btn primario" (click)="adicionarMotivo()" [disabled]="!novoNome().trim()">Adicionar</button>
          </div>
        </section>
      }

      @case ('horario') {
        <div class="md-config-grade">
        <section class="md-col md-cartao">
          <h2 class="md-subtitulo">Horário de atendimento</h2>
          <p class="md-suave">Fora desse horário o SLA não conta, e o cliente recebe a mensagem de fora do expediente.</p>
          <ul class="md-linhas">
            @for (h of config.horarios(); track h.dia) {
              <li class="md-linha md-horario">
                <label class="md-check">
                  <input type="checkbox" [checked]="h.aberto" (change)="config.definirHorario(h.dia, { aberto: marcado($event) })" />
                  {{ h.nome }}
                </label>
                @if (h.aberto) {
                  <span class="md-horas">
                    <input type="time" [value]="h.inicio" (change)="mudarHorario(h.dia, 'inicio', $event)" [attr.aria-label]="'Abre ' + h.nome" />
                    <span class="md-suave">às</span>
                    <input type="time" [value]="h.fim" (change)="mudarHorario(h.dia, 'fim', $event)" [attr.aria-label]="'Fecha ' + h.nome" />
                  </span>
                } @else {
                  <span class="md-suave">Fechado</span>
                }
              </li>
            }
          </ul>
        </section>

        <section class="md-col md-cartao">
          <h2 class="md-subtitulo">Mensagem fora do horário</h2>
          <p class="md-suave">
            Agora:
            @if (abertoAgora()) {
              <strong class="md-texto-ok">aberto</strong>
            } @else {
              <strong class="md-texto-fora">fechado</strong> · abre {{ proximaAbertura() }}
            }
          </p>

          <div class="md-preferencia">
            <span>
              <strong>Responder automaticamente</strong>
              <span class="md-opcao-sub">Quem chamar fora do horário recebe esta mensagem na hora</span>
            </span>
            <button
              type="button"
              class="md-interruptor"
              role="switch"
              [attr.aria-checked]="config.foraHorarioAtivo()"
              aria-label="Responder automaticamente fora do horário"
              (click)="config.foraHorarioAtivo.set(!config.foraHorarioAtivo())"
            >
              <span></span>
            </button>
          </div>

          @if (config.foraHorarioAtivo()) {
            <label class="md-campo">
              Mensagem
              <textarea #mensagemFora rows="5" [value]="config.mensagemForaHorario()" (input)="config.mensagemForaHorario.set(valor($event))"></textarea>
            </label>
            <div class="md-chips">
              @for (v of variaveisFora; track v.nome) {
                <button type="button" class="md-chip acao" (click)="inserirVariavelFora(v.nome)">{{ v.rotulo }}</button>
              }
            </div>
            <div class="md-campo">
              Prévia
              <div class="md-msg minha md-previa">{{ previaForaHorario() }}</div>
            </div>
          }

          <div class="md-dialogo-rodape">
            <button type="button" class="md-btn" (click)="simularCliente()">Simular cliente chegando agora</button>
          </div>
          <p class="md-dica">
            Para testar a mensagem: desmarque o dia de hoje (ou ajuste o horário) e clique em "Simular cliente chegando agora".
          </p>
        </section>
        </div>

      }

      @case ('equipe') {
        <section class="md-col md-cartao">
          <div class="md-cartao-topo">
            <div>
              <h2 class="md-subtitulo">Equipe</h2>
              <p class="md-suave">
                Convide atendentes por e-mail. No primeiro acesso, cada um cria a própria senha.
                <b>{{ config.acessosEmUso() }} de {{ config.contrato().limite }} acessos em uso.</b>
              </p>
            </div>
            <button
              type="button"
              class="md-btn primario"
              [disabled]="config.limiteAtingido()"
              [title]="config.limiteAtingido() ? 'Limite do contrato atingido' : ''"
              (click)="abrirConvite()"
            >
              Convidar atendente
            </button>
          </div>

          @if (convite(); as c) {
            <div class="md-convite">
              <div class="md-linha-campos">
                <label class="md-campo">
                  Nome
                  <input [value]="c.nome" (input)="campoConvite('nome', $event)" />
                </label>
                <label class="md-campo">
                  E-mail
                  <input type="email" [value]="c.email" (input)="campoConvite('email', $event)" />
                </label>
                <label class="md-campo">
                  Papel
                  <select (change)="campoConvite('papel', $event)">
                    @for (p of papeis(); track p.valor) {
                      <option [value]="p.valor" [selected]="p.valor === c.papel">{{ p.rotulo }}</option>
                    }
                  </select>
                </label>
              </div>
              <div class="md-campo">
                Setores
                <span class="md-chips">
                  @for (s of config.setores(); track s.id) {
                    <button
                      type="button"
                      class="md-chip alternavel"
                      [class.ligado]="c.setores.includes(s.nome)"
                      [attr.aria-pressed]="c.setores.includes(s.nome)"
                      (click)="alternarSetorConvite(s.nome)"
                    >
                      <span class="md-chip-ponto" [attr.data-cor]="s.cor"></span>{{ s.nome }}
                    </button>
                  }
                </span>
              </div>
              @if (erroConvite()) {
                <p class="md-erro-caixa" role="alert">{{ erroConvite() }}</p>
              }
              <div class="md-dialogo-rodape">
                <button type="button" class="md-btn" (click)="convite.set(null)">Cancelar</button>
                <button type="button" class="md-btn primario" (click)="enviarConvite()">Enviar convite</button>
              </div>
            </div>
          }

          <div class="md-tabela-rolagem">
            <table class="md-tabela">
              <thead>
                <tr>
                  <th>Atendente</th>
                  <th>Papel</th>
                  <th>Setores</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                @for (a of config.equipe(); track a.id) {
                  <tr [class.inativa]="!a.ativo">
                    <td>
                      <div class="md-pessoa">
                        <span class="md-status" [class.on]="a.online && a.ativo"></span>
                        <span>
                          <strong>{{ a.nome }}{{ souEu(a) ? ' (você)' : '' }}</strong>
                          <span class="md-suave md-bloco">{{ a.email }}</span>
                        </span>
                      </div>
                    </td>
                    <td>
                      @if (podeMudarPapel(a)) {
                        <select (change)="mudarPapel(a, $event)" [attr.aria-label]="'Papel de ' + a.nome">
                          @for (p of papeis(); track p.valor) {
                            <option [value]="p.valor" [selected]="p.valor === a.papel">{{ p.rotulo }}</option>
                          }
                        </select>
                      } @else {
                        <span>{{ rotuloPapel[a.papel] }}</span>
                      }
                    </td>
                    <td>
                      <span class="md-chips">
                        @for (s of config.setores(); track s.id) {
                          <button
                            type="button"
                            class="md-chip alternavel"
                            [class.ligado]="a.setores.includes(s.nome)"
                            [attr.aria-pressed]="a.setores.includes(s.nome)"
                            [disabled]="!podeEditar(a)"
                            (click)="alternarSetorAtendente(a, s.nome)"
                          >
                            {{ s.nome }}
                          </button>
                        }
                      </span>
                    </td>
                    <td>
                      @if (a.convitePendente) {
                        <span class="md-suave">Convite enviado</span>
                      } @else if (!podeEditar(a)) {
                        <span class="md-suave">{{ a.ativo ? 'Ativo' : 'Inativo' }}</span>
                      } @else {
                        <button type="button" class="md-btn pequeno" (click)="alternarAtivo(a)">
                          {{ a.ativo ? 'Desativar' : 'Reativar' }}
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    }
  </div>
</main>
__MOONDESK_FIM__
echo '  ok  apps/painel/src/app/empresa/gestao/configuracoes/configuracoes.component.html'
if [ -f .gitignore ] && ! grep -qxF ".backup*/" .gitignore; then echo ".backup*/" >> .gitignore; fi
echo "Pronto. Originais em $BACKUP"
