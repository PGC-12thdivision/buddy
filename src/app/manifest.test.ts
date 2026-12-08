import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "./manifest";

// Criterios de instalación de Chrome (https://web.dev/articles/install-criteria): nombre, start_url,
// display de app e iconos de 192 y 512. Y que cada icono exista de verdad con el tamaño que declara.
const m = manifest();

function pngSize(file: string) {
  const buf = fs.readFileSync(file);
  expect(buf.subarray(1, 4).toString("ascii")).toBe("PNG");
  return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
}

describe("manifiesto de la app", () => {
  it("cumple los campos que pide Chrome para ofrecer instalar", () => {
    expect(m.name || m.short_name).toBeTruthy();
    expect(m.start_url).toBe("/");
    expect(["standalone", "fullscreen", "minimal-ui"]).toContain(m.display);
    const sizes = (m.icons ?? []).filter((i) => i.purpose !== "maskable").map((i) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    expect(m.icons?.some((i) => i.purpose === "maskable")).toBe(true);
  });

  it("cada icono existe en public/ con el tamaño que declara", () => {
    for (const icon of m.icons ?? []) {
      expect(pngSize(path.join(process.cwd(), "public", icon.src))).toBe(icon.sizes);
    }
  });

  it("el icono de iPhone mide 180×180", () => {
    expect(pngSize(path.join(process.cwd(), "src/app/apple-icon.png"))).toBe("180x180");
  });

  it("usa los colores del marcador, igual que la barra del navegador", () => {
    expect(m.theme_color).toBe("#3d1a5e");
    expect(m.background_color).toBe("#3d1a5e");
  });
});
