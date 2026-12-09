import { describe, expect, it } from "vitest";
import { monthSummary } from "./month-summary";

const set = (exerciseId: string, createdAt: string, weightKg: number, reps: number, status: "hecha" | "saltada" | "detenida" = "hecha") => ({
  exerciseId,
  createdAt,
  weightKg,
  reps,
  status,
});

describe("monthSummary", () => {
  // Miércoles 16/12/2026 a mediodía en Madrid.
  const now = new Date("2026-12-16T11:00:00Z");

  it("cuenta sesiones del mes y del mes anterior en hora de Madrid", () => {
    const starts = ["2026-11-30T23:30:00Z", "2026-11-10T10:00:00Z", "2026-12-02T10:00:00Z", "2026-12-15T18:00:00Z"];
    const s = monthSummary(starts, [], now);
    // 30/11 23:30 UTC ya es 1/12 en Madrid.
    expect(s.sessions).toBe(3);
    expect(s.previousSessions).toBe(1);
  });

  it("semanas con entreno frente a semanas del mes hasta hoy", () => {
    // Del 1 al 16/12/2026: semanas del 30/11, 7/12 y 14/12.
    const s = monthSummary(["2026-12-01T10:00:00Z", "2026-12-03T10:00:00Z", "2026-12-15T10:00:00Z"], [], now);
    expect(s.elapsedWeeks).toBe(3);
    expect(s.activeWeeks).toBe(2);
  });

  it("récords del mes frente a todo lo anterior", () => {
    const sets = [
      set("prensa", "2026-11-05T10:00:00Z", 60, 10),
      set("prensa", "2026-12-05T10:00:00Z", 65, 8),
      set("press", "2026-11-05T10:00:00Z", 40, 10),
      set("press", "2026-12-05T10:00:00Z", 40, 10),
      set("jalon", "2026-12-05T10:00:00Z", 50, 10),
      set("remo", "2026-11-05T10:00:00Z", 30, 10),
      set("remo", "2026-12-05T10:00:00Z", 30, 12, "saltada"),
    ];
    expect(monthSummary([], sets, now).recordExerciseIds).toEqual(["prensa"]);
  });

  it("enero compara con diciembre del año anterior", () => {
    const s = monthSummary(["2026-12-20T10:00:00Z", "2027-01-05T10:00:00Z"], [], new Date("2027-01-10T10:00:00Z"));
    expect(s.sessions).toBe(1);
    expect(s.previousSessions).toBe(1);
  });
});
