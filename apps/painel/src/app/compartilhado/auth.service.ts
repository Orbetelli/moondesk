import { Injectable, computed, isDevMode, signal } from '@angular/core';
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
  /** Papel na equipe MoonDesk (painel /admin). null = não é da plataforma. */
  plataforma: 'dono' | 'suporte' | null;
}

export type PapelEmpresa = Perfil['papel'];

/** O que cada papel pode fazer no painel da empresa. */
export interface Permissoes {
  /** Modo supervisor (todos os chamados, equipe e gráficos). */
  supervisor: boolean;
  /** Abre Configurações (o supervisor vê só a parte operacional). */
  configuracoes: boolean;
  /** SLA, setores, horário e mensagem fora do horário. */
  configCompleta: boolean;
  /** Convida supervisores e muda o papel das pessoas. */
  equipeCompleta: boolean;
  /** Minha conta: contrato e autorização do suporte MoonDesk. */
  conta: boolean;
}

export function permissoesDe(papel: PapelEmpresa | null): Permissoes {
  const gestor = papel === 'admin';
  const supervisor = papel === 'supervisor';
  return {
    supervisor: gestor || supervisor,
    configuracoes: gestor || supervisor,
    configCompleta: gestor,
    equipeCompleta: gestor,
    conta: gestor,
  };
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
const CHAVE_VER_COMO = 'moondesk:ver-como';

function lerVerComo(): PapelEmpresa | null {
  try {
    const v = localStorage.getItem(CHAVE_VER_COMO);
    return v === 'admin' || v === 'supervisor' || v === 'atendente' ? v : null;
  } catch {
    return null;
  }
}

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

  /**
   * "Ver como…": só em desenvolvimento e só para o gestor, para testar as telas
   * de supervisor e atendente sem criar outros logins. Não muda nada na API.
   */
  readonly podeVerComo = computed(() => isDevMode() && this.perfil()?.papel === 'admin');
  readonly verComo = signal<PapelEmpresa | null>(lerVerComo());

  /** Papel usado pelas telas (o real, ou o do "Ver como…" em desenvolvimento). */
  readonly papel = computed<PapelEmpresa | null>(() => {
    const real = this.perfil()?.papel ?? null;
    const simulado = this.verComo();
    return real && simulado && this.podeVerComo() ? simulado : real;
  });
  readonly pode = computed(() => permissoesDe(this.papel()));

  /** Primeira tela depois do login: supervisor e gestor no Modo supervisor, atendente no Atendimento. */
  paginaInicial(): string {
    if (this.perfil()?.trocar_senha) return '/primeiro-acesso';
    return this.pode().supervisor ? '/supervisor' : '/';
  }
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

  definirVerComo(papel: PapelEmpresa | null): void {
    const real = this.perfil()?.papel ?? null;
    const valor = papel === real ? null : papel;
    this.verComo.set(valor);
    try {
      if (valor) localStorage.setItem(CHAVE_VER_COMO, valor);
      else localStorage.removeItem(CHAVE_VER_COMO);
    } catch {
      /* navegador sem localStorage */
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
