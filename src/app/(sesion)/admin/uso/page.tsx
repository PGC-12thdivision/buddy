import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AppScreen } from "@/components/app/screen";
import { Note } from "@/components/wizard/ui";
import { totalAiCost, USAGE_WEEKS, usageSchema } from "@/lib/admin/usage";
import { logError } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sessionUserId } from "@/lib/wizard/account";

export const metadata: Metadata = { title: "Panel de uso · BUDDY", robots: { index: false, follow: false } };

// Panel de uso para el admin (beta cerrada). Solo quien tiene role = 'admin' en account_status
// (lo lee con su propia sesión, sujeta a RLS); al resto, 404. Las cifras salen agregadas de la base
// de datos: ningún dato de salud, email ni user_id llega a esta página.

const DAY = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "Europe/Madrid" });
const day = (iso: string) => DAY.format(new Date(`${iso}T12:00:00Z`));

export default async function PanelDeUso() {
  const supabase = await createClient();
  const userId = await sessionUserId(supabase);
  if (!userId) redirect("/entrar");
  const { data: me } = await supabase.from("account_status").select("role").eq("user_id", userId).maybeSingle();
  if (me?.role !== "admin") notFound();

  const { data, error } = await createAdminClient().rpc("admin_usage_summary", { p_weeks: USAGE_WEEKS });
  if (error) logError("panel_uso", error);
  const parsed = usageSchema.safeParse(data);
  if (!parsed.success) {
    return (
      <AppScreen title="Panel de uso" sober>
        <Note tone="warn" role="status">
          No hay datos del panel. Si es la primera vez, falta aplicar la migración del panel de uso en esta base de datos.
        </Note>
      </AppScreen>
    );
  }
  const usage = parsed.data;
  const weeks = usage.semanas;

  return (
    <AppScreen
      kicker="Solo admin"
      title="Panel de uso"
      subtitle={`Actualizado: ${new Date(usage.generado).toLocaleString("es-ES", { timeZone: "Europe/Madrid" })}. Sin datos de salud.`}
      heroes={[
        { label: "Cuentas", value: String(usage.cuentas.total) },
        { label: "Con plan", value: String(usage.cuentas.con_plan) },
      ]}
    >
      <section aria-labelledby="uso-semanas" className="flex flex-col gap-2">
        <h2 id="uso-semanas" className="wz-rule-title m-0">
          Semanas
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr className="text-left">
                <th scope="col">Semana del</th>
                <th scope="col">Activos</th>
                <th scope="col">2+ sesiones</th>
                <th scope="col">Sesiones</th>
                <th scope="col">Series</th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.semana} className="border-t border-muted-foreground">
                  <th scope="row" className="py-1 text-left font-bold">
                    {day(w.semana)}
                  </th>
                  <td>{w.activos}</td>
                  <td>{w.activos_2_o_mas}</td>
                  <td>{w.sesiones}</td>
                  <td>{w.series}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="uso-personas" className="flex flex-col gap-2">
        <h2 id="uso-personas" className="wz-rule-title m-0">
          Sesiones por persona y semana
        </h2>
        <p className="wz-help m-0">Personas numeradas por orden de alta, sin nombre ni email. La primera columna es esta semana.</p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr className="text-left">
                <th scope="col">Persona</th>
                <th scope="col">Alta</th>
                {weeks.map((w) => (
                  <th key={w.semana} scope="col">
                    {day(w.semana)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {usage.personas.map((p) => (
                <tr key={p.persona} className="border-t border-muted-foreground">
                  <th scope="row" className="py-1 text-left font-bold">
                    {p.persona}
                  </th>
                  <td>{day(p.alta)}</td>
                  {p.sesiones_por_semana.map((n, i) => (
                    <td key={weeks[i]?.semana ?? i}>{n}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="uso-hitos" className="flex flex-col gap-1">
        <h2 id="uso-hitos" className="wz-rule-title m-0">
          Hitos y servicios
        </h2>
        <p className="m-0">{`Registradas: ${usage.embudo.registro ?? 0}. Con plan generado: ${usage.embudo.plan_generado ?? 0}. Con check-in: ${usage.embudo.checkin_hecho ?? 0}. Con alguna sesión terminada: ${usage.cuentas.con_sesion_terminada}.`}</p>
        <p className="m-0">{`IA, últimos 30 días: ${usage.ia_30_dias.reduce((n, r) => n + r.llamadas, 0)} llamadas, ${totalAiCost(usage)} $ aproximados.`}</p>
        {usage.ia_30_dias.some((r) => r.resultado !== "ok" && r.resultado !== "pending") ? (
          <p className="m-0">
            {`Llamadas de IA fallidas: ${usage.ia_30_dias
              .filter((r) => r.resultado !== "ok" && r.resultado !== "pending")
              .map((r) => `${r.tipo} (${r.resultado}): ${r.llamadas}`)
              .join(", ")}.`}
          </p>
        ) : null}
        <p className="m-0">{`Correos, últimos 30 días: ${usage.correo_30_dias.enviados} enviados y ${usage.correo_30_dias.fallidos} fallidos.`}</p>
      </section>
    </AppScreen>
  );
}
