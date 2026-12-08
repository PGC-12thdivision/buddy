import { describe, expect, it } from "vitest";
import { isInvited, parseInvites } from "./invites";

describe("parseInvites", () => {
  it("sin variable, la beta cerrada está desactivada", () => {
    expect(parseInvites({})).toBeNull();
    expect(parseInvites({ BETA_INVITES: "" })).toBeNull();
    expect(parseInvites({ BETA_INVITES: " , ," })).toBeNull();
  });

  it("separa por comas, quita espacios y pasa a minúsculas", () => {
    const invites = parseInvites({ BETA_INVITES: " Ana@Ejemplo.com, luis@ejemplo.com ,," });
    expect(invites).not.toBeNull();
    expect([...invites!]).toEqual(["ana@ejemplo.com", "luis@ejemplo.com"]);
  });
});

describe("isInvited", () => {
  const invites = parseInvites({ BETA_INVITES: "ana@ejemplo.com" })!;
  it("acepta el email invitado sin importar mayúsculas ni espacios", () => {
    expect(isInvited(invites, "  ANA@ejemplo.com ")).toBe(true);
  });
  it("rechaza cualquier otro", () => {
    expect(isInvited(invites, "otra@ejemplo.com")).toBe(false);
    expect(isInvited(invites, "ana@ejemplo.com.evil")).toBe(false);
  });
});
