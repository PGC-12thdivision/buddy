import { formatKg, MAX_CALIBRATION_SETS } from "@/lib/domain/session";

// Lista de series del ejercicio en curso (feedback de Pablo, 18/11): cada serie con su peso, sus
// repeticiones y su estado, en la sesión normal y en la calibración. Solo presenta lo guardado: las
// cargas siguen saliendo de las reglas deterministas (guardarraíl 3).

type Logged = { id: string; setIndex: number; weightKg: number; reps: number; rir: number | null; status: "hecha" | "saltada" | "detenida" };

// Última marca: lo que hizo en esa misma serie la última sesión (solo series hechas).
export type LastMark = { weightKg: number; reps: number };

export type SetRow =
  | { n: number; state: "hecha"; id: string; weightKg: number; reps: number; rir: number | null; answer: string | null }
  | { n: number; state: "ahora"; last?: LastMark }
  | { n: number; state: "pendiente"; last?: LastMark };

// Vuelta tras un parón (decisión de Pablo del 09/12, opción B): días desde la última serie hecha del
// ejercicio fuera de la sesión de hoy. Solo sirve para avisar; la carga no cambia (guardarraíl 3).
export const BREAK_NOTICE_DAYS = 14;

export function daysSinceLast(
  sets: readonly { sessionId: string; exerciseId: string; status: Logged["status"]; createdAt: string }[],
  exerciseId: string,
  todaySessionId: string,
  now: Date,
): number | null {
  let last = -Infinity;
  for (const s of sets) {
    if (s.exerciseId !== exerciseId || s.sessionId === todaySessionId || s.status !== "hecha") continue;
    last = Math.max(last, new Date(s.createdAt).getTime());
  }
  if (!Number.isFinite(last)) return null;
  return Math.max(0, Math.floor((now.getTime() - last) / 86_400_000));
}

// Series hechas de la sesión anterior más reciente en la que se hizo el ejercicio, en orden.
// `sets` llega del más antiguo al más reciente; las de la sesión de hoy no cuentan.
export function lastMarks(
  sets: readonly { sessionId: string; exerciseId: string; setIndex: number; weightKg: number; reps: number; status: Logged["status"] }[],
  exerciseId: string,
  todaySessionId: string,
): LastMark[] {
  const previous = sets.filter((s) => s.exerciseId === exerciseId && s.sessionId !== todaySessionId && s.status === "hecha");
  const lastSession = previous.at(-1)?.sessionId;
  if (!lastSession) return [];
  return previous
    .filter((s) => s.sessionId === lastSession)
    .sort((a, b) => a.setIndex - b.setIndex)
    .map((s) => ({ weightKg: s.weightKg, reps: s.reps }));
}

// Respuesta de una serie de prueba: "Quedaban 2", "Quedaban 4+" o "No llegó" si hizo menos del objetivo.
export function calibrationAnswer(rir: number | null, reps: number, targetReps: number): string {
  if (reps < targetReps) return "No llegó";
  return rir !== null && rir >= 4 ? "Quedaban 4+" : `Quedaban ${rir ?? 0}`;
}

// Series hechas en orden, la que toca ahora y las que faltan. En calibración no hay pendientes: el
// número de pruebas depende de las respuestas (hasta MAX_CALIBRATION_SETS).
export function setRows(
  own: readonly Logged[],
  plannedSets: number,
  calibration: { targetReps: number } | null,
  last: readonly LastMark[] = [],
): SetRow[] {
  const done = own.filter((s) => s.status === "hecha").sort((a, b) => a.setIndex - b.setIndex);
  const rows: SetRow[] = done.map((s, i) => ({
    n: i + 1,
    state: "hecha",
    id: s.id,
    weightKg: s.weightKg,
    reps: s.reps,
    rir: s.rir,
    answer: calibration ? calibrationAnswer(s.rir, s.reps, calibration.targetReps) : null,
  }));
  if (calibration) {
    if (done.length < MAX_CALIBRATION_SETS) rows.push({ n: done.length + 1, state: "ahora" });
    return rows;
  }
  for (let n = done.length + 1; n <= plannedSets; n++) {
    const mark = last[n - 1];
    const row: SetRow = n === done.length + 1 ? { n, state: "ahora" } : { n, state: "pendiente" };
    rows.push(mark ? { ...row, last: mark } : row);
  }
  return rows;
}

// Texto completo de una fila para lectores de pantalla, sin puntos medios (DESIGN.md §1).
export function setRowLabel(row: SetRow, noun: "Serie" | "Prueba"): string {
  const lastText = row.state !== "hecha" && row.last ? `. La última vez, ${lastMarkText(row.last)}` : "";
  if (row.state === "ahora") return `${noun} ${row.n}: la que toca ahora${lastText}`;
  if (row.state === "pendiente") return `${noun} ${row.n}: pendiente${lastText}`;
  const base = `${noun} ${row.n}: ${formatKg(row.weightKg)} kg, ${row.reps} ${row.reps === 1 ? "repetición" : "repeticiones"}`;
  return `${base}${row.answer ? `, ${row.answer.toLowerCase()}` : ""}, hecha. Tocar para corregirla`;
}

export const lastMarkText = (mark: LastMark) => `${formatKg(mark.weightKg)} kg, ${mark.reps} ${mark.reps === 1 ? "repetición" : "repeticiones"}`;

// Comparación con la misma serie de la última vez (mesa de expertos 09/12): solo celebra, nunca
// regaña. Más repeticiones con el mismo peso, o más peso sin perder repeticiones.
export function beatLast(mark: LastMark | undefined, weightKg: number, reps: number): string | null {
  if (!mark) return null;
  if (weightKg === mark.weightKg && reps > mark.reps) return `+${reps - mark.reps} ${reps - mark.reps === 1 ? "rep" : "reps"} vs la última vez`;
  if (weightKg > mark.weightKg && reps >= mark.reps) return "Más peso que la última vez";
  return null;
}
