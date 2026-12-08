import { describe, expect, it } from "vitest";
import { parseResponsible, requireResponsible } from "./responsible";

const ok = { LEGAL_RESPONSIBLE_NAME: " Nombre Apellido ", LEGAL_CONTACT_EMAIL: " contacto@ejemplo.com " };

describe("responsable legal", () => {
  it("lee nombre y email de las variables, sin espacios", () => {
    expect(parseResponsible(ok)).toEqual({ name: "Nombre Apellido", email: "contacto@ejemplo.com" });
  });

  it("sin nombre, sin email o con un email no válido, no hay responsable", () => {
    expect(parseResponsible({})).toBeNull();
    expect(parseResponsible({ LEGAL_RESPONSIBLE_NAME: "Nombre" })).toBeNull();
    expect(parseResponsible({ ...ok, LEGAL_CONTACT_EMAIL: "no-es-un-email" })).toBeNull();
  });

  it("en producción falla si falta, y el error nombra las variables, no valores", () => {
    expect(() => requireResponsible({ VERCEL_ENV: "production" })).toThrow(/LEGAL_RESPONSIBLE_NAME/);
    expect(requireResponsible({ ...ok, VERCEL_ENV: "production" })).toEqual({ name: "Nombre Apellido", email: "contacto@ejemplo.com" });
  });

  it("fuera de producción, sin variables se muestra como pendiente", () => {
    expect(requireResponsible({ VERCEL_ENV: "preview" })).toBeNull();
    expect(requireResponsible({})).toBeNull();
  });
});
