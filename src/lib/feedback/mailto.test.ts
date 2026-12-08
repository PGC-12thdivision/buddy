import { describe, expect, it } from "vitest";
import { contactEmail, problemMailto } from "./mailto";

describe("contactEmail", () => {
  it("lee el email de contacto y descarta uno vacío o no válido", () => {
    expect(contactEmail({ LEGAL_CONTACT_EMAIL: " hola@ejemplo.com " })).toBe("hola@ejemplo.com");
    expect(contactEmail({})).toBeNull();
    expect(contactEmail({ LEGAL_CONTACT_EMAIL: "nada" })).toBeNull();
  });
});

describe("problemMailto", () => {
  const url = problemMailto("hola@ejemplo.com", {
    screen: "/sesion/123?x=1#y",
    version: "abcdef1234567890",
    device: "Mozilla/5.0 (iPhone)",
  });
  const body = decodeURIComponent(new URL(url).searchParams.get("body") ?? "");

  it("va al email de contacto con asunto", () => {
    expect(url.startsWith("mailto:hola@ejemplo.com?subject=")).toBe(true);
  });

  it("solo añade pantalla sin parámetros, versión corta y navegador", () => {
    expect(body).toContain("Pantalla: /sesion/123\n");
    expect(body).not.toContain("x=1");
    expect(body).toContain("Versión: abcdef123456\n");
    expect(body).toContain("Navegador: Mozilla/5.0 (iPhone)");
  });

  it("pide no incluir datos de salud", () => {
    expect(body).toContain("no incluyas datos de salud");
  });
});
