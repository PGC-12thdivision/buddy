import type { ExerciseSessionLog } from "@/lib/domain/progression";

// Logro de repeticiones (mesa de expertos 09/12): con doble progresión, el progreso de las primeras
// semanas son repeticiones al mismo peso, no kilos. Compara la última sesión de un ejercicio con la
// anterior a igual carga. Solo celebra: no prescribe ni toca cargas (guardarraíl 3).
// Sin logro si alguna de las dos tuvo Molestia o series saltadas (no son comparables).

export type RepWin = { loadKg: number; deltaReps: number };

const doneReps = (log: ExerciseSessionLog) => log.sets.filter((s) => !s.skipped).reduce((sum, s) => sum + s.reps, 0);

export function repWin(history: readonly ExerciseSessionLog[]): RepWin | null {
  if (history.length < 2) return null;
  const [prev, last] = history.slice(-2);
  if (prev.discomfort || last.discomfort) return null;
  if (prev.sets.some((s) => s.skipped) || last.sets.some((s) => s.skipped)) return null;
  if (prev.sets.length === 0 || last.sets.length === 0) return null;
  if (last.loadKg !== prev.loadKg) return null;
  const deltaReps = doneReps(last) - doneReps(prev);
  return deltaReps > 0 ? { loadKg: last.loadKg, deltaReps } : null;
}

// Perspectiva de subida (mesa de expertos 09/12), con la misma regla que la doble progresión (PRD §10;
// progression.ts): sube cuando las dos últimas sesiones, a la misma carga y sin Molestia, llegan al
// máximo del rango en todas las series. "sube" = la próxima sube seguro; "a_un_paso" = esta sesión ya
// llegó al máximo y falta la segunda. Solo informa: la carga la sigue calculando nextPrescription.
export type LevelUpOutlook = "sube" | "a_un_paso" | null;

export function levelUpOutlook(history: readonly ExerciseSessionLog[], repMax: number, workingLoadKg: number | null): LevelUpOutlook {
  if (history.at(-1)?.discomfort) return null;
  const sessions = history
    .map((s) => ({ ...s, reps: s.sets.filter((set) => !set.skipped).map((set) => set.reps) }))
    .filter((s) => s.reps.length > 0);
  const last = sessions.at(-1);
  const atTop = (reps: number[]) => reps.every((r) => r >= repMax);
  if (!last || last.discomfort || !atTop(last.reps)) return null;
  const prev = sessions.at(-2);
  // "Sube" solo si las dos fueron con el peso de trabajo guardado, como exige nextPrescription.
  if (prev && !prev.discomfort && prev.loadKg === last.loadKg && last.loadKg === workingLoadKg && atTop(prev.reps)) return "sube";
  return "a_un_paso";
}
