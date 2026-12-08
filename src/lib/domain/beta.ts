// Beta cerrada: premium abierto para todos hasta una fecha (variable de servidor
// BETA_PREMIUM_UNTIL, AAAA-MM-DD, incluido ese día en hora de Madrid). No añade una segunda
// función de «es premium»: alarga el reloj de la prueba, que sigue siendo una de las dos entradas
// de isPremium (PRD §14, D36). Mientras dure, el pago no se ofrece.

type Source = Record<string, string | undefined>;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

// null = sin beta (variable ausente o mal escrita: falla cerrada, el pago se comporta como siempre).
export function parseBetaUntil(source: Source): Date | null {
  const raw = source.BETA_PREMIUM_UNTIL?.trim();
  if (!raw || !DATE.test(raw)) return null;
  // Final del día en Madrid (UTC+1 en invierno; en verano se alarga una hora, sin efecto práctico).
  // Una fecha imposible (2027-02-30) no se corre al mes siguiente: no hay beta.
  const day = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== raw) return null;
  return new Date(`${raw}T23:59:59+01:00`);
}

export const isBetaOpen = (now: Date, betaUntil: Date | null): boolean =>
  betaUntil !== null && now.getTime() < betaUntil.getTime();

// El reloj de la prueba con la beta: el más tardío de los dos.
export function trialEndWithBeta(trialEnd: Date | null, betaUntil: Date | null): Date | null {
  if (!betaUntil) return trialEnd;
  if (!trialEnd) return betaUntil;
  return trialEnd.getTime() >= betaUntil.getTime() ? trialEnd : betaUntil;
}
