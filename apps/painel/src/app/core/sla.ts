import { Chamado, FaseLua } from './models';

export interface InfoSla {
  fase: FaseLua;
  rotulo: string;
  pct: number;
}

export const COR_FASE: Record<FaseLua, string> = {
  cheia: 'var(--md-lua-cheia)',
  minguante: 'var(--md-minguante)',
  meia: 'var(--md-meia-lua)',
  crescente: 'var(--md-crescente-final)',
  nova: 'var(--md-lua-nova)',
  pausado: 'var(--md-luna-texto)',
  resolvido: 'var(--md-texto-suave)',
};

/**
 * Lua cheia 0–50% do prazo · Minguante 50–75% · Meia-lua 75–90%
 * Crescente final 90–100% · Lua nova = estourado.
 * Em "aguardando retorno" o SLA fica pausado.
 */
export function calcularSla(c: Chamado, agora: number): InfoSla {
  if (c.status === 'resolvido') {
    return { fase: 'resolvido', rotulo: 'resolvido', pct: 0 };
  }

  const inicio = c.slaInicio.getTime();
  const fim = c.prazoResolucao.getTime();
  const total = Math.max(fim - inicio, 1);

  if (c.status === 'aguardando_cliente') {
    const congelado = c.pausadoEm?.getTime() ?? agora;
    return { fase: 'pausado', rotulo: 'pausado', pct: (congelado - inicio) / total };
  }

  const pct = (agora - inicio) / total;
  const fase: FaseLua =
    pct < 0.5 ? 'cheia' : pct < 0.75 ? 'minguante' : pct < 0.9 ? 'meia' : pct < 1 ? 'crescente' : 'nova';

  return { fase, rotulo: formatarDuracao(fim - agora), pct };
}

export function formatarDuracao(ms: number): string {
  const estourado = ms < 0;
  const minutos = Math.floor(Math.abs(ms) / 60_000);
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  const texto = h > 0 ? `${h}h ${String(m).padStart(2, '0')}` : `${m} min`;
  return estourado ? `+${texto}` : texto;
}

export function formatarHora(d: Date): string {
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}