import { describe, expect, it } from "vitest";
import { equipmentForExperience } from "./beginner";

describe("equipmentForExperience (D77)", () => {
  const gym = ["prensa_piernas", "barra_dominadas", "paralelas", "polea_alta"];

  it("con «nunca he entrenado» quita la barra de dominadas y las paralelas", () => {
    expect(equipmentForExperience(gym, "nunca")).toEqual(["prensa_piernas", "polea_alta"]);
  });

  it("con cualquier otra experiencia, o sin dato, deja el equipo como está", () => {
    for (const experience of ["menos_6_meses", "6_meses_2_anos", "mas_2_anos", null, undefined]) {
      expect(equipmentForExperience(gym, experience)).toEqual(gym);
    }
  });
});
