import "server-only";
import { redirect } from "next/navigation";
import { isBetaOpen, parseBetaUntil, trialEndWithBeta } from "@/lib/domain/beta";
import { isPayingStatus, isPremium } from "@/lib/domain/premium";
import { createClient } from "@/lib/supabase/server";
import { accountProgress, sessionUserId } from "@/lib/wizard/account";
import { nextScreenForAccount } from "@/lib/wizard/progress";
import { loadActivePlan } from "./active-plan";
import { healPlanIfNeeded } from "./refilter-core";

// Contexto de las pantallas de la app (Hoy, Plan, Progreso, Ajustes). Comprobación de página: sin
// sesión, a entrar; sin consentimiento, cribado o plan, a la pantalla del wizard que toca.

const DAY_MS = 24 * 60 * 60 * 1000;

export async function requireAppContext() {
  const supabase = await createClient();
  const userId = await sessionUserId(supabase);
  if (!userId) redirect("/entrar");
  const progress = await accountProgress(supabase, userId);
  if (!progress.hasConsent || !progress.hasHealthProfile) redirect(nextScreenForAccount(progress));

  const [plan, account, sessions] = await Promise.all([
    loadActivePlan(supabase, userId),
    supabase.from("account_status").select("trial_ends_at, subscription_status, stripe_customer_id").eq("user_id", userId).maybeSingle(),
    supabase.from("workout_sessions").select("id", { count: "exact", head: true }).eq("user_id", userId).not("ended_at", "is", null),
  ]);
  if (!plan) redirect("/resumen");
  // Un plan guardado nunca puede incumplir una limitación, ni siquiera tras un cambio de catálogo.
  const healed = await healPlanIfNeeded(supabase, userId, plan);
  const activePlan = healed ? ((await loadActivePlan(supabase, userId, plan.id)) ?? plan) : plan;

  const now = new Date();
  const betaUntil = parseBetaUntil(process.env);
  // Beta cerrada: premium abierto para todos, sin cuenta atrás ni pago a la vista.
  const betaOpen = isBetaOpen(now, betaUntil);
  const trialEnd = trialEndWithBeta(account.data ? new Date(account.data.trial_ends_at) : null, betaUntil);
  const subscription = account.data?.subscription_status ?? null;
  const premium = isPremium(now, trialEnd, subscription);
  const paying = isPayingStatus(subscription);
  const hasStripeCustomer = Boolean(account.data?.stripe_customer_id);
  const trialDaysLeft = !paying && !betaOpen && trialEnd ? Math.max(0, Math.ceil((trialEnd.getTime() - now.getTime()) / DAY_MS)) : null;

  const stripeCustomerId = account.data?.stripe_customer_id ?? null;

  return { supabase, userId, plan: activePlan, premium, paying, betaOpen, hasStripeCustomer, stripeCustomerId, trialDaysLeft, completedSessions: sessions.count ?? 0 };
}

export const FOCUS_TEXT: Record<string, string> = {
  equilibrado: "Foco equilibrado",
  fuerza: "Foco en fuerza",
  musculo: "Foco en músculo",
  grasa: "Foco en perder grasa",
};

// Título con datos (diseño D17): "3 DÍAS, CUERPO COMPLETO".
// Sale de las etiquetas reales de los días: un día rehecho por D68 se llama "Cuerpo completo" y
// el título lo refleja ("4 días, cuerpo completo y pierna").
export function planTitle(days: number, labels: string[]): string {
  const kinds = [...new Set(labels.map((label) => label.toLowerCase()))];
  const text = kinds.length > 1 ? `${kinds.slice(0, -1).join(", ")} y ${kinds.at(-1)}` : (kinds[0] ?? "");
  return text ? `${days} días, ${text}` : `${days} días`;
}
