import { describe, expect, it } from "vitest";
import { incrementChoices, isAllowedIncrement } from "./increment";

describe("incremento por ejercicio", () => {
  it("acepta solo los saltos de la lista cerrada", () => {
    expect(isAllowedIncrement(2.5)).toBe(true);
    expect(isAllowedIncrement(1.25)).toBe(true);
    expect(isAllowedIncrement(0)).toBe(false);
    expect(isAllowedIncrement(3)).toBe(false);
    expect(isAllowedIncrement(-5)).toBe(false);
    expect(isAllowedIncrement(100)).toBe(false);
  });

  it("ofrece la lista ordenada e incluye el salto del equipo", () => {
    expect(incrementChoices(5)).toEqual([0.5, 1, 1.25, 2, 2.5, 4, 5, 10]);
    expect(incrementChoices(7.5)).toEqual([0.5, 1, 1.25, 2, 2.5, 4, 5, 7.5, 10]);
  });

  it("no ofrece nada para equipo sin carga", () => {
    expect(incrementChoices(0)).toEqual([]);
  });
});
