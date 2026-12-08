-- Panel de uso para el admin (beta cerrada). Solo cifras de uso agregadas: ningún dato de salud
-- (ni limitaciones, ni cribado, ni molestias, ni series detenidas, ni check-ins con sus escalas,
-- ni los contadores diarios de private.daily_counters), ningún email ni user_id en la salida.
-- Las personas salen con un número de orden de alta (P1, P2…), sin fecha, solo para ver la retención.
-- Con tan pocas personas no se dan cifras de "con plan" ni de planes generados: la diferencia con
-- las altas incluiría a quien no pasó el cribado.
-- Lógica en private; envoltorio en public solo para service_role (KTD16). El servidor comprueba
-- antes que quien pide el panel tiene role = 'admin'.

create function private.admin_usage_summary(p_weeks integer default 6)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with params as (
    select
      least(greatest(coalesce(p_weeks, 6), 1), 26) as weeks,
      date_trunc('week', (now() at time zone 'Europe/Madrid'))::date as this_week
  ),
  weeks as (
    select (p.this_week - (n * 7))::date as week_start
    from params p, generate_series(0, (select weeks from params) - 1) as n
  ),
  people as (
    select a.user_id, row_number() over (order by a.created_at, a.user_id) as n
    from public.account_status a
  ),
  ended as (
    select ws.user_id, date_trunc('week', (ws.ended_at at time zone 'Europe/Madrid'))::date as week_start
    from public.workout_sessions ws
    where ws.ended_at is not null
  ),
  done_sets as (
    select sl.user_id, date_trunc('week', (sl.created_at at time zone 'Europe/Madrid'))::date as week_start
    from public.set_logs sl
    where sl.status = 'hecha'
  )
  select jsonb_build_object(
    'generado', now(),
    'cuentas', jsonb_build_object(
      'total', (select count(*) from public.account_status),
      'con_sesion_terminada', (select count(distinct user_id) from ended)
    ),
    'semanas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'semana', w.week_start,
        'activos', (select count(distinct e.user_id) from ended e where e.week_start = w.week_start),
        'activos_2_o_mas', (
          select count(*) from (
            select e.user_id from ended e where e.week_start = w.week_start group by e.user_id having count(*) >= 2
          ) x
        ),
        'sesiones', (select count(*) from ended e where e.week_start = w.week_start),
        'series', (select count(*) from done_sets d where d.week_start = w.week_start)
      ) order by w.week_start desc)
      from weeks w
    ), '[]'::jsonb),
    'personas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'persona', 'P' || p.n,
        'sesiones_por_semana', (
          select coalesce(jsonb_agg(
            (select count(*) from ended e where e.user_id = p.user_id and e.week_start = w.week_start)
            order by w.week_start desc), '[]'::jsonb)
          from weeks w
        )
      ) order by p.n)
      from people p
    ), '[]'::jsonb),
    'embudo', coalesce((
      -- Solo hitos posteriores a tener plan, sin pasos del wizard: con pocas personas, cualquier
      -- diferencia entre el alta y el plan dejaría deducir quién no pasó el cribado.
      select jsonb_object_agg(x.name, x.personas)
      from (
        select ev.name, count(distinct ev.user_id) as personas
        from public.events ev
        where ev.name = 'checkin_hecho'
        group by ev.name
      ) x
    ), '{}'::jsonb),
    'ia_30_dias', coalesce((
      -- Por resultado, sin separar por tipo: las llamadas de plan solo existen tras pasar el cribado.
      select jsonb_agg(jsonb_build_object('resultado', x.outcome, 'llamadas', x.calls, 'coste_usd', x.cost) order by x.outcome)
      from (
        select outcome, count(*) as calls, round(coalesce(sum(cost_usd), 0), 4) as cost
        from public.ai_calls
        where created_at >= now() - interval '30 days'
        group by outcome
      ) x
    ), '[]'::jsonb),
    'correo_30_dias', jsonb_build_object(
      'enviados', (select count(*) from public.email_log where status = 'sent' and created_at >= now() - interval '30 days'),
      'fallidos', (select count(*) from public.email_log where status = 'failed' and created_at >= now() - interval '30 days')
    )
  );
$$;
revoke execute on function private.admin_usage_summary(integer) from public, anon, authenticated;
grant execute on function private.admin_usage_summary(integer) to service_role;

create function public.admin_usage_summary(p_weeks integer default 6)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select private.admin_usage_summary(p_weeks);
$$;
revoke execute on function public.admin_usage_summary(integer) from public, anon, authenticated;
grant execute on function public.admin_usage_summary(integer) to service_role;
