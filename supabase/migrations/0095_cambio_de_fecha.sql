-- 0095 · CAMBIO DE FECHA DE UNA SALIDA CON RESERVAS PAGADAS (D33 de legal)
--
-- Reglas y textos: design/legal/CAMBIO-DE-FECHA-2026-12-22.md.
--
-- De dónde sale: la salida del Izta del 28–29 nov 2026 cambió de fecha por
-- fuera de la plataforma. Aquí se quedó con la fecha vieja, el calendario la
-- dio por hecha, la cerró, le mandó la encuesta «¿cómo te fue?» a ocho personas
-- que no viajaron y ya no dejó ni mover la fecha ni devolver.
--
-- Quien opera PROPONE la fecha nueva; cada persona que pagó ELIGE entre ir o
-- recibir el 100 %. Sin su aceptación por escrito su derecho a la devolución
-- sigue en pie (LFPC 7, 42 y 90 fracción I).
--
--   1 · `slot_reprogramaciones`: el cambio. De qué fecha a cuál, por qué causa
--       (decide la bonificación del 20 %), el motivo que se le dijo al cliente,
--       cuándo y por dónde se avisó, el texto del aviso y su huella. Rastro
--       legal: ni UPDATE ni DELETE.
--   2 · `reprogramacion_respuestas`: una fila por reserva pagada. Su liga
--       personal (token) y lo que eligió: `acepta` o `devolucion`. Sin
--       respuesta = fila con `respuesta` NULL; el silencio no es aceptación.
--       Una respuesta dada no se cambia.
--   3 · `reembolsos.regla` admite `cambio-fecha`: 100 % a quien no aceptó.
--       Regla propia y no `operacion`, porque la salida no se canceló y de ese
--       motivo se leen los conteos de salidas canceladas.
--   4 · Bucket PRIVADO `cambio-de-fecha`: la prueba del aviso dado por fuera
--       (chat exportado, capturas) y la de cada respuesta registrada a mano.
--   5 · `reprogramar_salida(...)`: todo en UNA transacción. Mover la fecha sin
--       dejar el rastro, o dejar el rastro sin mover la fecha, son los dos
--       estados que no pueden existir. Además deshace lo que el calendario
--       disparó solo: las encuestas sin contestar y las tarjetas en «viajó».
--
-- Aditiva. No toca ninguna fila existente.

begin;

insert into storage.buckets (id, name, public)
values ('cambio-de-fecha', 'cambio-de-fecha', false)
on conflict (id) do nothing;

-- 1 · El cambio ---------------------------------------------------------------
create table if not exists public.slot_reprogramaciones (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null references public.experience_slots(id) on delete restrict,

  de_inicio   timestamptz not null,
  de_fin      timestamptz,
  de_etiqueta text not null,
  a_inicio    timestamptz not null,
  a_fin       timestamptz,
  a_etiqueta  text not null,

  -- La causa decide la bonificación del 20 % de quien pide su devolución.
  causa text not null check (causa in ('imputable', 'fuerza-mayor', 'cupo-minimo')),
  fuerza_mayor   text,
  documento_path text,

  -- La frase que se le dijo al cliente. Tiene que ser verdad (LFPC 32).
  motivo text not null check (length(btrim(motivo)) > 0),

  -- Cuándo y por dónde se avisó DE VERDAD. Si se avisó por fuera semanas
  -- antes, aquí va esa fecha, no la del registro.
  aviso_at          timestamptz not null,
  aviso_canal       text not null check (aviso_canal in ('correo', 'whatsapp', 'telefono', 'otro')),
  aviso_prueba_path text,
  -- El texto del aviso tal como salió (con {nombre} sin sustituir) y su sha-256.
  aviso_texto  text not null,
  aviso_huella text not null check (aviso_huella ~ '^[0-9a-f]{64}$'),

  -- Hasta cuándo se pide respuesta (YYYY-MM-DD, CDMX). El derecho a la
  -- devolución NO caduca con este plazo.
  responder_hasta date not null,
  -- El sistema ya había mandado la encuesta de esta salida: el aviso lo dice.
  encuesta_enviada boolean not null default false,

  creada_por uuid,
  created_at timestamptz not null default now(),

  constraint slot_reprogramaciones_fin_sano check (a_fin is null or a_fin >= a_inicio),
  constraint slot_reprogramaciones_cambia check (a_inicio <> de_inicio or a_fin is distinct from de_fin),
  constraint slot_reprogramaciones_causa_sana check (
    (causa <> 'fuerza-mayor' and fuerza_mayor is null and documento_path is null)
    or (causa = 'fuerza-mayor'
        and fuerza_mayor is not null
        and fuerza_mayor in ('clima', 'cierre-autoridad', 'contingencia-bloqueo')
        and documento_path is not null and length(btrim(documento_path)) > 0)
    or (causa = 'fuerza-mayor' and fuerza_mayor is not null and fuerza_mayor = 'emergencia-guia' and documento_path is null)
  )
);

create index if not exists slot_reprogramaciones_por_salida
  on public.slot_reprogramaciones (slot_id, created_at desc);

alter table public.slot_reprogramaciones enable row level security;  -- sin policies: sólo service-role

create or replace function public.forbid_reprogramacion_mutation() returns trigger
language plpgsql as $$
begin
  raise exception 'slot_reprogramaciones es append-only (rastro legal): ni UPDATE ni DELETE';
end $$;
drop trigger if exists slot_reprogramaciones_immutable on public.slot_reprogramaciones;
create trigger slot_reprogramaciones_immutable
  before update or delete on public.slot_reprogramaciones
  for each row execute function public.forbid_reprogramacion_mutation();

comment on table public.slot_reprogramaciones is
  'Cambios de fecha de una salida con reservas pagadas (D33). Append-only. El último por salida es el que rige: un segundo cambio abre la elección otra vez para todos.';

-- 2 · La elección de cada reserva ---------------------------------------------
create table if not exists public.reprogramacion_respuestas (
  id uuid primary key default gen_random_uuid(),
  reprogramacion_id uuid not null references public.slot_reprogramaciones(id) on delete restrict,
  reservation_id    uuid not null references public.reservations(id) on delete restrict,

  -- La liga personal: /caminante/cambio-de-fecha/<token>.
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{22,64}$'),

  -- ¿A ESTA reserva se le debe el 20 % si pide su devolución? Se fija al
  -- reprogramar: sí por causa de quien opera; por cupo mínimo, sólo a la
  -- reserva que no vio la cláusula antes de pagar; nunca por fuerza mayor.
  con_bonificacion boolean not null,
  -- El sha-256 del aviso que vio ESTA reserva (el mismo texto, con o sin el
  -- renglón de la bonificación; el saludo va con {nombre} sin sustituir).
  aviso_huella text not null check (aviso_huella ~ '^[0-9a-f]{64}$'),

  respuesta    text check (respuesta in ('acepta', 'devolucion')),
  respondio_at timestamptz,
  -- `liga` = la persona, desde su liga. Lo demás lo registró la casa a mano.
  canal          text check (canal in ('liga', 'correo', 'whatsapp', 'telefono', 'otro')),
  registrada_por uuid,
  prueba_path    text,

  aviso_enviado_at timestamptz,
  recordatorio_at  timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint reprogramacion_respuestas_una_por_reserva unique (reprogramacion_id, reservation_id),
  constraint reprogramacion_respuestas_sana check (
    (respuesta is null and respondio_at is null and canal is null and registrada_por is null and prueba_path is null)
    or (respuesta is not null and respondio_at is not null and canal is not null and canal = 'liga' and registrada_por is null)
    or (respuesta is not null and respondio_at is not null and canal is not null and canal <> 'liga' and registrada_por is not null)
  )
);

create index if not exists reprogramacion_respuestas_por_reserva
  on public.reprogramacion_respuestas (reservation_id);

alter table public.reprogramacion_respuestas enable row level security;  -- sin policies: sólo service-role

-- Una respuesta dada no se cambia ni se borra: es la prueba de lo que eligió.
-- Lo único que se mueve después son las marcas de envío.
create or replace function public.guard_reprogramacion_respuesta() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'reprogramacion_respuestas no se borra (rastro legal)';
  end if;
  if new.reprogramacion_id <> old.reprogramacion_id or new.reservation_id <> old.reservation_id or new.token <> old.token
     or new.con_bonificacion <> old.con_bonificacion or new.aviso_huella <> old.aviso_huella then
    raise exception 'reprogramacion_respuestas: la reserva, el cambio, la liga y el aviso que vio no se mueven';
  end if;
  if old.respuesta is not null and (
       new.respuesta is distinct from old.respuesta
    or new.respondio_at is distinct from old.respondio_at
    or new.canal is distinct from old.canal
    or new.registrada_por is distinct from old.registrada_por
    or new.prueba_path is distinct from old.prueba_path
  ) then
    raise exception 'reprogramacion_respuestas: una respuesta dada no se cambia';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists reprogramacion_respuestas_guard on public.reprogramacion_respuestas;
create trigger reprogramacion_respuestas_guard
  before update or delete on public.reprogramacion_respuestas
  for each row execute function public.guard_reprogramacion_respuesta();

comment on table public.reprogramacion_respuestas is
  'Lo que cada reserva pagada eligió ante un cambio de fecha (D33): acepta o devolucion. respuesta NULL = sin respuesta; el silencio no es aceptación y esa reserva conserva su derecho al 100 %.';

-- 3 · La regla de la devolución ------------------------------------------------
alter table public.reembolsos drop constraint if exists reembolsos_regla_sana;
alter table public.reembolsos add constraint reembolsos_regla_sana check (
  regla is null or regla in ('operacion', 'arrepentimiento-legal', 'arrepentimiento-24h', 'ventana', 'cambio-fecha')
);
comment on column public.reembolsos.regla is
  'La regla por la que el sistema propuso el importe (lib/cancelacion/politica.ts, proponerReembolso): operacion · cambio-fecha · arrepentimiento-legal · arrepentimiento-24h · ventana. NULL = no hubo propuesta (reserva sin política o sin fecha de salida).';

-- 5 · Reprogramar, en una sola transacción -------------------------------------
create or replace function public.reprogramar_salida(
  p_slot            uuid,
  p_a_inicio        timestamptz,
  p_a_fin           timestamptz,
  p_a_etiqueta      text,
  p_causa           text,
  p_fuerza_mayor    text,
  p_documento       text,
  p_motivo          text,
  p_aviso_at        timestamptz,
  p_aviso_canal     text,
  p_aviso_prueba    text,
  p_aviso_texto     text,
  p_aviso_huella    text,
  p_responder_hasta date,
  p_encuesta        boolean,
  p_reabrir         boolean, -- la salida se había cerrado sola al pasar su fecha: vuelve a la venta
  p_fecha_limite    date,    -- la fecha para apartar en el espacio del grupo, recalculada (sólo si la salida tenía una)
  p_quien           uuid,
  p_respuestas      jsonb    -- [{ "reservation_id": uuid, "token": text, "con_bonificacion": bool, "aviso_huella": text }]
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_slot public.experience_slots%rowtype;
  v_id uuid;
begin
  select * into v_slot from public.experience_slots where id = p_slot for update;
  if not found then
    raise exception 'No se encontró esa salida.';
  end if;
  if v_slot.status = 'cancelled' then
    raise exception 'Esa salida está cancelada: no se reprograma.';
  end if;
  if v_slot.starts_at is null then
    raise exception 'Esa salida no tiene fecha: ponle fecha desde Editar.';
  end if;

  insert into public.slot_reprogramaciones (
    slot_id, de_inicio, de_fin, de_etiqueta, a_inicio, a_fin, a_etiqueta,
    causa, fuerza_mayor, documento_path, motivo,
    aviso_at, aviso_canal, aviso_prueba_path, aviso_texto, aviso_huella,
    responder_hasta, encuesta_enviada, creada_por
  ) values (
    p_slot, v_slot.starts_at, v_slot.ends_at, coalesce(nullif(btrim(v_slot.label), ''), to_char(v_slot.starts_at, 'YYYY-MM-DD')),
    p_a_inicio, p_a_fin, btrim(p_a_etiqueta),
    p_causa, p_fuerza_mayor, p_documento, btrim(p_motivo),
    p_aviso_at, p_aviso_canal, p_aviso_prueba, p_aviso_texto, p_aviso_huella,
    p_responder_hasta, coalesce(p_encuesta, false), p_quien
  ) returning id into v_id;

  insert into public.reprogramacion_respuestas (reprogramacion_id, reservation_id, token, con_bonificacion, aviso_huella)
  select v_id, (x->>'reservation_id')::uuid, x->>'token', (x->>'con_bonificacion')::boolean, x->>'aviso_huella'
    from jsonb_array_elements(coalesce(p_respuestas, '[]'::jsonb)) x;

  update public.experience_slots
     set starts_at = p_a_inicio, ends_at = p_a_fin, label = btrim(p_a_etiqueta), updated_at = now(),
         status = case when coalesce(p_reabrir, false) and status = 'closed' then 'open' else status end,
         -- La fecha para apartar (espacio del grupo, 0073) se contaba hacia la
         -- fecha vieja: vencida, el cobro rechaza a cualquiera que quiera
         -- sumarse a la nueva. `confirmacion_limite` (cupo mínimo) NO se toca:
         -- conserva su fecha original para quien ya pagó (D33 §8).
         fecha_limite = case when fecha_limite is not null then p_fecha_limite else fecha_limite end
   where id = p_slot;

  -- Lo que el calendario disparó solo creyendo que la salida ocurrió.
  -- La encuesta sin contestar se borra para que salga después del viaje real;
  -- una contestada no se toca.
  delete from public.experience_feedback f
   using public.reservations r
   where f.reservation_id = r.id
     and r.slot_id = p_slot
     and f.status = 'invited'
     and f.submitted_at is null;

  update public.crm_cards
     set stage = 'pagado', stage_changed_at = now(), updated_at = now()
   where slot_id = p_slot and stage = 'viajo';

  return v_id;
end $$;

revoke all on function public.reprogramar_salida(uuid, timestamptz, timestamptz, text, text, text, text, text, timestamptz, text, text, text, text, date, boolean, boolean, date, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.reprogramar_salida(uuid, timestamptz, timestamptz, text, text, text, text, text, timestamptz, text, text, text, text, date, boolean, boolean, date, uuid, jsonb) to service_role;

commit;
