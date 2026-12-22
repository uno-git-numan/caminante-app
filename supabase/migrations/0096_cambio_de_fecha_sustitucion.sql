-- 0096 · CAMBIO DE FECHA: UN «SÍ VOY» ESCRITO SUSTITUYE A UNA PETICIÓN DE DEVOLUCIÓN
--
-- Regla de legal (D33, «Cambiar una respuesta», 22 dic 2026;
-- design/legal/CAMBIO-DE-FECHA-2026-12-22.md §5):
--
--   · De «prefiero mi devolución» a «sí voy»: SE PUEDE, mientras no se haya
--     devuelto el dinero ni pagado la bonificación y su lugar siga libre. Hace
--     falta su mensaje por escrito. La respuesta original NO se edita: se añade
--     un renglón nuevo que la sustituye, con fecha, canal y archivo. La
--     bonificación que había nacido se cancela con esa nota.
--   · De «sí voy» a «quiero mi devolución»: no es una corrección, es una
--     cancelación de la persona y sigue las reglas normales. Aquí no hay nada.
--
--   1 · `reprogramacion_sustituciones`: el renglón que sustituye. Uno por
--       respuesta, append-only, siempre con archivo y con quién lo registró.
--   2 · `bonificaciones` admite el estado `cancelada`, con su fecha y su nota.
--       `bonificaciones_pago_sano` (el de la 0091) se reescribe igual, con el
--       tercer estado.
--   3 · `sustituir_devolucion_por_aceptacion(...)`: todo en UNA transacción.
--       El renglón sin cancelar la bonificación, o la bonificación cancelada
--       sin el renglón, son los dos estados que no pueden existir.
--
-- Va DESPUÉS de la 0095. Aditiva: no cambia el valor de ninguna fila.

begin;

-- 1 · El renglón que sustituye -------------------------------------------------
create table if not exists public.reprogramacion_sustituciones (
  id uuid primary key default gen_random_uuid(),
  respuesta_id uuid not null references public.reprogramacion_respuestas(id) on delete restrict,

  -- Sólo existe un sentido: de la devolución a la aceptación.
  respuesta text not null check (respuesta = 'acepta'),
  -- Cuándo lo dijo la persona, no cuándo se registró.
  recibida_at timestamptz not null,
  -- Por escrito: no hay «teléfono».
  canal text not null check (canal in ('correo', 'whatsapp', 'otro')),
  prueba_path text not null check (length(btrim(prueba_path)) > 0),
  registrada_por uuid not null,

  -- La bonificación que había nacido y se canceló con este renglón, si la había.
  bonificacion_id  uuid references public.bonificaciones(id) on delete restrict,
  bonificacion_mxn numeric(12,2),

  nota text not null check (length(btrim(nota)) > 0),
  created_at timestamptz not null default now(),

  constraint reprogramacion_sustituciones_una_por_respuesta unique (respuesta_id),
  constraint reprogramacion_sustituciones_bono_sano check (
    (bonificacion_id is null and bonificacion_mxn is null)
    or (bonificacion_id is not null and bonificacion_mxn is not null and bonificacion_mxn > 0)
  )
);

alter table public.reprogramacion_sustituciones enable row level security;  -- sin policies: sólo service-role

create or replace function public.forbid_sustitucion_mutation() returns trigger
language plpgsql as $$
begin
  raise exception 'reprogramacion_sustituciones es append-only (rastro legal): ni UPDATE ni DELETE';
end $$;
drop trigger if exists reprogramacion_sustituciones_immutable on public.reprogramacion_sustituciones;
create trigger reprogramacion_sustituciones_immutable
  before update or delete on public.reprogramacion_sustituciones
  for each row execute function public.forbid_sustitucion_mutation();

comment on table public.reprogramacion_sustituciones is
  'El «sí voy» por escrito que sustituye a una petición de devolución ante un cambio de fecha (D33 §5). La respuesta original no se edita; donde hay renglón aquí, la que rige es `acepta`. Append-only.';

-- 2 · La bonificación cancelada ------------------------------------------------
alter table public.bonificaciones
  add column if not exists cancelada_at   timestamptz,
  add column if not exists cancelada_nota text,
  add column if not exists cancelada_por  uuid;

-- Los candados que hablan del estado se quitan por lo que DICEN, no por su
-- nombre: el del estado nació sin nombre en la 0090.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.bonificaciones'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) like '%estado%'
  loop
    execute format('alter table public.bonificaciones drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.bonificaciones add constraint bonificaciones_estado_sano check (
  estado in ('por-pagar', 'pagada', 'cancelada')
);
alter table public.bonificaciones add constraint bonificaciones_pago_sano check (
  (estado = 'por-pagar'
     and pagada_el is null and pagado_real_mxn is null and cuenta_ultimos4 is null and clave_rastreo is null
     and cancelada_at is null and cancelada_nota is null)
  or (estado = 'pagada'
     and pagada_el is not null
     and pagado_real_mxn is not null and pagado_real_mxn > 0
     and cuenta_ultimos4 is not null and cuenta_ultimos4 ~ '^[0-9]{4}$'
     and clave_rastreo is not null and length(btrim(clave_rastreo)) > 0
     and cancelada_at is null and cancelada_nota is null)
  or (estado = 'cancelada'
     and cancelada_at is not null
     and cancelada_nota is not null and length(btrim(cancelada_nota)) > 0
     and pagada_el is null and pagado_real_mxn is null and cuenta_ultimos4 is null and clave_rastreo is null)
);

comment on column public.bonificaciones.estado is
  'por-pagar · pagada · cancelada. `cancelada` = la persona había pedido su devolución por un cambio de fecha y después dijo por escrito que sí va (0096): ya no se le debe. Lleva fecha y nota.';

-- 3 · Sustituir, en una sola transacción ---------------------------------------
create or replace function public.sustituir_devolucion_por_aceptacion(
  p_respuesta   uuid,
  p_recibida_at timestamptz,
  p_canal       text,
  p_prueba      text,
  p_quien       uuid,
  p_nota        text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_r      public.reprogramacion_respuestas%rowtype;
  v_slot   uuid;
  v_ultimo uuid;
  v_status text;
  v_b      public.bonificaciones%rowtype;
  v_hay    boolean;
  v_id     uuid;
begin
  select * into v_r from public.reprogramacion_respuestas where id = p_respuesta for update;
  if not found then
    raise exception 'No se encontró esa respuesta.';
  end if;
  if v_r.respuesta is null or v_r.respuesta <> 'devolucion' then
    raise exception 'Sólo se sustituye una petición de devolución.';
  end if;
  if exists (select 1 from public.reprogramacion_sustituciones where respuesta_id = p_respuesta) then
    raise exception 'Esa petición de devolución ya se había sustituido.';
  end if;
  if (p_recibida_at at time zone 'America/Mexico_City')::date < (v_r.respondio_at at time zone 'America/Mexico_City')::date then
    raise exception 'El mensaje no puede ser anterior a la petición de devolución.';
  end if;

  select slot_id into v_slot from public.slot_reprogramaciones where id = v_r.reprogramacion_id;
  select id into v_ultimo from public.slot_reprogramaciones where slot_id = v_slot order by created_at desc limit 1;
  if v_ultimo is null or v_ultimo <> v_r.reprogramacion_id then
    raise exception 'La fecha de esta salida volvió a cambiar: esa respuesta ya no es la vigente.';
  end if;

  -- «Mientras no se haya devuelto el dinero y su lugar siga libre»: una
  -- devolución, total o parcial, cancela la reserva y suelta el lugar.
  select status into v_status from public.reservations where id = v_r.reservation_id for update;
  if v_status is null or v_status = 'cancelled' then
    raise exception 'Esa reserva ya está cancelada: su devolución ya salió.';
  end if;

  select * into v_b from public.bonificaciones where reservation_id = v_r.reservation_id for update;
  v_hay := found;
  if v_hay and v_b.estado = 'pagada' then
    raise exception 'Su bonificación ya se pagó: la petición de devolución ya no se sustituye.';
  end if;

  insert into public.reprogramacion_sustituciones (
    respuesta_id, respuesta, recibida_at, canal, prueba_path, registrada_por, bonificacion_id, bonificacion_mxn, nota
  ) values (
    p_respuesta, 'acepta', p_recibida_at, p_canal, btrim(p_prueba), p_quien,
    case when v_hay and v_b.estado = 'por-pagar' then v_b.id end,
    case when v_hay and v_b.estado = 'por-pagar' then v_b.monto_mxn end,
    btrim(p_nota)
  ) returning id into v_id;

  if v_hay and v_b.estado = 'por-pagar' then
    update public.bonificaciones
       set estado = 'cancelada', cancelada_at = now(), cancelada_nota = btrim(p_nota), cancelada_por = p_quien
     where id = v_b.id;
  end if;

  return v_id;
end $$;

revoke all on function public.sustituir_devolucion_por_aceptacion(uuid, timestamptz, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.sustituir_devolucion_por_aceptacion(uuid, timestamptz, text, text, uuid, text) to service_role;

commit;
