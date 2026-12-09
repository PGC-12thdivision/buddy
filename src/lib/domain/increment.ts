// Incremento por ejercicio (PRD §10: "salto real de la máquina, por defecto según tipo de equipo,
// editable por el usuario"). Lista cerrada de saltos: cubre placas de 1,25 a 10 kg, mancuernas de
// 1 en 1 o de 2 en 2 y máquinas con medio paso. El servidor solo acepta estos valores.
export const INCREMENT_OPTIONS = [0.5, 1, 1.25, 2, 2.5, 4, 5, 10] as const;

export function isAllowedIncrement(kg: number): boolean {
  return (INCREMENT_OPTIONS as readonly number[]).includes(kg);
}

// Opciones que se ofrecen para un ejercicio: la lista cerrada más el salto por defecto del equipo,
// ordenadas. Un equipo sin carga (incremento 0) no se edita.
export function incrementChoices(defaultKg: number): number[] {
  if (defaultKg <= 0) return [];
  const all = new Set<number>([...INCREMENT_OPTIONS, defaultKg]);
  return [...all].sort((a, b) => a - b);
}
