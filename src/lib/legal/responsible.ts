// Responsable del tratamiento y contacto (LSSI / RGPD art. 13). Se leen de variables de servidor
// para que ningún dato personal viva en el repo público: LEGAL_RESPONSIBLE_NAME y LEGAL_CONTACT_EMAIL.
// En producción, si faltan, la página falla: nunca se publica un responsable vacío o inventado.

type Source = Record<string, string | undefined>;

export type Responsible = { name: string; email: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseResponsible(source: Source): Responsible | null {
  const name = source.LEGAL_RESPONSIBLE_NAME?.trim();
  const email = source.LEGAL_CONTACT_EMAIL?.trim();
  if (!name || !email || !EMAIL.test(email)) return null;
  return { name, email };
}

// En producción (Vercel) es obligatorio; en local y en previews se muestra como pendiente.
export function requireResponsible(source: Source): Responsible | null {
  const responsible = parseResponsible(source);
  if (!responsible && source.VERCEL_ENV === "production") {
    throw new Error("Variables de entorno ausentes o no válidas: LEGAL_RESPONSIBLE_NAME, LEGAL_CONTACT_EMAIL");
  }
  return responsible;
}
