import { z } from "zod";

// Panel de uso (beta cerrada): forma de la respuesta de public.admin_usage_summary. Solo cifras de
// uso agregadas; ningún dato de salud, email ni user_id (migración 20261208120000_panel_de_uso.sql).

const count = z.number().int().nonnegative();

export const usageSchema = z.object({
  generado: z.string(),
  cuentas: z.object({ total: count, con_plan: count, con_sesion_terminada: count }),
  semanas: z.array(z.object({ semana: z.string(), activos: count, activos_2_o_mas: count, sesiones: count, series: count })),
  personas: z.array(z.object({ persona: z.string(), alta: z.string(), sesiones_por_semana: z.array(count) })),
  embudo: z.record(z.string(), count),
  ia_30_dias: z.array(z.object({ tipo: z.string(), resultado: z.string(), llamadas: count, coste_usd: z.number().nonnegative() })),
  correo_30_dias: z.object({ enviados: count, fallidos: count }),
});

export type Usage = z.infer<typeof usageSchema>;

export const USAGE_WEEKS = 6;

// Coste total de IA de los últimos 30 días, en dólares, con 2 decimales.
export const totalAiCost = (usage: Usage) => Math.round(usage.ia_30_dias.reduce((sum, row) => sum + row.coste_usd, 0) * 100) / 100;
