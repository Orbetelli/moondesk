/** E-mail opcional: vazio vale; preenchido precisa ter nome@dominio.ext, sem espaços e com um único @. */
export function emailValido(email: string | undefined | null): boolean {
  const e = (email ?? '').trim();
  return !e || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
}
