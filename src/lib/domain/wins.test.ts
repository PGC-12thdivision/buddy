import { describe, expect, it } from "vitest";
import type { ExerciseSessionLog } from "@/lib/domain/progression";
import { repWin } from "@/lib/domain/wins";

const log = (loadKg: number, reps: number[], extra: Partial<ExerciseSessionLog> = {}): ExerciseSessionLog => ({
  loadKg,
  sets: reps.map((r) => ({ reps: r, skipped: false })),
  discomfort: false,
  ...extra,
});

describe("repWin", () => {
  it("celebra más repeticiones totales con la misma carga", () => {
    expect(repWin([log(50, [10, 9, 8]), log(50, [11, 10, 8])])).toEqual({ loadKg: 50, deltaReps: 2 });
  });

  it("solo compara las dos últimas sesiones", () => {
    expect(repWin([log(50, [8, 8, 8]), log(50, [12, 12, 12]), log(50, [12, 12, 12])])).toBeNull();
  });

  it("sin logro si hay igual o menos repeticiones", () => {
    expect(repWin([log(50, [10, 10]), log(50, [10, 10])])).toBeNull();
    expect(repWin([log(50, [10, 10]), log(50, [10, 9])])).toBeNull();
  });

  it("sin logro si la carga cambió (eso ya es Nivel arriba o una bajada)", () => {
    expect(repWin([log(45, [12, 12]), log(50, [12, 12])])).toBeNull();
    expect(repWin([log(50, [8, 8]), log(45, [12, 12])])).toBeNull();
  });

  it("sin logro con Molestia o series saltadas en cualquiera de las dos", () => {
    expect(repWin([log(50, [8, 8], { discomfort: true }), log(50, [12, 12])])).toBeNull();
    expect(repWin([log(50, [8, 8]), log(50, [12, 12], { discomfort: true })])).toBeNull();
    expect(repWin([log(50, [8, 8]), { loadKg: 50, sets: [{ reps: 12, skipped: false }, { reps: 0, skipped: true }], discomfort: false }])).toBeNull();
  });

  it("sin logro con una sola sesión o sesiones vacías", () => {
    expect(repWin([log(50, [10])])).toBeNull();
    expect(repWin([log(50, []), log(50, [10])])).toBeNull();
  });
});
