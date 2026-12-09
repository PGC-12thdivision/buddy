import { describe, expect, it } from "vitest";
import type { ExerciseSessionLog } from "@/lib/domain/progression";
import { levelUpOutlook, personalRecord, repWin } from "@/lib/domain/wins";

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

describe("levelUpOutlook", () => {
  it("dos sesiones al máximo con la misma carga: la próxima sube", () => {
    expect(levelUpOutlook([log(50, [12, 12, 12]), log(50, [12, 12, 12])], 12, 50)).toBe("sube");
  });

  it("solo la última al máximo: a un paso", () => {
    expect(levelUpOutlook([log(50, [11, 10, 10]), log(50, [12, 12, 12])], 12, 50)).toBe("a_un_paso");
    expect(levelUpOutlook([log(50, [12, 12, 12])], 12, 50)).toBe("a_un_paso");
    // La anterior a otra carga no cuenta como primera.
    expect(levelUpOutlook([log(45, [12, 12, 12]), log(50, [12, 12, 12])], 12, 50)).toBe("a_un_paso");
  });

  it("sin todas las series al máximo, o con Molestia, nada", () => {
    expect(levelUpOutlook([log(50, [12, 12, 11])], 12, 50)).toBeNull();
    expect(levelUpOutlook([log(50, [12, 12, 12], { discomfort: true })], 12, 50)).toBeNull();
    expect(levelUpOutlook([log(50, [12, 12, 12], { discomfort: true }), log(50, [12, 12, 12])], 12, 50)).toBe("a_un_paso");
    expect(levelUpOutlook([], 12, 50)).toBeNull();
  });

  it("si el peso de trabajo no es el de esas sesiones (cambio a mano), no promete subir", () => {
    expect(levelUpOutlook([log(50, [12, 12, 12]), log(50, [12, 12, 12])], 12, 45)).toBe("a_un_paso");
  });
});

describe("personalRecord", () => {
  const set = (sessionId: string, weightKg: number, reps: number, status: "hecha" | "saltada" | "detenida" = "hecha") => ({
    sessionId,
    exerciseId: "press",
    weightKg,
    reps,
    status,
  });

  it("celebra más peso que nunca", () => {
    expect(personalRecord([set("a", 40, 10), set("b", 42.5, 8)], "press", "b")).toEqual({ weightKg: 42.5, reps: 8 });
  });

  it("a igual peso máximo, celebra más repeticiones", () => {
    expect(personalRecord([set("a", 40, 10), set("b", 40, 11), set("b", 35, 12)], "press", "b")).toEqual({ weightKg: 40, reps: 11 });
  });

  it("sin récord si no supera la mejor serie anterior", () => {
    expect(personalRecord([set("a", 45, 6), set("b", 40, 12)], "press", "b")).toBeNull();
    expect(personalRecord([set("a", 40, 10), set("b", 40, 10)], "press", "b")).toBeNull();
  });

  it("sin récord la primera vez", () => {
    expect(personalRecord([set("b", 40, 10)], "press", "b")).toBeNull();
  });

  it("ignora series saltadas, paradas y de otros ejercicios", () => {
    expect(personalRecord([set("a", 40, 10), set("b", 60, 0, "saltada"), set("b", 50, 0, "detenida")], "press", "b")).toBeNull();
    expect(personalRecord([{ ...set("a", 80, 10), exerciseId: "otro" }, set("a", 30, 10), set("b", 35, 8)], "press", "b")).toEqual({ weightKg: 35, reps: 8 });
  });

  it("con peso corporal cuentan las repeticiones", () => {
    expect(personalRecord([set("a", 0, 8), set("b", 0, 9)], "press", "b")).toEqual({ weightKg: 0, reps: 9 });
  });
});
