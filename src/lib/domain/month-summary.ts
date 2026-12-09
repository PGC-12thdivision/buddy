import { madridDayKey, madridMonthKey, madridWeekKey } from "./ai-limits";

// Resumen del mes (decisión de Pablo del 09/12: gratis y sencillo, sin gráficas; las gráficas
// completas siguen siendo premium, D32). Constancia y récords con lo registrado, en hora de Madrid.
// Solo informa: no prescribe ni toca cargas (guardarraíl 3).

export type MonthSummary = {
  sessions: number;
  previousSessions: number;
  activeWeeks: number;
  elapsedWeeks: number;
  // Ejercicios con récord este mes frente a todo lo anterior (sin historial previo no cuenta).
  recordExerciseIds: string[];
};

type SummarySet = { exerciseId: string; weightKg: number; reps: number; status: "hecha" | "saltada" | "detenida"; createdAt: string };

const better = (a: SummarySet, b: SummarySet) => a.weightKg > b.weightKg || (a.weightKg === b.weightKg && a.reps > b.reps);

function previousMonthKey(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

export function monthSummary(finishedSessionStarts: readonly string[], sets: readonly SummarySet[], now: Date): MonthSummary {
  const month = madridMonthKey(now);
  const previous = previousMonthKey(month);
  const starts = finishedSessionStarts.map((s) => new Date(s));
  const thisMonth = starts.filter((d) => madridMonthKey(d) === month);

  // Semanas (de lunes a domingo) que tocan este mes hasta hoy.
  const [y, m, today] = madridDayKey(now).split("-").map(Number);
  const weeks = new Set<string>();
  for (let day = 1; day <= today; day++) weeks.add(madridWeekKey(new Date(Date.UTC(y, m - 1, day, 12))));

  const bestBefore = new Map<string, SummarySet>();
  const bestNow = new Map<string, SummarySet>();
  for (const s of sets) {
    if (s.status !== "hecha" || s.reps <= 0) continue;
    const key = madridMonthKey(new Date(s.createdAt));
    const target = key === month ? bestNow : key < month ? bestBefore : null;
    if (!target) continue;
    const top = target.get(s.exerciseId);
    if (!top || better(s, top)) target.set(s.exerciseId, s);
  }
  const recordExerciseIds = [...bestNow.entries()]
    .filter(([id, top]) => {
      const before = bestBefore.get(id);
      return before !== undefined && better(top, before);
    })
    .map(([id]) => id);

  return {
    sessions: thisMonth.length,
    previousSessions: starts.filter((d) => madridMonthKey(d) === previous).length,
    activeWeeks: new Set(thisMonth.map((d) => madridWeekKey(d))).size,
    elapsedWeeks: weeks.size,
    recordExerciseIds,
  };
}
