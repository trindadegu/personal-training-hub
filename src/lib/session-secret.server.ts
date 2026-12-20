// Server-only: segredo de sessão separado da chave administrativa do banco.
// Em produção SESSION_SECRET é obrigatório (mín. 32 caracteres) e rotacionável
// sem tocar no Supabase. Em desenvolvimento, sem SESSION_SECRET, usa um valor
// local fixo apenas para rodar a demo — nunca use esse fallback em produção.
export function sessionPassword(scope: "admin" | "student"): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) {
    if (secret.length < 32) throw new Error("SESSION_SECRET must have at least 32 characters");
    return `pth-${scope}:${secret}`;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is required in production");
  }
  return `pth-${scope}:dev-only-local-demo-secret-0123456789`;
}

export const sessionCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  // App e API são same-site no deploy Vercel: Lax protege contra CSRF sem
  // precisar de SameSite=None. Só mude se embutir o app em outro domínio.
  sameSite: "lax" as const,
  path: "/",
};
