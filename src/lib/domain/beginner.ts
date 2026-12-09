import type { Experience } from "./types";

// Peso corporal para principiantes (D77, decisión de Pablo del 09/12/2026): con «nunca he entrenado»,
// el plan no usa la barra de dominadas ni las paralelas. Dominadas y fondos con 0 kg de lastre no se
// pueden aligerar, y quien aún no hace ninguna se quedaba atascado. Se aplica al generar y al
// refiltrar el plan, como si ese equipo no estuviera; el perfil del gimnasio no cambia.
export const BEGINNER_EXCLUDED_EQUIPMENT: readonly string[] = ["barra_dominadas", "paralelas"];

export function equipmentForExperience(equipmentIds: readonly string[], experience: Experience | string | null | undefined): string[] {
  if (experience !== "nunca") return [...equipmentIds];
  return equipmentIds.filter((id) => !BEGINNER_EXCLUDED_EQUIPMENT.includes(id));
}
