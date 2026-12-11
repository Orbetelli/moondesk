import { ChangeDetectionStrategy, Component, computed, inject, isDevMode, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../compartilhado/auth.service';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { ConfigStore } from '../../compartilhado/config.store';
import { Chamado, Contato, Etiqueta, SlaEspecial } from '../../compartilhado/models';
import { duracaoMin } from '../../compartilhado/sla';
import { emailValido } from '../../compartilhado/validacao';
import { NovoContatoComponent } from '../atendimento/novo-contato.component';
import { CadeadoComponent } from '../../compartilhado/componentes/cadeado.component';

const ROTULO_STATUS: Record<Chamado['status'], string> = {
  fila: 'Na fila',
  em_atendimento: 'Em atendimento',
  aguardando_cliente: 'Aguardando cliente',
  resolvido: 'Resolvido',
};

@Component({
  selector: 'md-contatos',
  standalone: true,
  imports: [NovoContatoComponent, CadeadoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'md-pagina' },
  templateUrl: './contatos.component.html',
})
export class ContatosComponent {
  readonly store = inject(ChamadosStore);
  readonly config = inject(ConfigStore);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  /** Só supervisor e gestor definem SLA especial; o atendente só vê. */
  readonly podeEditarSla = computed(() => this.auth.pode().configuracoes);
  readonly dev = isDevMode();

  readonly busca = signal('');
  readonly filtroEtiqueta = signal<string>('');
  readonly selecionadoId = signal<string | null>(null);
  readonly novoAberto = signal(false);

  /** Rascunho da edição do contato aberto. */
  readonly rascunho = signal<Contato | null>(null);

  readonly lista = computed(() => {
    const q = this.busca().trim().toLowerCase();
    const etq = this.filtroEtiqueta();
    const digitos = q.replace(/\D/g, '');
    return this.store
      .contatos()
      .filter((c) => !etq || (c.etiquetas ?? []).includes(etq))
      .filter(
        (c) =>
          !q ||
          c.nome.toLowerCase().includes(q) ||
          (c.empresa ?? '').toLowerCase().includes(q) ||
          (c.email ?? '').toLowerCase().includes(q) ||
          (digitos.length >= 3 && c.telefone.includes(digitos)),
      )
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  });

  /** SLA que o contato herdaria das etiquetas (sem o especial dele). */
  readonly slaHerdado = computed(() => {
    const r = this.rascunho();
    return r ? this.config.slaDoContato({ ...r, slaEspecial: null }) : null;
  });

  readonly historico = computed(() => {
    const id = this.selecionadoId();
    return id ? this.store.chamadosDoContato(id) : [];
  });

  abrir(c: Contato): void {
    this.selecionadoId.set(c.id);
    this.rascunho.set({ ...c, etiquetas: [...(c.etiquetas ?? [])] });
  }

  fecharDetalhe(): void {
    this.selecionadoId.set(null);
    this.rascunho.set(null);
  }

  editar(campo: 'nome' | 'email' | 'empresa' | 'observacoes', e: Event): void {
    const valor = (e.target as HTMLInputElement).value;
    this.rascunho.update((r) => (r ? { ...r, [campo]: valor } : r));
  }

  alternarEtiqueta(id: string): void {
    this.rascunho.update((r) => {
      if (!r) return r;
      const atuais = r.etiquetas ?? [];
      return { ...r, etiquetas: atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id] };
    });
  }

  alternarSla(e: Event): void {
    const ligado = (e.target as HTMLInputElement).checked;
    const padrao: SlaEspecial = { primeiraRespostaMin: 5, resolucaoMin: 60 };
    this.rascunho.update((r) => (r ? { ...r, slaEspecial: ligado ? (r.slaEspecial ?? padrao) : null } : r));
  }

  editarSla(campo: keyof SlaEspecial, e: Event): void {
    const n = Math.max(1, Math.round(Number((e.target as HTMLInputElement).value) || 0));
    this.rascunho.update((r) => (r?.slaEspecial ? { ...r, slaEspecial: { ...r.slaEspecial, [campo]: n } } : r));
  }

  duracao(min: number): string {
    return duracaoMin(min);
  }

  /** Só em desenvolvimento: finge que este cliente mandou mensagem no WhatsApp. */
  simular(c: Contato): void {
    const salvo = this.store.contatos().find((x) => x.id === c.id) ?? c;
    this.store.simularCliente(undefined, undefined, salvo);
    void this.router.navigateByUrl('/');
  }

  emailOk(email: string | undefined): boolean {
    return emailValido(email);
  }

  salvar(): void {
    const r = this.rascunho();
    if (!r || r.nome.trim().length < 2 || !emailValido(r.email)) return;
    this.store.atualizarContato({
      ...r,
      nome: r.nome.trim(),
      email: r.email?.trim() || undefined,
      empresa: r.empresa?.trim() || undefined,
      observacoes: r.observacoes?.trim() || undefined,
      slaEspecial: r.slaEspecial ?? null,
    });
  }

  conversar(c: Contato): void {
    const aberto = this.store.chamadosDoContato(c.id).find((x) => x.status !== 'resolvido');
    if (aberto) this.store.selecionar(aberto.id);
    else this.store.iniciarConversa(c.id);
    void this.router.navigateByUrl('/');
  }

  abrirChamado(ch: Chamado): void {
    this.store.selecionar(ch.id);
    void this.router.navigateByUrl('/');
  }

  etiquetasDe(c: Contato): Etiqueta[] {
    return (c.etiquetas ?? []).map((id) => this.config.etiqueta(id)).filter((e): e is Etiqueta => !!e);
  }

  ultimoChamado(c: Contato): string {
    const ch = this.store.chamadosDoContato(c.id)[0];
    return ch ? `#${ch.protocolo} · ${ROTULO_STATUS[ch.status]}` : 'Sem chamados';
  }

  status(ch: Chamado): string {
    return ROTULO_STATUS[ch.status];
  }

  data(d: Date): string {
    return d.toLocaleDateString('pt-BR');
  }

  telefone(t: string): string {
    const d = t.replace(/\D/g, '');
    if (d.length === 13) return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 9)}-${d.slice(9)}`;
    if (d.length === 12) return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 8)}-${d.slice(8)}`;
    return t;
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
