import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../compartilhado/auth.service';
import { ChamadosStore } from '../../../compartilhado/chamados.store';
import { ConfigStore, novoId } from '../../../compartilhado/config.store';
import { CadeadoComponent } from '../../../compartilhado/componentes/cadeado.component';
import { Atalho, Atendente, CORES, Cor, Papel, Prioridade, ROTULO_PAPEL, ROTULO_PRIORIDADE } from '../../../compartilhado/models';

type AbaConfig = 'atalhos' | 'sla' | 'setores' | 'etiquetas' | 'motivos' | 'horario' | 'equipe';

const ROTULO_COR: Record<Cor, string> = {
  gray: 'Cinza',
  red: 'Vermelho',
  orange: 'Laranja',
  yellow: 'Amarelo',
  green: 'Verde',
  teal: 'Turquesa',
  blue: 'Azul',
  purple: 'Roxo',
  magenta: 'Rosa',
};

@Component({
  selector: 'md-configuracoes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  imports: [CadeadoComponent],
  templateUrl: './configuracoes.component.html',
})
export class ConfiguracoesComponent {
  readonly config = inject(ConfigStore);
  private readonly store = inject(ChamadosStore);
  private readonly auth = inject(AuthService);

  @ViewChild('conteudoAtalho') conteudoAtalho?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('mensagemFora') mensagemFora?: ElementRef<HTMLTextAreaElement>;

  private readonly todasAbas: { id: AbaConfig; rotulo: string }[] = [
    { id: 'atalhos', rotulo: 'Atalhos' },
    { id: 'sla', rotulo: 'SLA' },
    { id: 'setores', rotulo: 'Setores' },
    { id: 'etiquetas', rotulo: 'Etiquetas' },
    { id: 'motivos', rotulo: 'Motivos' },
    { id: 'horario', rotulo: 'Horário' },
    { id: 'equipe', rotulo: 'Equipe' },
  ];
  /** O supervisor cuida só do operacional: atalhos, etiquetas, motivos e atendentes. */
  readonly abas = computed(() =>
    this.auth.pode().configCompleta
      ? this.todasAbas
      : this.todasAbas.filter((a) => ['atalhos', 'etiquetas', 'motivos', 'equipe'].includes(a.id)),
  );
  readonly aba = signal<AbaConfig>('atalhos');

  readonly cores = CORES.map((c) => ({ valor: c, rotulo: ROTULO_COR[c] }));
  /** Papéis que quem está logado pode dar: o gestor dá qualquer um, o supervisor só "Atendente". */
  readonly papeis = computed(() =>
    (this.auth.pode().equipeCompleta ? (['atendente', 'supervisor', 'admin'] as Papel[]) : (['atendente'] as Papel[]))
      // Sem o modo supervisor no plano, não existe o papel de supervisor
      .filter((valor) => valor !== 'supervisor' || this.config.tem('supervisor'))
      .map((valor) => ({ valor, rotulo: ROTULO_PAPEL[valor] })),
  );
  readonly rotuloPapel = ROTULO_PAPEL;
  readonly rotuloPrioridade = ROTULO_PRIORIDADE;
  readonly variaveis = ['saudacao', 'cliente_nome', 'atendente', 'empresa', 'protocolo', 'link_rastreio'].map((nome) => ({
    nome,
    rotulo: `{${nome}}`,
  }));

  // ------------------------------------------------------------ atalhos

  readonly atalho = signal<Atalho | null>(null);
  readonly erroAtalho = signal<string | null>(null);

  readonly previa = computed(() => {
    const a = this.atalho();
    const exemplo = this.store.selecionado() ?? this.store.chamados()[0];
    return a && exemplo ? this.store.renderizarAtalho(a, exemplo) : '';
  });

  novoAtalho(): void {
    this.erroAtalho.set(null);
    this.atalho.set({ id: novoId(), comando: '', descricao: '', conteudo: '', escopo: 'empresa' });
  }

  editarAtalho(a: Atalho): void {
    this.erroAtalho.set(null);
    this.atalho.set({ ...a });
  }

  campoAtalho(campo: 'comando' | 'descricao' | 'conteudo', e: Event): void {
    let valor = (e.target as HTMLInputElement).value;
    if (campo === 'comando') valor = valor.toLowerCase().replace(/^\//, '').replace(/[^a-z0-9_-]/g, '');
    this.atalho.update((a) => (a ? { ...a, [campo]: valor } : a));
  }

  escopoAtalho(e: Event): void {
    const escopo = (e.target as HTMLSelectElement).value as Atalho['escopo'];
    this.atalho.update((a) => (a ? { ...a, escopo, setor: escopo === 'setor' ? (a.setor ?? this.config.setores()[0]?.nome) : undefined } : a));
  }

  setorAtalho(e: Event): void {
    const setor = (e.target as HTMLSelectElement).value;
    this.atalho.update((a) => (a ? { ...a, setor } : a));
  }

  inserirVariavel(v: string): void {
    const campo = this.conteudoAtalho?.nativeElement;
    const a = this.atalho();
    if (!a) return;
    const trecho = `{${v}}`;
    const inicio = campo?.selectionStart ?? a.conteudo.length;
    const fim = campo?.selectionEnd ?? a.conteudo.length;
    this.atalho.set({ ...a, conteudo: a.conteudo.slice(0, inicio) + trecho + a.conteudo.slice(fim) });
    setTimeout(() => {
      campo?.focus();
      campo?.setSelectionRange(inicio + trecho.length, inicio + trecho.length);
    });
  }

  salvarAtalho(): void {
    const a = this.atalho();
    if (!a) return;
    if (!a.comando) return this.erroAtalho.set('Informe o comando, por exemplo: bomdia');
    if (!a.conteudo.trim()) return this.erroAtalho.set('Escreva o texto do atalho.');
    const repetido = this.config.atalhosVisiveis().some((x) => x.id !== a.id && x.comando === a.comando && x.escopo === a.escopo);
    if (repetido) return this.erroAtalho.set(`Já existe um atalho /${a.comando} nesse escopo.`);

    const erro = this.config.salvarAtalho({ ...a, descricao: a.descricao.trim(), conteudo: a.conteudo.trim() });
    if (erro) return this.erroAtalho.set(erro);
    this.atalho.set(null);
    this.store.avisar(`Atalho /${a.comando} salvo.`);
  }

  removerAtalho(a: Atalho): void {
    this.config.removerAtalho(a.id);
    if (this.atalho()?.id === a.id) this.atalho.set(null);
    this.store.avisar(`Atalho /${a.comando} removido.`);
  }

  escopoTexto(a: Atalho): string {
    return a.escopo === 'empresa' ? 'Toda a empresa' : a.escopo === 'setor' ? `Setor ${a.setor}` : 'Só meu';
  }

  // ---------------------------------------------------------------- SLA

  horas(min: number): number {
    return Math.round((min / 60) * 10) / 10;
  }

  mudarSla(p: Prioridade, campo: 'primeiraRespostaMin' | 'resolucaoMin', e: Event): void {
    const valor = Number((e.target as HTMLInputElement).value.replace(',', '.'));
    this.config.definirPolitica(p, campo, campo === 'resolucaoMin' ? valor * 60 : valor);
  }

  // ------------------------------------------------- setores e etiquetas

  readonly novoNome = signal('');
  readonly novaCor = signal<Cor>('blue');

  /** O papel aparece na lista de escolha? (o de supervisor some quando o plano não tem) */
  papelNaLista(papel: Papel): boolean {
    return this.papeis().some((p) => p.valor === papel);
  }

  adicionarSetor(): void {
    const erro = this.config.adicionarSetor(this.novoNome(), this.novaCor());
    if (erro) return this.store.avisar(erro);
    this.novoNome.set('');
  }

  adicionarMotivo(): void {
    this.config.adicionarMotivo(this.novoNome());
    this.novoNome.set('');
  }

  usosDoMotivo(motivo: string): number {
    return this.store.chamados().filter((c) => c.fechamento?.motivo === motivo).length;
  }

  alternarSlaEtiqueta(id: string, e: Event): void {
    const ligado = (e.target as HTMLInputElement).checked;
    this.config.definirSlaEtiqueta(id, ligado ? { primeiraRespostaMin: 5, resolucaoMin: 60 } : null);
  }

  mudarSlaEtiqueta(id: string, campo: 'primeiraRespostaMin' | 'resolucaoMin', e: Event): void {
    const atual = this.config.etiqueta(id)?.sla;
    if (!atual) return;
    const n = Math.max(1, Math.round(Number((e.target as HTMLInputElement).value) || 0));
    this.config.definirSlaEtiqueta(id, { ...atual, [campo]: n });
  }

  adicionarEtiqueta(): void {
    const erro = this.config.adicionarEtiqueta(this.novoNome(), this.novaCor());
    if (erro) return this.store.avisar(erro);
    this.novoNome.set('');
  }

  atendentesDoSetor(nome: string): number {
    return this.config.equipe().filter((a) => a.ativo && a.setores.includes(nome)).length;
  }

  // ------------------------------------------------------------ horário

  readonly variaveisFora = ['proxima_abertura', 'empresa'].map((nome) => ({ nome, rotulo: `{${nome}}` }));
  readonly abertoAgora = computed(() => this.config.estaAberto(new Date(this.store.agora())));
  readonly proximaAbertura = computed(() => this.config.textoProximaAbertura(new Date(this.store.agora())));
  readonly previaForaHorario = computed(() => {
    void this.config.horarios();
    return this.config.renderizarForaHorario(new Date(this.store.agora()));
  });

  inserirVariavelFora(v: string): void {
    const campo = this.mensagemFora?.nativeElement;
    const atual = this.config.mensagemForaHorario();
    const trecho = `{${v}}`;
    const inicio = campo?.selectionStart ?? atual.length;
    const fim = campo?.selectionEnd ?? atual.length;
    this.config.mensagemForaHorario.set(atual.slice(0, inicio) + trecho + atual.slice(fim));
    setTimeout(() => {
      campo?.focus();
      campo?.setSelectionRange(inicio + trecho.length, inicio + trecho.length);
    });
  }

  simularCliente(): void {
    this.store.simularCliente();
  }

  mudarHorario(dia: number, campo: 'inicio' | 'fim', e: Event): void {
    this.config.definirHorario(dia, { [campo]: (e.target as HTMLInputElement).value });
  }

  // -------------------------------------------------------------- equipe

  readonly convite = signal<{ nome: string; email: string; papel: Papel; setores: string[] } | null>(null);
  readonly erroConvite = signal<string | null>(null);

  abrirConvite(): void {
    this.erroConvite.set(null);
    this.convite.set({ nome: '', email: '', papel: 'atendente', setores: [] });
  }

  campoConvite(campo: 'nome' | 'email' | 'papel', e: Event): void {
    const valor = (e.target as HTMLInputElement).value;
    this.convite.update((c) => (c ? { ...c, [campo]: valor } : c));
  }

  alternarSetorConvite(setor: string): void {
    this.convite.update((c) =>
      c ? { ...c, setores: c.setores.includes(setor) ? c.setores.filter((s) => s !== setor) : [...c.setores, setor] } : c,
    );
  }

  enviarConvite(): void {
    const c = this.convite();
    if (!c) return;
    if (c.nome.trim().length < 2) return this.erroConvite.set('Informe o nome.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) return this.erroConvite.set('Informe um e-mail válido.');
    if (this.config.equipe().some((a) => a.email.toLowerCase() === c.email.trim().toLowerCase())) {
      return this.erroConvite.set('Esse e-mail já está na equipe.');
    }
    if (!c.setores.length) return this.erroConvite.set('Escolha pelo menos um setor.');

    if (c.papel === 'supervisor' && !this.config.tem('supervisor')) {
      return this.erroConvite.set(`O ${this.config.plano().nome} não tem o papel de supervisor.`);
    }
    if (!this.config.convidar(c.nome, c.email, c.papel, c.setores)) {
      return this.erroConvite.set(
        `O contrato permite ${this.config.contrato().limite} acessos e todos estão em uso. Desative alguém ou fale com a MoonDesk para aumentar.`,
      );
    }
    this.convite.set(null);
    this.store.avisar(`Convite enviado para ${c.email.trim()}. No primeiro acesso, a pessoa cria a própria senha.`);
  }

  mudarPapel(a: Atendente, e: Event): void {
    this.config.atualizarAtendente(a.id, { papel: (e.target as HTMLSelectElement).value as Papel });
  }

  alternarSetorAtendente(a: Atendente, setor: string): void {
    const setores = a.setores.includes(setor) ? a.setores.filter((s) => s !== setor) : [...a.setores, setor];
    this.config.atualizarAtendente(a.id, { setores });
  }

  alternarAtivo(a: Atendente): void {
    this.config.atualizarAtendente(a.id, { ativo: !a.ativo });
    this.store.avisar(a.ativo ? `${a.nome} foi desativado e não entra mais no painel.` : `${a.nome} foi reativado.`);
  }

  /** Supervisor mexe só em atendentes; gestor mexe em todos (menos em si mesmo). */
  podeEditar(a: Atendente): boolean {
    return !this.souEu(a) && (this.auth.pode().equipeCompleta || a.papel === 'atendente');
  }

  podeMudarPapel(a: Atendente): boolean {
    return !this.souEu(a) && this.auth.pode().equipeCompleta;
  }

  souEu(a: Atendente): boolean {
    return a.id === this.store.eu.id;
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  marcado(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }
}
