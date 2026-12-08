import { describe, expect, it } from "vitest";
import { isPremium } from "./premium";
import { isBetaOpen, parseBetaUntil, trialEndWithBeta } from "./beta";

describe("parseBetaUntil", () => {
  it("sin variable o mal escrita, no hay beta", () => {
    expect(parseBetaUntil({})).toBeNull();
    expect(parseBetaUntil({ BETA_PREMIUM_UNTIL: "" })).toBeNull();
    expect(parseBetaUntil({ BETA_PREMIUM_UNTIL: "15/01/2027" })).toBeNull();
    expect(parseBetaUntil({ BETA_PREMIUM_UNTIL: "2027-13-45" })).toBeNull();
    expect(parseBetaUntil({ BETA_PREMIUM_UNTIL: "2027-02-30" })).toBeNull();
  });

  it("incluye el día entero en hora de Madrid", () => {
    expect(parseBetaUntil({ BETA_PREMIUM_UNTIL: "2027-01-15" })?.toISOString()).toBe("2027-01-15T22:59:59.000Z");
  });
});

describe("beta y premium", () => {
  const until = parseBetaUntil({ BETA_PREMIUM_UNTIL: "2027-01-15" });
  const trialEnd = new Date("2026-12-22T10:00:00Z");

  it("durante la beta es premium aunque la prueba haya terminado y no pague", () => {
    const now = new Date("2027-01-10T10:00:00Z");
    expect(isBetaOpen(now, until)).toBe(true);
    expect(isPremium(now, trialEndWithBeta(trialEnd, until), null)).toBe(true);
  });

  it("al acabar la beta vuelve a mandar la prueba normal", () => {
    const now = new Date("2027-01-16T10:00:00Z");
    expect(isBetaOpen(now, until)).toBe(false);
    expect(isPremium(now, trialEndWithBeta(trialEnd, until), null)).toBe(false);
  });

  it("no acorta una prueba más larga que la beta", () => {
    const later = new Date("2027-02-01T00:00:00Z");
    expect(trialEndWithBeta(later, until)).toBe(later);
  });

  it("sin beta, el reloj es el de siempre", () => {
    expect(trialEndWithBeta(trialEnd, null)).toBe(trialEnd);
    expect(isBetaOpen(new Date(), null)).toBe(false);
  });
});
