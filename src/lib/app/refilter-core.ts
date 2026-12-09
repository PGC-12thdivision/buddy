import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { exerciseCatalog, sanitizeEquipment } from "@/lib/catalog";
import { equipmentForExperience } from "@/lib/domain/beginner";
import { applyConstraints, orderSession, relaxIsolationStrength, setsPerSlot, type BuiltSession } from "@/lib/domain/plan-build";
import type { SessionKind } from "@/lib/domain/template";
import { planChanges, type PlanChange } from "@/lib/domain/exclusion-summary";
import type { Focus, Joint } from "@/lib/domain/types";
import { logError } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";
import { loadActivePlan, type ActivePlan } from "./active-plan";

// Refiltrado determinista y gratis del plan activo (D35; guardarraíl 6; plan.md U6). Misma lógica que
// la generación (applyConstraints): sustituye, rellena huecos, repara el suelo y ajusta los topes.
// Si algo cambia, guarda una versión nueva (source "refiltrado") con la función transaccional.
// El userId lo pone siempre quien llama, sacado de los claims (KTD15).

export type RefilterResult =
  | { ok: true; changed: number; holes: number; changes: PlanChange[] }
  | { ok: false; error: "sin_plan" | "fallo" };

const KIND_BY_LABEL: Record<string, SessionKind> = { "Cuerpo completo": "cuerpo_completo", Torso: "torso", Pierna: "pierna" };

// Plan activo con la forma del montaje (lo comparten el refiltrado y el check-in, U8).
export function activeToBuilt(plan: ActivePlan, minutes: number): BuiltSession[] {
  return plan.sessions.map((s) => ({
    dayIndex: s.dayIndex,
    kind: KIND_BY_LABEL[s.label] ?? "cuerpo_completo",
    label: s.label,
    slots: s.slots.map((slot) => ({
      position: slot.position,
      region: slot.region,
      pattern: slot.pattern,
      exerciseId: slot.exerciseId,
      holeReason: slot.gapReason ?? undefined,
      sets: slot.sets ?? setsPerSlot(s.slots.length, minutes, plan.focus as Focus),
      repMin: slot.repMin ?? 8,
      repMax: slot.repMax ?? 12,
    })),
  }));
}

// Argumento p_plan de save_plan: misma estructura, foco, días y plantilla que el plan activo.
export function savePlanPayload(plan: ActivePlan, sessions: readonly BuiltSession[], source: "refiltrado" | "checkin") {
  return {
    focus: plan.focus,
    days_per_week: plan.daysPerWeek,
    template: plan.template,
    source,
    sessions: sessions.map((s) => ({
      day_index: s.dayIndex,
      label: s.label,
      slots: s.slots.map((slot) => ({
        position: slot.position,
        pattern: slot.pattern,
        region: slot.region,
        exercise_id: slot.exerciseId,
        gap_reason: slot.exerciseId ? null : (slot.holeReason ?? "sin_alternativa_equipo"),
        sets: slot.exerciseId ? slot.sets : null,
        rep_min: slot.exerciseId ? slot.repMin : null,
        rep_max: slot.exerciseId ? slot.repMax : null,
      })),
    })),
  };
}

export async function refilterForUser(supabase: SupabaseClient<Database>, userId: string): Promise<RefilterResult> {
  const [plan, health, gym, answers, catalog] = await Promise.all([
    loadActivePlan(supabase, userId),
    supabase.from("health_profile").select("limitations").eq("user_id", userId).maybeSingle(),
    supabase.from("gym_profiles").select("equipment_type_ids").eq("user_id", userId).maybeSingle(),
    supabase.from("onboarding_answers").select("minutes_per_session, experience").eq("user_id", userId).maybeSingle(),
    exerciseCatalog(),
  ]);
  if (!plan) return { ok: false, error: "sin_plan" };
  // Una lectura fallida nunca se toma como "sin equipo": vaciaría el plan entero.
  if (health.error || gym.error || !gym.data || answers.error || catalog.length === 0) {
    logError("refiltrar_lectura", health.error ?? gym.error ?? answers.error ?? { code: "sin_datos" });
    return { ok: false, error: "fallo" };
  }

  // Sin barra de dominadas ni paralelas para «nunca he entrenado» (D77), igual que al generar.
  const equipmentIds = equipmentForExperience(
    sanitizeEquipment(gym.data.equipment_type_ids, [...new Set(catalog.map((e) => e.equipmentTypeId))]),
    answers.data?.experience,
  );
  // Sin perfil de salud (consentimiento retirado) no hay limitaciones que aplicar.
  const limitations = (health.data?.limitations ?? []) as Joint[];
  const minutes = answers.data?.minutes_per_session ?? 45;

  const sessions = activeToBuilt(plan, minutes);
  const beforeIds = sessions.flatMap((s) => s.slots.map((slot) => slot.exerciseId));
  const before = sessions.map((s) => s.slots.map((slot) => `${slot.exerciseId}:${slot.sets}`).join("|")).join("/");
  // Con las limitaciones prima el guardarraíl 6: el plan se guarda aunque algún grupo quede por debajo
  // del suelo por falta de ejercicios posibles (KTD20); los topes de techo y mínimo sí se ajustan.
  applyConstraints(sessions, catalog, equipmentIds, limitations);
  const after = sessions.map((s) => s.slots.map((slot) => `${slot.exerciseId}:${slot.sets}`).join("|")).join("/");

  let changed = 0;
  plan.sessions.forEach((s, i) => s.slots.forEach((slot, j) => (changed += sessions[i].slots[j].exerciseId !== slot.exerciseId ? 1 : 0)));
  const holes = sessions.flatMap((s) => s.slots).filter((slot) => slot.exerciseId === null).length;
  if (before === after) return { ok: true, changed: 0, holes, changes: [] };
  // Lista antes → después para el aviso de Ajustes (dictamen del 20/11): solo vive en esta respuesta.
  const changes = planChanges(beforeIds, sessions.flatMap((s) => s.slots.map((slot) => slot.exerciseId)), catalog, limitations);
  // Solo si algo cambió, y después de contar los cambios (que comparan hueco a hueco): compuestos
  // primero y ningún aislamiento a 5–8, como al generar el plan (D76). Un plan que no cambia no se reordena ni se guarda.
  const byId = new Map(catalog.map((e) => [e.id, e]));
  for (const session of sessions) {
    relaxIsolationStrength(session, byId, plan.focus as Focus);
    orderSession(session, byId);
  }

  const saved = await createAdminClient().rpc("save_plan", {
    p_user: userId,
    p_plan: savePlanPayload(plan, sessions, "refiltrado"),
    // Sin llamada de IA: la función acepta null aunque el tipo generado diga uuid.
    p_ai_call: null as unknown as string,
    p_input_tokens: 0,
    p_output_tokens: 0,
    p_cost_usd: 0,
  });
  if (saved.error) {
    logError("refiltrar_plan", saved.error);
    return { ok: false, error: "fallo" };
  }
  return { ok: true, changed, holes, changes };
}

// Reparación del plan guardado: si el catálogo cambia (p. ej. una zona pasa a joints, migración del
// 21/11), un plan ya guardado puede tener un ejercicio que ahora carga una zona limitada. Se comprueba
// al abrir la app y, si pasa, se refiltra en el acto (guardarraíl 6). Son dos lecturas pequeñas.
export async function healPlanIfNeeded(supabase: SupabaseClient<Database>, userId: string, plan: ActivePlan): Promise<boolean> {
  const ids = [...new Set(plan.sessions.flatMap((s) => s.slots.map((slot) => slot.exerciseId)).filter((id): id is string => id !== null))];
  if (ids.length === 0) return false;
  const [health, exercises] = await Promise.all([
    supabase.from("health_profile").select("limitations").eq("user_id", userId).maybeSingle(),
    supabase.from("exercises").select("id, joints").in("id", ids),
  ]);
  const limitations = (health.data?.limitations ?? []) as Joint[];
  if (limitations.length === 0 || !exercises.data) return false;
  const broken = exercises.data.some((e) => (e.joints as Joint[]).some((j) => limitations.includes(j)));
  if (!broken) return false;
  const result = await refilterForUser(supabase, userId);
  return result.ok && result.changed > 0;
}

// Datos para explicar las exclusiones en la pantalla del plan (dictamen del 20/11): catálogo, equipo y
// limitaciones del propio usuario. Se calculan al vuelo y solo se muestran en su pantalla.
export async function loadExclusionInputs(supabase: SupabaseClient<Database>, userId: string) {
  const [health, gym, catalog] = await Promise.all([
    supabase.from("health_profile").select("limitations").eq("user_id", userId).maybeSingle(),
    supabase.from("gym_profiles").select("equipment_type_ids").eq("user_id", userId).maybeSingle(),
    exerciseCatalog(),
  ]);
  const limitations = (health.data?.limitations ?? []) as Joint[];
  const equipmentIds = sanitizeEquipment(gym.data?.equipment_type_ids ?? [], [...new Set(catalog.map((e) => e.equipmentTypeId))]);
  return { catalog, equipmentIds, limitations };
}
