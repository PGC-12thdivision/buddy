import { describe, expect, it } from "vitest";
import { totalAiCost, usageSchema } from "./usage";

const sample = {
  generado: "2026-12-08T12:00:00Z",
  cuentas: { total: 2, con_plan: 1, con_sesion_terminada: 2 },
  semanas: [{ semana: "2026-12-07", activos: 1, activos_2_o_mas: 0, sesiones: 1, series: 12 }],
  personas: [{ persona: "P1", alta: "2026-12-08", sesiones_por_semana: [1, 0] }],
  embudo: { registro: 2, plan_generado: 1 },
  ia_30_dias: [
    { tipo: "plan", resultado: "ok", llamadas: 2, coste_usd: 0.0123 },
    { tipo: "checkin", resultado: "ok", llamadas: 1, coste_usd: 0.004 },
  ],
  correo_30_dias: { enviados: 0, fallidos: 3 },
};

describe("panel de uso", () => {
  it("acepta la respuesta de la función", () => {
    expect(usageSchema.safeParse(sample).success).toBe(true);
  });

  it("rechaza campos que no son cifras (por ejemplo, un email colado)", () => {
    const bad = { ...sample, personas: [{ persona: "P1", alta: "2026-12-08", sesiones_por_semana: ["a@b.c"] }] };
    expect(usageSchema.safeParse(bad).success).toBe(false);
  });

  it("no deja pasar campos fuera del esquema", () => {
    const extra = usageSchema.parse({ ...sample, limitaciones: ["rodilla"] });
    expect(JSON.stringify(extra)).not.toContain("rodilla");
  });

  it("suma el coste de IA", () => {
    expect(totalAiCost(usageSchema.parse(sample))).toBe(0.02);
  });
});
