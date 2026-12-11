import { ChangeDetectionStrategy, Component, HostListener, computed, inject, output, signal } from '@angular/core';
import { ChamadosStore } from '../../compartilhado/chamados.store';
import { emailValido } from '../../compartilhado/validacao';

@Component({
  selector: 'md-novo-contato',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './novo-contato.component.html',
})
export class NovoContatoComponent {
  private readonly store = inject(ChamadosStore);
  readonly fechar = output<void>();

  readonly nome = signal('');
  readonly telefone = signal('');
  readonly email = signal('');
  readonly empresa = signal('');
  readonly iniciar = signal(true);
  readonly tentou = signal(false);

  /** Telefone no formato E.164. Aceita "11 98765-4321" ou "+55 11 98765-4321". */
  readonly telefoneE164 = computed(() => {
    let digitos = this.telefone().replace(/\D/g, '');
    if (digitos.length === 10 || digitos.length === 11) digitos = '55' + digitos;
    return digitos.length >= 12 && digitos.length <= 13 ? '+' + digitos : null;
  });

  readonly nomeValido = computed(() => this.nome().trim().length >= 2);
  readonly emailOk = computed(() => emailValido(this.email()));
  readonly valido = computed(() => this.nomeValido() && this.telefoneE164() !== null && this.emailOk());

  @HostListener('document:keydown.escape')
  aoEsc(): void {
    this.fechar.emit();
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  marcado(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }

  salvar(): void {
    this.tentou.set(true);
    const telefone = this.telefoneE164();
    if (!this.valido() || !telefone) return;

    const salvou = this.store.adicionarContato(
      {
        nome: this.nome().trim(),
        telefone,
        email: this.email().trim() || undefined,
        empresa: this.empresa().trim() || undefined,
      },
      this.iniciar(),
    );
    if (salvou) this.fechar.emit();
  }
}
