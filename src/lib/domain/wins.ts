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
