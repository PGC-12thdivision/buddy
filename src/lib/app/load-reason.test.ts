import { describe, expect, it } from "vitest";
import { loadReasonText } from "./load-reason";

const base = { loadKg: 42.5, levelUpFromKg: null, repMin: 8, repMax: 12, incrementKg: 2.5 };

describe("loadReasonText", () => {
  it("explica la regla de subida con el salto del ejercicio", () => {
    expect(loadReasonText({ ...base, reason: "mantiene" })).toBe(
      "Mismo peso que la última vez: el progreso ahora son repeticiones. Sube 2,5 kg cuando hagas 12 repeticiones en todas las series dos sesiones seguidas.",
    );
  });

  it("explica la subida con el peso anterior", () => {
    expect(loadReasonText({ ...base, reason: "sube", levelUpFromKg: 40 })).toContain("con 40 kg");
  });

  it("explica la bajada y la Molestia sin nombrar zonas", () => {
    expect(loadReasonText({ ...base, reason: "baja" })).toContain("por debajo de 8");
    expect(loadReasonText({ ...base, reason: "molestia" })).toContain("nunca subimos");
  });

  it("con peso corporal no habla de 0 kg", () => {
    expect(loadReasonText({ ...base, loadKg: 0, reason: "molestia" })).toContain("Seguimos con tu peso corporal");
  });

  it("recién calibrado", () => {
    expect(loadReasonText({ ...base, reason: "primera" })).toContain("el que fijó la calibración: 42,5 kg");
  });
});
