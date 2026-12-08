// Beta cerrada: solo se registra quien está en la lista de invitaciones (variable de servidor
// BETA_INVITES, emails separados por comas). Sin la variable, el registro funciona como siempre.
// Las direcciones nunca van al repo: viven solo en las variables de Vercel.

type Source = Record<string, string | undefined>;

const normalize = (email: string) => email.trim().toLowerCase();

// null = beta cerrada desactivada (variable ausente o vacía).
export function parseInvites(source: Source): ReadonlySet<string> | null {
  const raw = source.BETA_INVITES?.trim();
  if (!raw) return null;
  const emails = raw.split(",").map(normalize).filter((e) => e.length > 0);
  return emails.length > 0 ? new Set(emails) : null;
}

export function isInvited(invites: ReadonlySet<string>, email: string): boolean {
  return invites.has(normalize(email));
}
