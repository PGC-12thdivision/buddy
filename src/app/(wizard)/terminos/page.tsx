import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WizardScreen } from "@/components/wizard/ui";
import { requireResponsible } from "@/lib/legal/responsible";

export const metadata: Metadata = { title: "Términos y aviso médico · BUDDY" };

// Términos de uso, aviso médico y resumen de privacidad (guardarraíl 1: el disclaimer aparece
// también "en los términos"). Página pública: se enlaza desde la bienvenida, el registro y Ajustes.
const UPDATED = "8 de diciembre de 2026";

// El responsable sale de variables de servidor (LEGAL_RESPONSIBLE_NAME, LEGAL_CONTACT_EMAIL): ningún
// dato personal en el repo. En producción, si faltan, la página falla en vez de publicar uno vacío.
const PENDING = "pendiente de configurar";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="wz-rule-title m-0">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Terminos() {
  const responsible = requireResponsible(process.env);
  const contact = responsible ? (
    <a href={`mailto:${responsible.email}`} className="font-bold underline">
      {responsible.email}
    </a>
  ) : (
    <span>{PENDING}</span>
  );
  return (
    <WizardScreen sober backHref="/" title="Términos y aviso médico" subtitle={`Última actualización: ${UPDATED}.`}>
      <div className="flex flex-col gap-6 pb-6 text-[15px] leading-relaxed [&_li]:ml-5 [&_li]:list-disc [&_p]:m-0">
        <Section id="t-medico" title="1. Aviso médico">
          <p>
            <b>BUDDY no es consejo médico ni sustituye a un médico, fisioterapeuta o entrenador certificado.</b> Los
            planes, las cargas sugeridas y los mensajes del coach son orientativos y se basan solo en lo que tú
            respondes.
          </p>
          <ul>
            <li>Antes de empezar un programa de fuerza, consulta con un profesional sanitario si tienes una lesión, una enfermedad, estás embarazada, tomas medicación o tienes cualquier duda sobre tu salud.</li>
            <li>Si sientes dolor, mareo, falta de aire o cualquier síntoma anómalo, para de inmediato. En la sesión, marca “Molestia”: BUDDY detiene ese ejercicio hoy y no sube la carga.</li>
            <li>Las preguntas de seguridad del principio no son un diagnóstico. Si alguna respuesta indica riesgo, BUDDY no genera el plan y te recomienda consultar antes con un profesional.</li>
            <li>Tú respondes de la veracidad de tus respuestas y de usar una técnica y unas cargas adecuadas. Entrenas bajo tu propia responsabilidad.</li>
          </ul>
        </Section>

        <Section id="t-servicio" title="2. Qué es BUDDY">
          <p>
            BUDDY es una aplicación web para planificar y registrar entrenamientos de fuerza en el gimnasio. Ahora está
            en <b>beta cerrada</b>, solo para personas invitadas y gratis: puede tener errores, cambiar o dejar de estar
            disponible sin previo aviso.
          </p>
          <p>
            La inteligencia artificial solo elige ejercicios de un catálogo cerrado y ajusta el volumen dentro de unos
            topes fijos. <b>Nunca decide los pesos</b>: los calculan reglas fijas a partir de lo que registras.
          </p>
        </Section>

        <Section id="t-cuenta" title="3. Tu cuenta">
          <ul>
            <li>Debes tener 18 años o más.</li>
            <li>La cuenta es personal. Cuida tu contraseña y no la compartas.</li>
            <li>Puedes borrar tu cuenta cuando quieras desde Ajustes → Cuenta y privacidad. Se borran tus datos y, si tienes una suscripción, se cancela antes.</li>
            <li>No uses BUDDY para fines ilegales ni intentes acceder a datos de otras personas o alterar el servicio.</li>
          </ul>
        </Section>

        <Section id="t-premium" title="4. Premium, prueba y pagos">
          <ul>
            <li>El plan, el registro de sesiones y la carga sugerida de cada día son gratis.</li>
            <li>Las funciones con IA (como el coach que explica tu semana) son premium. <b>Durante la beta cerrada no se cobra nada:</b> premium está abierto y el pago no se ofrece.</li>
            <li>Fuera de la beta, al crear la cuenta tienes 14 días de prueba sin tarjeta, y los pagos se gestionan con Stripe.</li>
            <li>Puedes cancelar la suscripción en cualquier momento desde Ajustes → Gestionar. Sigues con premium hasta el final del periodo ya pagado, y Ajustes te dice hasta qué día.</li>
          </ul>
        </Section>

        <Section id="t-datos" title="5. Tus datos y tu salud">
          <p>
            Son datos de salud tus limitaciones, el resultado de las preguntas de seguridad (no las respuestas, que no se
            guardan), las marcas de “Molestia” de tus sesiones y, si usas el coach, cómo te has sentido y tu fatiga de la
            semana. Solo los guardamos si das tu consentimiento explícito, y puedes retirarlo en Ajustes: entonces
            borramos tus datos de salud y tu plan se pausa hasta que vuelvas a darlo.
          </p>
          <ul>
            <li>Pedimos el mínimo: no te pedimos peso, altura ni sexo.</li>
            <li>
              Base legal: tu consentimiento explícito para los datos de salud (art. 9.2.a del RGPD) y la prestación del
              servicio que pides para el resto (cuenta, plan y registro de sesiones, art. 6.1.b).
            </li>
            <li>Usamos tus datos solo para crear tu plan, calcular tus cargas y mostrarte tu progreso. No los vendemos ni los usamos para publicidad.</li>
            <li>
              A la IA (Anthropic) no le enviamos tus limitaciones, ni tus molestias, ni nada de las preguntas de
              seguridad: tu plan se ajusta a tus limitaciones después, aquí. Si usas el coach semanal, sí le enviamos tus
              dos respuestas de esa semana (sensación y fatiga, del 1 al 5) junto con tu plan, para que explique el ajuste.
            </li>
            <li>Ningún dato de salud aparece en registros técnicos ni de analítica.</li>
            <li>
              Proveedores que tratan datos por cuenta de BUDDY: Supabase (base de datos y cuentas, servidores en la UE),
              Vercel (alojamiento, servidores en la UE), Anthropic (IA, EE. UU.), Resend (emails, EE. UU.) y Stripe
              (pagos, solo fuera de la beta). Las empresas con sede fuera de la UE pueden tratar datos fuera de ella, con
              las garantías que exige el RGPD (cláusulas contractuales tipo de la Comisión Europea o el Marco de
              Privacidad de Datos UE-EE. UU., según el proveedor).
            </li>
            <li>Conservamos tus datos mientras tengas cuenta. Al borrarla, se eliminan; si alguna vez pagaste, Stripe conserva los datos de pago que le exija la ley.</li>
            <li>
              Tienes derecho a acceder, rectificar, borrar y llevarte tus datos, a limitar u oponerte a su uso, a retirar
              tu consentimiento en cualquier momento y a reclamar ante la Agencia Española de Protección de Datos
              (aepd.es). Para ejercerlos, escribe a {contact}.
            </li>
          </ul>
        </Section>

        <Section id="t-responsabilidad" title="6. Responsabilidad">
          <p>
            BUDDY se ofrece “tal cual”, sin garantía de resultados ni de disponibilidad continua. En la medida en que lo
            permita la ley, no respondemos de lesiones o daños derivados de entrenar con las sugerencias de la app ni de
            interrupciones del servicio. Nada de esto limita los derechos que te reconoce la normativa de consumidores.
          </p>
        </Section>

        <Section id="t-responsable" title="7. Responsable y contacto">
          <p>
            Responsable de BUDDY y del tratamiento de tus datos: <b>{responsible?.name ?? PENDING}</b>. Para cualquier
            duda, solicitud o reclamación, escribe a {contact}.
          </p>
        </Section>

        <Section id="t-cambios" title="8. Cambios y ley aplicable">
          <p>
            Podemos actualizar estos términos. Si el cambio es importante, te avisaremos en la app. Se rigen por la ley
            española.
          </p>
        </Section>
      </div>
    </WizardScreen>
  );
}
