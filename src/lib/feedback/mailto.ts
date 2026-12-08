// «Contar un problema» (beta cerrada): abre el correo del usuario con un mensaje ya preparado para
// el responsable. BUDDY no guarda ni registra nada: el texto lo escribe y lo envía la persona desde
// su propio correo. Solo se añade contexto técnico (pantalla, versión y navegador), nunca datos de
// la cuenta ni de salud, y se pide expresamente no contar nada de salud.

export type ProblemContext = { screen: string; version: string; device: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function contactEmail(source: Record<string, string | undefined>): string | null {
  const email = source.LEGAL_CONTACT_EMAIL?.trim();
  return email && EMAIL.test(email) ? email : null;
}

// Solo la ruta, sin parámetros ni fragmento: la URL no debe arrastrar nada más.
const cleanScreen = (screen: string) => screen.split(/[?#]/)[0].slice(0, 120) || "/";

export function problemMailto(email: string, context: ProblemContext): string {
  const body = [
    "Cuéntanos qué ha pasado y qué esperabas que pasara:",
    "",
    "",
    "",
    "(Por favor, no incluyas datos de salud. Si algo te duele, para y consulta con un profesional.)",
    "",
    "— Datos técnicos, para ayudarnos a encontrarlo —",
    `Pantalla: ${cleanScreen(context.screen)}`,
    `Versión: ${context.version.slice(0, 12) || "desconocida"}`,
    `Navegador: ${context.device.slice(0, 200)}`,
  ].join("\n");
  const subject = "BUDDY beta: un problema";
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
