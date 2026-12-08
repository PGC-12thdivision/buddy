// Genera los iconos de app de BUDDY (instalar en el móvil) a partir de la identidad de DESIGN.md:
// marcador morado (#3D1A5E) con trama de puntos limón, la "B" del logotipo provisional (Archivo 900
// cursiva al 125 %, limón con sombra dura magenta, DESIGN.md §10) y la franja limón, magenta y
// turquesa (§2). Uso, desde la raíz del repo:
//   node scripts/iconos/generar.mjs
// Escribe src/app/apple-icon.png (180, iPhone) y public/icons/icon-192.png, icon-512.png y
// maskable-512.png (Android). El maskable deja el dibujo dentro de la zona segura (círculo del 80 %)
// para que Android pueda recortarlo en círculo o en squircle sin comerse la letra.
// Necesita Playwright (el mismo que usa scripts/e2e) y red para descargar Archivo de Google Fonts
// solo durante la generación; la app no hace ninguna llamada nueva.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../..");
const pw =
  process.env.PLAYWRIGHT_CORE ??
  path.join(process.env.APPDATA ?? "", "npm/node_modules/@playwright/cli/node_modules/playwright-core/index.mjs");

const ICONS = [
  { out: "src/app/apple-icon.png", size: 180, maskable: false },
  { out: "public/icons/icon-192.png", size: 192, maskable: false },
  { out: "public/icons/icon-512.png", size: 512, maskable: false },
  { out: "public/icons/maskable-512.png", size: 512, maskable: true },
];

// Todo en unidades relativas al lado (--s) para que el mismo dibujo valga para 180 y 512.
// En el maskable la letra se encoge al 78 % y queda dentro del círculo seguro de Android.
function html({ size, maskable }) {
  const scale = maskable ? 0.78 : 1;
  return `<!doctype html><html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@1,125,900&display=block">
<style>
  html, body { margin: 0; }
  #icon {
    --s: ${size}px;
    position: relative; width: var(--s); height: var(--s); overflow: hidden;
    background: #3d1a5e;
  }
  /* Trama del marcador (globals.css, .wz-band::before), más densa para que se vea en pequeño. */
  #icon::before {
    content: ""; position: absolute; inset: 0;
    background: radial-gradient(circle, rgb(255 224 58 / 0.26) calc(var(--s) * 0.008), transparent calc(var(--s) * 0.011)) 0 0 / calc(var(--s) * 0.05) calc(var(--s) * 0.05);
    mask: linear-gradient(115deg, transparent 30%, #000 100%);
  }
  #art { position: absolute; inset: 0; transform: scale(${scale}); }
  #b {
    position: absolute; left: 0; right: 0; top: 4%;
    margin: 0; text-align: center;
    font-family: "Archivo"; font-weight: 900; font-style: italic; font-stretch: 125%;
    font-size: calc(var(--s) * 0.74); line-height: 1;
    color: #ffe03a;
    text-shadow: calc(var(--s) * 0.035) calc(var(--s) * 0.035) 0 #ff5fa2;
    /* La cursiva se va a la derecha: se compensa para que el bloque quede centrado a la vista. */
    transform: translateX(-3%);
  }
  #franja {
    /* La franja siempre va de borde a borde; en el maskable, más arriba para quedar en la zona segura. */
    position: absolute; left: 0; right: 0; bottom: ${maskable ? "22%" : "13%"};
    height: calc(var(--s) * ${maskable ? 0.055 : 0.07});
    background: linear-gradient(90deg, #ffe03a 0 33.34%, #ff5fa2 33.34% 66.67%, #2ed3c1 66.67% 100%);
  }
</style></head><body>
<div id="icon"><div id="art"><p id="b">B</p></div><div id="franja"></div></div>
</body></html>`;
}

const { chromium } = await import(pathToFileURL(pw).href);
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const icon of ICONS) {
  await page.setViewportSize({ width: icon.size, height: icon.size });
  await page.setContent(html(icon), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => document.fonts.check('900 italic 100px "Archivo"'));
  if (!loaded) throw new Error("No se ha cargado Archivo: sin ella el icono saldría con otra letra");
  const file = path.join(root, icon.out);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.locator("#icon").screenshot({ path: file });
  console.log(`${icon.out} (${icon.size}×${icon.size})`);
}
await browser.close();
