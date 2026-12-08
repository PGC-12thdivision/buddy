import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppScreen } from "@/components/app/screen";
import { Note } from "@/components/wizard/ui";

export const metadata: Metadata = { title: "Instalar en el móvil · BUDDY" };

// Ajustes, Instalar en el móvil: ayuda para añadir BUDDY a la pantalla de inicio en iPhone y Android.
// Se llega desde Ajustes, sin avisos ni ventanas que salten solas. Solo texto: no detecta el
// dispositivo ni guarda nada. Con la app ya instalada (display-mode: standalone), en lugar de los
// pasos sale la confirmación. Pasos comprobados el 08/12/2026 contra la guía de MacRumors para
// Safari en iOS 26 y los criterios de instalación de Chrome (web.dev/articles/install-criteria).

function Steps({ id, title, steps }: { id: string; title: string; steps: ReactNode[] }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="wz-rule-title">
        {title}
      </h2>
      <ol className="m-0 list-none p-0">
        {steps.map((step, i) => (
          <li key={i} className="wz-num-row py-2">
            <span className="wz-num" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0 text-[15px]">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function AjustesInstalar() {
  return (
    <AppScreen kicker="Ajustes" title="BUDDY en tu pantalla de inicio" subtitle="Un toque y entras, a pantalla completa, como una app más.">
      <div className="solo-instalada">
        <Note tone="ok">Ya tienes BUDDY instalada en este dispositivo.</Note>
      </div>
      <div className="solo-navegador">
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
          <Steps
            id="instalar-iphone"
            title="iPhone, con Safari"
            steps={[
              "Abre BUDDY en Safari.",
              <>
                Toca <b>Compartir</b>. En iOS 26 está dentro del botón de los tres puntos, junto a la barra de direcciones.
              </>,
              <>
                Baja y toca <b>Añadir a pantalla de inicio</b>.
              </>,
              <>
                Si ves la opción <b>Abrir como app web</b>, déjala activada. Toca <b>Añadir</b>.
              </>,
            ]}
          />
          <Steps
            id="instalar-android"
            title="Android, con Chrome"
            steps={[
              "Abre BUDDY en Chrome.",
              <>
                Toca el menú <b>⋮</b>, arriba a la derecha.
              </>,
              <>
                Toca <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.
              </>,
              <>
                Confirma con <b>Instalar</b>.
              </>,
            ]}
          />
        </div>
      </div>
      <Note>
        Es la misma BUDDY de la web, con tu misma cuenta. Necesita conexión: sin internet no abre.
      </Note>
    </AppScreen>
  );
}
