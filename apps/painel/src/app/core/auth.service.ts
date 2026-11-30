import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export interface Perfil {
  id: string;
  empresa_id: string;
  nome: string;
  email: string;
  papel: 'admin' | 'supervisor' | 'atendente';
  tema: 'escuro' | 'claro';
  som_notificacao: boolean;
  trocar_senha: boolean;
  plataforma: 'dono' | 'suporte' | null;
}

export class ErroApi extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const CHAVE_TOKEN = 'moondesk:token';

function lerToken(): string | null {
  try {
    return localStorage.getItem(CHAVE_TOKEN);
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  /** Token JWT da sessão (null = deslogado). */
  readonly sessao = signal<string | null>(lerToken());
  readonly perfil = signal<Perfil | null>(null);
  private readonly pronto: Promise<void> = this.iniciar();

  /** Espera a sessão salva ser conferida na API (usado pelos guards). */
  aguardar(): Promise<void> {
    return this.pronto;
  }

  async entrar(email: string, senha: string): Promise<string | null> {
    try {
      const r = await this.chamar<{ token: string; perfil: Perfil }>('POST', '/auth/entrar', { email, senha });
      this.salvarToken(r.token);
      this.perfil.set(r.perfil);
      return null;
    } catch (e) {
      return this.mensagem(e);
    }
  }

  async trocarSenha(novaSenha: string): Promise<string | null> {
    try {
      await this.chamar<void>('POST', '/auth/trocar-senha', { novaSenha });
      const p = this.perfil();
      if (p) this.perfil.set({ ...p, trocar_senha: false });
      return null;
    } catch (e) {
      return this.mensagem(e);
    }
  }

  async sair(): Promise<void> {
    this.salvarToken(null);
    this.perfil.set(null);
  }

  /** Chamada à API já com o token. Use em todos os serviços do painel. */
  async chamar<T>(metodo: 'GET' | 'POST' | 'PATCH' | 'DELETE', caminho: string, corpo?: unknown): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = this.sessao();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    let resposta: Response;
    try {
      resposta = await fetch(environment.apiUrl + caminho, {
        method: metodo,
        headers,
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
      });
    } catch {
      throw new ErroApi('Não foi possível falar com o servidor. A API está rodando?', 0);
    }

    if (resposta.status === 204) return undefined as T;
    const dados: unknown = await resposta.json().catch(() => null);

    if (!resposta.ok) {
      if (resposta.status === 401 && caminho !== '/auth/entrar') {
        this.salvarToken(null);
        this.perfil.set(null);
      }
      throw new ErroApi(this.extrairMensagem(dados), resposta.status);
    }
    return dados as T;
  }

  private async iniciar(): Promise<void> {
    if (!this.sessao()) return;
    try {
      this.perfil.set(await this.chamar<Perfil>('GET', '/auth/eu'));
    } catch {
      this.salvarToken(null);
    }
  }

  private salvarToken(token: string | null): void {
    this.sessao.set(token);
    try {
      if (token) localStorage.setItem(CHAVE_TOKEN, token);
      else localStorage.removeItem(CHAVE_TOKEN);
    } catch {
      /* navegador sem localStorage */
    }
  }

  private extrairMensagem(dados: unknown): string {
    const msg = (dados as { message?: unknown } | null)?.message;
    if (typeof msg === 'string') return msg;
    if (Array.isArray(msg) && typeof msg[0] === 'string') return msg[0];
    return 'Não foi possível concluir. Tente de novo.';
  }

  private mensagem(e: unknown): string {
    return e instanceof Error ? e.message : 'Não foi possível concluir. Tente de novo.';
  }
}