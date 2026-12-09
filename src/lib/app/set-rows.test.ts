import { describe, expect, it } from "vitest";
import { beatLast, calibrationAnswer, daysSinceLast, lastMarks, setRowLabel, setRows } from "./set-rows";

const set = (setIndex: number, weightKg: number, reps: number, rir: number | null = null, status: "hecha" | "saltada" | "detenida" = "hecha") => ({
  id: `s${setIndex}`,
  setIndex,
  weightKg,
  reps,
  rir,
  status,
});

describe("lista de series", () => {
  it("sesión normal: hechas en orden, la de ahora y las pendientes", () => {
    const rows = setRows([set(2, 22.5, 9), set(1, 20, 10)], 3, null);
    expect(rows.map((r) => r.state)).toEqual(["hecha", "hecha", "ahora"]);
    expect(rows[0]).toMatchObject({ n: 1, weightKg: 20, reps: 10, answer: null });
    expect(rows[1]).toMatchObject({ n: 2, weightKg: 22.5, reps: 9 });
    expect(setRows([], 3, null).map((r) => r.state)).toEqual(["ahora", "pendiente", "pendiente"]);
  });

  it("ignora las filas saltadas y detenidas, y no inventa series de más", () => {
    const rows = setRows([set(1, 20, 10), set(2, 20, 0, null, "saltada"), set(100, 0, 0, null, "detenida")], 2, null);
    expect(rows.map((r) => r.state)).toEqual(["hecha", "ahora"]);
    expect(setRows([set(1, 20, 10), set(2, 20, 10), set(3, 20, 8)], 2, null).map((r) => r.state)).toEqual(["hecha", "hecha", "hecha"]);
  });

  it("calibración: cada prueba con su respuesta y la siguiente, hasta 3", () => {
    const rows = setRows([set(1, 20, 10, 4), set(2, 25, 8, 0)], 3, { targetReps: 10 });
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ state: "hecha", answer: "Quedaban 4+" });
    expect(rows[1]).toMatchObject({ state: "hecha", answer: "No llegó" });
    expect(rows[2]).toEqual({ n: 3, state: "ahora" });
    expect(setRows([set(1, 20, 10, 4), set(2, 25, 10, 4), set(3, 30, 10, 2)], 3, { targetReps: 10 })).toHaveLength(3);
  });

  it("respuesta de calibración", () => {
    expect(calibrationAnswer(2, 10, 10)).toBe("Quedaban 2");
    expect(calibrationAnswer(4, 12, 10)).toBe("Quedaban 4+");
    expect(calibrationAnswer(3, 9, 10)).toBe("No llegó");
    expect(calibrationAnswer(null, 10, 10)).toBe("Quedaban 0");
  });

  it("texto para lector de pantalla, con coma decimal y sin puntos medios", () => {
    const [done, now] = setRows([set(1, 42.5, 1)], 3, null);
    expect(setRowLabel(done, "Serie")).toBe("Serie 1: 42,5 kg, 1 repetición, hecha. Tocar para corregirla");
    expect(setRowLabel(now, "Serie")).toBe("Serie 2: la que toca ahora");
    const [test] = setRows([set(1, 20, 10, 2)], 3, { targetReps: 10 });
    expect(setRowLabel(test, "Prueba")).toBe("Prueba 1: 20 kg, 10 repeticiones, quedaban 2, hecha. Tocar para corregirla");
  });
});

describe("última marca", () => {
  const log = (sessionId: string, setIndex: number, weightKg: number, reps: number, status: "hecha" | "saltada" | "detenida" = "hecha") => ({
    sessionId,
    exerciseId: "prensa",
    setIndex,
    weightKg,
    reps,
    status,
  });

  it("toma las series hechas de la sesión anterior más reciente, en orden", () => {
    const sets = [log("s1", 1, 40, 12), log("s2", 2, 50, 9), log("s2", 1, 50, 10), log("s2", 3, 0, 0, "saltada"), log("hoy", 1, 55, 8)];
    expect(lastMarks(sets, "prensa", "hoy")).toEqual([
      { weightKg: 50, reps: 10 },
      { weightKg: 50, reps: 9 },
    ]);
  });

  it("sin sesiones anteriores no hay marca", () => {
    expect(lastMarks([log("hoy", 1, 40, 10)], "prensa", "hoy")).toEqual([]);
  });

  it("se muestra en la serie que toca y en las pendientes, y el lector la lee", () => {
    const rows = setRows([], 3, null, [{ weightKg: 50, reps: 10 }, { weightKg: 50, reps: 9 }]);
    expect(rows[0]).toEqual({ n: 1, state: "ahora", last: { weightKg: 50, reps: 10 } });
    expect(rows[2]).toEqual({ n: 3, state: "pendiente" });
    expect(setRowLabel(rows[0], "Serie")).toBe("Serie 1: la que toca ahora. La última vez, 50 kg, 10 repeticiones");
  });
});

describe("beatLast", () => {
  it("celebra más repeticiones con el mismo peso", () => {
    expect(beatLast({ weightKg: 50, reps: 10 }, 50, 11)).toBe("+1 rep vs la última vez");
    expect(beatLast({ weightKg: 50, reps: 10 }, 50, 12)).toBe("+2 reps vs la última vez");
  });

  it("celebra más peso sin perder repeticiones", () => {
    expect(beatLast({ weightKg: 50, reps: 10 }, 52.5, 10)).toBe("Más peso que la última vez");
  });

  it("no dice nada si es igual, peor o no hay última vez", () => {
    expect(beatLast({ weightKg: 50, reps: 10 }, 50, 10)).toBeNull();
    expect(beatLast({ weightKg: 50, reps: 10 }, 50, 9)).toBeNull();
    expect(beatLast({ weightKg: 50, reps: 10 }, 52.5, 8)).toBeNull();
    expect(beatLast({ weightKg: 50, reps: 10 }, 45, 12)).toBeNull();
    expect(beatLast(undefined, 50, 12)).toBeNull();
  });
});

describe("daysSinceLast", () => {
  const now = new Date("2026-12-20T10:00:00Z");
  const row = (sessionId: string, createdAt: string, status: "hecha" | "saltada" | "detenida" = "hecha", exerciseId = "prensa") => ({ sessionId, exerciseId, status, createdAt });

  it("cuenta días enteros desde la última serie hecha de otra sesión", () => {
    expect(daysSinceLast([row("a", "2026-12-01T09:00:00Z"), row("b", "2026-12-05T11:00:00Z")], "prensa", "hoy", now)).toBe(14);
  });

  it("ignora la sesión de hoy, las series no hechas y otros ejercicios", () => {
    const sets = [row("a", "2026-11-20T10:00:00Z"), row("hoy", "2026-12-20T09:00:00Z"), row("b", "2026-12-19T10:00:00Z", "saltada"), row("c", "2026-12-19T10:00:00Z", "hecha", "otro")];
    expect(daysSinceLast(sets, "prensa", "hoy", now)).toBe(30);
  });

  it("sin historial devuelve null", () => {
    expect(daysSinceLast([], "prensa", "hoy", now)).toBeNull();
  });
});
