import type { EquipmentType } from "./types";

// Doble progresión (PRD §10; guardarraíles 3 y 7). Calcula la precarga de la siguiente sesión de
// un ejercicio a partir de su historial. La IA nunca toca cargas.
// - Todas las series en el techo del rango en las dos últimas sesiones, con la carga actual:
//   sube un salto y vuelve al suelo del rango.
// - No llegar al suelo en una serie: repite carga; en las dos últimas sesiones: baja un salto.
// - Las series saltadas no cuentan; una sesión sin series hechas se ignora.
// - Molestia en la última sesión: nunca sube (tampoco baja).

export type SetLog = { reps: number; skipped: boolean };
export type ExerciseSessionLog = { loadKg: number; sets: SetLog[]; discomfort: boolean };

export type ProgressionInput = {
  currentLoadKg: number;
  repRange: { min: number; max: number };
  // Sesiones de este ejercicio en orden cronológico; la última es la más reciente.
  history: ExerciseSessionLog[];
};

export type Prescription = { loadKg: number; reps: number };

// Motivo de la precarga, para explicarla en la sesión («¿Por qué este peso?», benchmark 09/12).
// Sale de la misma regla que la carga, nunca de la IA.
// - primera: aún no hay sesiones con series hechas a este peso (recién calibrado).
// - sube / baja: la doble progresión cambió la carga un salto.
// - molestia: la última sesión tuvo Molestia; ni sube ni baja.
// - mantiene: sigue el mismo peso hasta cumplir la regla de subida.
export type LoadReason = "primera" | "sube" | "baja" | "molestia" | "mantiene";

export function nextPrescription(input: ProgressionInput, equipment: EquipmentType): Prescription {
  const { loadKg, reps } = prescribe(input, equipment);
  return { loadKg, reps };
}

export function prescribe(input: ProgressionInput, equipment: EquipmentType): Prescription & { reason: LoadReason } {
  const { currentLoadKg: load, repRange } = input;
  const sessions = input.history
    .map((s) => ({ ...s, reps: s.sets.filter((set) => !set.skipped).map((set) => set.reps) }))
    .filter((s) => s.reps.length > 0);

  const discomfortToday = input.history.at(-1)?.discomfort === true;
  const last = sessions[sessions.length - 1];
  if (!last) return { loadKg: load, reps: repRange.min, reason: discomfortToday ? "molestia" : "primera" };

  // La Molestia se mira en el historial completo: parar antes de hacer ninguna serie deja la
  // sesión sin series hechas, pero sigue siendo una Molestia hoy (guardarraíl 7).
  const lastTwo = sessions.slice(-2);
  const bothAtLoad = lastTwo.length === 2 && lastTwo.every((s) => s.loadKg === load);
  // Una sesión con Molestia no sirve como prueba para subir ni para bajar.
  const usable = bothAtLoad && !discomfortToday && lastTwo.every((s) => !s.discomfort);
  const atTop = (reps: number[]) => reps.every((r) => r >= repRange.max);
  const belowFloor = (reps: number[]) => reps.some((r) => r < repRange.min);

  if (usable && lastTwo.every((s) => atTop(s.reps))) {
    return { loadKg: load + equipment.incrementKg, reps: repRange.min, reason: "sube" };
  }
  if (usable && lastTwo.every((s) => belowFloor(s.reps))) {
    const lower = Math.max(load - equipment.incrementKg, equipment.minKg);
    return { loadKg: lower, reps: repRange.min, reason: lower < load ? "baja" : "mantiene" };
  }
  const lowest = Math.min(...last.reps);
  const reason: LoadReason = discomfortToday ? "molestia" : last.loadKg !== load ? "primera" : "mantiene";
  return { loadKg: load, reps: Math.min(Math.max(lowest, repRange.min), repRange.max), reason };
}
