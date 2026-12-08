import type { MetadataRoute } from "next";

// Instalar BUDDY en el móvil (Android y escritorio leen este manifiesto; iPhone usa apple-icon.png y
// appleWebApp del layout). Sin service worker ni modo sin conexión: la PWA completa es fase 2 (PRD §4,
// D16). Colores de DESIGN.md §2: el morado del marcador para la barra y la pantalla de arranque.
// Los iconos salen de scripts/iconos/generar.mjs.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "BUDDY",
    short_name: "BUDDY",
    description: "Tu plan de gimnasio, hecho para ti y para tu gimnasio, con el peso que toca cada día.",
    lang: "es",
    dir: "ltr",
    // La bienvenida ya lleva a quien tiene sesión a su pantalla (Hoy o el paso del wizard que le falte).
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#3d1a5e",
    theme_color: "#3d1a5e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
