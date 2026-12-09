import type { LoadReason } from "@/lib/domain/progression";
import { formatKg } from "@/lib/domain/session";

// «¿Por qué este peso?» (benchmark 09/12: Gravl y Fitbod explican la carga; el usuario de Buddy
// quiere fiarse sin leer teoría). Dos frases como mucho: qué pasó y qué hace falta para subir.
// Sin datos de salud: la Molestia se nombra sin zona.
export type LoadReasonInput = { reason: LoadReason; loadKg: number; levelUpFromKg: number | null; repMin: number; repMax: number; incrementKg: number };

export function loadReasonText({ reason, loadKg, levelUpFromKg, repMin, repMax, incrementKg }: LoadReasonInput): string {
  const kg = loadKg > 0 ? `${formatKg(loadKg)} kg` : "tu peso corporal";
  const rule = `Sube ${formatKg(incrementKg)} kg cuando hagas ${repMax} repeticiones en todas las series dos sesiones seguidas.`;
  switch (reason) {
    case "sube":
      return `Subes a ${kg}: hiciste ${repMax} en todas las series dos sesiones seguidas${levelUpFromKg !== null ? ` con ${formatKg(levelUpFromKg)} kg` : ""}. Empieza por ${repMin} repeticiones y ve sumando.`;
    case "baja":
      return `Bajamos a ${kg}: las dos últimas veces alguna serie se quedó por debajo de ${repMin}. Con menos peso vuelves a sumar repeticiones. ${rule}`;
    case "molestia":
      return `Seguimos con ${kg}: la última vez paraste por molestia y en ese caso nunca subimos. ${rule}`;
    case "primera":
      return `Es tu peso de trabajo, el que fijó la calibración: ${kg}. ${rule}`;
    case "mantiene":
      return `Mismo peso que la última vez: el progreso ahora son repeticiones. ${rule}`;
  }
}
