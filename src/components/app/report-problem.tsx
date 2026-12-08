"use client";

import { usePathname } from "next/navigation";
import { problemMailto } from "@/lib/feedback/mailto";

// Enlace «Contar un problema»: prepara un correo con la pantalla, la versión y el navegador. No
// envía ni guarda nada desde BUDDY. El navegador se añade al pulsar (solo existe en el cliente).
export function ReportProblem({ email, version, className = "wz-link" }: { email: string; version: string; className?: string }) {
  const pathname = usePathname();
  return (
    <a
      href={problemMailto(email, { screen: pathname, version, device: "" })}
      onClick={(event) => {
        event.currentTarget.href = problemMailto(email, { screen: pathname, version, device: navigator.userAgent });
      }}
      className={className}
    >
      Contar un problema
    </a>
  );
}
