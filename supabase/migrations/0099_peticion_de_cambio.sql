-- 0099 · El cambio de fecha que pide quien reservó (D33 §12 de legal, 30 dic 2026)
--
-- Reglas y textos: design/legal/CAMBIO-DE-FECHA-2026-12-22.md, §12.
--
-- Caso: grupo privado de «donde-duermen-las-monarcas», 22–23 ene 2027, seis
-- reservas pagadas; el anfitrión pide pasarla al 15 de enero. «Reprogramar»
-- sólo conocía tres causas y ninguna era verdad.
--
-- La diferencia con las otras causas: AQUÍ SE PREGUNTA ANTES. La fecha no se
-- mueve al registrar la petición; cada reserva pagada responde, y la casa
-- confirma con las respuestas a la vista. Por eso hace falta un estado que no
-- existía: «petición abierta, fecha sin mover».
--
--   1 · La cuarta causa en `slot_reprogramaciones`: `peticion-cliente`.
--   2 · `slot_peticiones_cambio`: la petición (quién, cuándo, prueba, a qué
--       fecha) y cómo se cerró. Una sola abierta por salida.
--   3 · `peticion_ligas`: la liga de cada reserva pagada y sus marcas de envío.
--   4 · `peticion_respuestas`: append-only. «acepta» o «no-puedo». La que rige
--       es la última de cada reserva (por `orden`, no por la hora). Mientras la
--       petición está abierta se puede cambiar en los dos sentidos: de «no
--       puedo» a «sí voy», y retirar el «sí» (§12.8 d). `informada` dice si un
--       «no puedo» es una elección informada (§12.8 a): sólo ése quita el 20 %.
--   5 · Tres funciones, cada una en una transacción: registrar, confirmar
--       (mueve la fecha con `reprogramar_salida` y deja a cada reserva con lo
--       que respondió) y cerrar sin cambio.
--
-- No toca ni un dato existente.

begin;

-- 1 · La cuarta causa ---------------------------------------------------------
-- El candado de la 0095 nació en línea, con el nombre que le puso Postgres: se
-- busca por lo que dice (la lista de causas) y no por cómo se llama.
do $$
declare
  c record;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.slot_reprogramaciones'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ~ 'causa'
       and pg_get_constraintdef(oid) !~ 'fuerza_mayor'
  loop
    execute format('alter table public.slot_reprogramaciones drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.slot_reprogramaciones add constraint slot_reprogramaciones_causa_check
  check (causa in ('imputable', 'fuerza-mayor', 'cupo-minimo', 'peticion-cliente'));

-- 2 · La petición ---------------------------------------------------------------
create table if not exists public.slot_peticiones_cambio (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null references public.experience_slots(id) on delete restrict,

  -- La fecha que tenía la salida al registrar la petición, y la que se pide.
  de_inicio   timestamptz not null,
  de_fin      timestamptz,
  de_etiqueta text not null,
  a_inicio    timestamptz not null,
  a_fin       timestamptz,
  a_etiqueta  text not null check (length(btrim(a_etiqueta)) > 0),

  -- Grupo privado o salida pública, al registrar: decide los textos y si la
  -- casa puede «cambiar sin» quien no aceptó (sólo en grupo privado, §12.5).
  privada boolean not null,

  -- Quién lo pidió (una reserva pagada de esa salida) y la prueba, por escrito.
  pidio_reservation_id uuid not null references public.reservations(id) on delete restrict,
  peticion_at          timestamptz not null,
  peticion_canal       text not null check (peticion_canal in ('whatsapp', 'correo', 'otro')),
  peticion_prueba_path text not null check (length(btrim(peticion_prueba_path)) > 0),

  -- El aviso que se le mandó a cada reserva (el saludo con {nombre} sin sustituir).
  aviso_texto     text not null,
  aviso_huella    text not null check (aviso_huella ~ '^[0-9a-f]{64}$'),
  responder_hasta date not null,

  creada_por uuid,
  created_at timestamptz not null default now(),

  -- Cómo se cerró.
  estado     text not null default 'abierta' check (estado in ('abierta', 'confirmada', 'sin-cambio')),
  cerrada_at timestamptz,
  cerrada_por uuid,
  -- Confirmada cambiando sin quien no aceptó (sólo grupo privado).
  sin_ellas  boolean,
  reprogramacion_id uuid references public.slot_reprogramaciones(id) on delete restrict,

  constraint slot_peticiones_cambio_cierre_sano check (
    (estado = 'abierta' and cerrada_at is null and cerrada_por is null and sin_ellas is null and reprogramacion_id is null)
    or (estado = 'confirmada' and cerrada_at is not null and sin_ellas is not null and reprogramacion_id is not null)
    or (estado = 'sin-cambio' and cerrada_at is not null and sin_ellas is null and reprogramacion_id is null)
  ),
  constraint slot_peticiones_cambio_sin_ellas_privada check (sin_ellas is not true or privada),
  constraint slot_peticiones_cambio_fin_sano check (a_fin is null or a_fin >= a_inicio),
  constraint slot_peticiones_cambio_cambia check (a_inicio <> de_inicio or a_fin is distinct from de_fin)
);

create unique index if not exists slot_peticiones_cambio_una_abierta
  on public.slot_peticiones_cambio (slot_id) where estado = 'abierta';
create index if not exists slot_peticiones_cambio_por_salida
  on public.slot_peticiones_cambio (slot_id, created_at desc);

alter table public.slot_peticiones_cambio enable row level security;  -- sin policies: sólo service-role

-- Lo registrado no se mueve: lo único que cambia es el cierre, una vez.
create or replace function public.guard_peticion_cambio() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'slot_peticiones_cambio no se borra (rastro legal)';
  end if;
  if old.estado <> 'abierta' then
    raise exception 'slot_peticiones_cambio: una petición cerrada no se cambia';
  end if;
  if new.slot_id <> old.slot_id
     or new.de_inicio <> old.de_inicio or new.de_fin is distinct from old.de_fin or new.de_etiqueta <> old.de_etiqueta
     or new.a_inicio <> old.a_inicio or new.a_fin is distinct from old.a_fin or new.a_etiqueta <> old.a_etiqueta
     or new.privada <> old.privada or new.pidio_reservation_id <> old.pidio_reservation_id
     or new.peticion_at <> old.peticion_at or new.peticion_canal <> old.peticion_canal
     or new.peticion_prueba_path <> old.peticion_prueba_path
     or new.aviso_texto <> old.aviso_texto or new.aviso_huella <> old.aviso_huella
     or new.responder_hasta <> old.responder_hasta
     or new.creada_por is distinct from old.creada_por or new.created_at <> old.created_at then
    raise exception 'slot_peticiones_cambio: lo registrado no se mueve; sólo se cierra';
  end if;
  return new;
end $$;
drop trigger if exists slot_peticiones_cambio_guard on public.slot_peticiones_cambio;
create trigger slot_peticiones_cambio_guard
  before update or delete on public.slot_peticiones_cambio
  for each row execute function public.guard_peticion_cambio();

comment on table public.slot_peticiones_cambio is
  'Peticiones de cambio de fecha hechas por quien reservó (D33 §12). La fecha NO se mueve al registrar: cada reserva pagada responde y la casa confirma. Una sola abierta por salida.';

-- 3 · La liga de cada reserva -----------------------------------------------------
create table if not exists public.peticion_ligas (
  id uuid primary key default gen_random_uuid(),
  peticion_id    uuid not null references public.slot_peticiones_cambio(id) on delete restrict,
  reservation_id uuid not null references public.reservations(id) on delete restrict,
  -- /caminante/cambio-de-fecha/<token>: la misma dirección que el cambio de D33.
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{22,64}$'),
  aviso_enviado_at timestamptz,
  recordatorio_at  timestamptz,
  created_at timestamptz not null default now(),
  constraint peticion_ligas_una_por_reserva unique (peticion_id, reservation_id)
);
create index if not exists peticion_ligas_por_reserva on public.peticion_ligas (reservation_id);
alter table public.peticion_ligas enable row level security;  -- sin policies: sólo service-role

create or replace function public.guard_peticion_liga() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'peticion_ligas no se borra (rastro legal)';
  end if;
  if new.peticion_id <> old.peticion_id or new.reservation_id <> old.reservation_id or new.token <> old.token then
    raise exception 'peticion_ligas: la petición, la reserva y la liga no se mueven';
  end if;
  return new;
end $$;
drop trigger if exists peticion_ligas_guard on public.peticion_ligas;
create trigger peticion_ligas_guard
  before update or delete on public.peticion_ligas
  for each row execute function public.guard_peticion_liga();

comment on table public.peticion_ligas is
  'La liga personal de cada reserva pagada ante una petición de cambio de fecha (D33 §12) y cuándo se le mandó el aviso y el recordatorio.';

-- 4 · Las respuestas (append-only) -------------------------------------------------
create table if not exists public.peticion_respuestas (
  id uuid primary key default gen_random_uuid(),
  peticion_id    uuid not null references public.slot_peticiones_cambio(id) on delete restrict,
  reservation_id uuid not null references public.reservations(id) on delete restrict,
  respuesta    text not null check (respuesta in ('acepta', 'no-puedo')),
  respondio_at timestamptz not null,
  -- `liga` = la persona, desde su liga. Lo demás lo registró la casa a mano.
  canal          text not null check (canal in ('liga', 'correo', 'whatsapp', 'telefono', 'otro')),
  registrada_por uuid,
  prueba_path    text,
  -- ¿Es una elección informada? (§12.8 a). La calcula la base al insertar, no
  -- quien escribe: un «sí» siempre; un «no puedo» sólo si se dio por la liga
  -- (ahí se lee qué pasa si el grupo cambia) o por escrito, con archivo, el
  -- mismo día o después del aviso que se le mandó a esa reserva. Un «no puedo»
  -- NO informado se anota y rompe la unanimidad, pero si el grupo cambia sin
  -- esa persona cuenta como sin respuesta: 100 % + 20 %.
  informada boolean not null default false,
  -- El orden en que se escribieron. La hora no alcanza: dos respuestas de la
  -- misma reserva en el mismo instante quedarían empatadas, y «la última» es
  -- la que rige.
  orden bigint generated always as identity,
  created_at timestamptz not null default now(),
  constraint peticion_respuestas_sana check (
    (canal = 'liga' and registrada_por is null and prueba_path is null)
    or (canal <> 'liga' and registrada_por is not null)
  )
);
create index if not exists peticion_respuestas_por_peticion
  on public.peticion_respuestas (peticion_id, reservation_id, orden desc);
alter table public.peticion_respuestas enable row level security;  -- sin policies: sólo service-role

-- Sólo se añade y sólo con la petición abierta. Mientras la casa no confirme,
-- nada ha cambiado: quien dijo «no puedo» puede decir que sí va, y quien dijo
-- «sí» puede retirarlo (§12.8 d). Lo que no entra es repetir lo ya dicho.
create or replace function public.guard_peticion_respuesta() returns trigger
language plpgsql as $$
declare
  v_estado text;
  v_ultima text;
  v_ultima_informada boolean;
  v_aviso timestamptz;
begin
  if tg_op <> 'INSERT' then
    raise exception 'peticion_respuestas es append-only (rastro legal): ni UPDATE ni DELETE';
  end if;
  select estado into v_estado from public.slot_peticiones_cambio where id = new.peticion_id for share;
  if v_estado is distinct from 'abierta' then
    raise exception 'Esa petición de cambio de fecha ya se cerró.';
  end if;
  -- ¿Elección informada? No se le cree a quien escribe: se calcula aquí.
  select aviso_enviado_at into v_aviso
    from public.peticion_ligas
   where peticion_id = new.peticion_id and reservation_id = new.reservation_id;
  new.informada := coalesce(
    new.respuesta = 'acepta'
    or new.canal = 'liga'
    or (new.canal in ('whatsapp', 'correo', 'otro')
        and new.prueba_path is not null and length(btrim(new.prueba_path)) > 0
        and v_aviso is not null
        and (new.respondio_at at time zone 'America/Mexico_City')::date >= (v_aviso at time zone 'America/Mexico_City')::date),
    false);

  select respuesta, informada into v_ultima, v_ultima_informada
    from public.peticion_respuestas
   where peticion_id = new.peticion_id and reservation_id = new.reservation_id
   order by orden desc
   limit 1;
  -- Lo mismo otra vez no es un renglón nuevo, salvo el «no puedo» que antes
  -- sólo estaba anotado y ahora sí es una elección informada.
  if v_ultima = new.respuesta and (v_ultima_informada or not new.informada) then
    if new.respuesta = 'acepta' then
      raise exception 'Esa reserva ya había aceptado.';
    end if;
    raise exception 'Esa reserva ya había respondido.';
  end if;
  return new;
end $$;
drop trigger if exists peticion_respuestas_guard on public.peticion_respuestas;
create trigger peticion_respuestas_guard
  before insert or update or delete on public.peticion_respuestas
  for each row execute function public.guard_peticion_respuesta();

comment on table public.peticion_respuestas is
  'Lo que respondió cada reserva pagada a una petición de cambio de fecha (D33 §12): acepta o no-puedo. Append-only; rige la última de cada reserva (orden). Sin fila = sin respuesta.';
comment on column public.peticion_respuestas.informada is
  'La calcula el trigger. Un «no puedo» sólo quita la bonificación del 20 % si es elección informada: por la liga, o por escrito con archivo el mismo día o después del aviso enviado a esa reserva (D33 §12.8 a). Si es false y el grupo cambia sin esa persona, se le debe 100 % + 20 %.';

-- 5a · Registrar la petición -------------------------------------------------------
create or replace function public.registrar_peticion_cambio(
  p_slot            uuid,
  p_a_inicio        timestamptz,
  p_a_fin           timestamptz,
  p_a_etiqueta      text,
  p_pidio           uuid,        -- la reserva de quien lo pidió
  p_peticion_at     timestamptz,
  p_peticion_canal  text,
  p_peticion_prueba text,
  p_aviso_texto     text,
  p_aviso_huella    text,
  p_responder_hasta date,
  p_quien           uuid,
  p_ligas           jsonb,       -- [{ "reservation_id": uuid, "token": text }] · una por reserva pagada
  p_respuestas      jsonb        -- [{ "reservation_id": uuid, "respuesta": text, "respondio_at": timestamptz, "canal": text, "prueba_path": text }] · lo que ya se respondió por fuera
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_slot public.experience_slots%rowtype;
  v_id uuid;
  v_pagadas int;
begin
  if p_quien is null then
    raise exception 'La petición lleva el nombre de quien la registra.';
  end if;
  select * into v_slot from public.experience_slots where id = p_slot for update;
  if not found then
    raise exception 'No se encontró esa salida.';
  end if;
  if v_slot.status = 'cancelled' then
    raise exception 'Esa salida está cancelada.';
  end if;
  if v_slot.starts_at is null then
    raise exception 'Esa salida no tiene fecha.';
  end if;
  if p_a_inicio is null or p_a_inicio <= now() then
    raise exception 'La fecha que se pide tiene que ser después de hoy.';
  end if;
  if p_a_fin is not null and p_a_fin < p_a_inicio then
    raise exception 'La salida no puede terminar antes de empezar.';
  end if;
  if p_a_inicio = v_slot.starts_at and p_a_fin is not distinct from v_slot.ends_at then
    raise exception 'La fecha que se pide es la misma que ya tiene la salida.';
  end if;
  if not exists (
    select 1 from public.reservations
     where id = p_pidio and slot_id = p_slot and status in ('partially_paid', 'paid', 'completed')
  ) then
    raise exception 'Quien pide el cambio tiene que tener una reserva pagada en esa salida.';
  end if;
  -- Una liga por cada reserva pagada, ni una más ni una menos.
  select count(*) into v_pagadas from public.reservations
   where slot_id = p_slot and status in ('partially_paid', 'paid', 'completed');
  if v_pagadas <> (
    select count(*) from public.reservations r
      join jsonb_array_elements(coalesce(p_ligas, '[]'::jsonb)) x on (x->>'reservation_id')::uuid = r.id
     where r.slot_id = p_slot and r.status in ('partially_paid', 'paid', 'completed')
  ) or v_pagadas <> jsonb_array_length(coalesce(p_ligas, '[]'::jsonb)) then
    raise exception 'Las reservas pagadas de la salida cambiaron: recarga la página.';
  end if;

  -- Lo ya respondido por fuera sólo puede ser de esas mismas reservas.
  if exists (
    select 1 from jsonb_array_elements(coalesce(p_respuestas, '[]'::jsonb)) x
     where not exists (
       select 1 from jsonb_array_elements(coalesce(p_ligas, '[]'::jsonb)) l
        where l->>'reservation_id' = x->>'reservation_id')
  ) then
    raise exception 'Una respuesta registrada no es de una reserva pagada de esa salida.';
  end if;

  insert into public.slot_peticiones_cambio (
    slot_id, de_inicio, de_fin, de_etiqueta, a_inicio, a_fin, a_etiqueta, privada,
    pidio_reservation_id, peticion_at, peticion_canal, peticion_prueba_path,
    aviso_texto, aviso_huella, responder_hasta, creada_por
  ) values (
    p_slot, v_slot.starts_at, v_slot.ends_at, coalesce(nullif(btrim(v_slot.label), ''), to_char(v_slot.starts_at, 'YYYY-MM-DD')),
    p_a_inicio, p_a_fin, btrim(p_a_etiqueta), coalesce(v_slot.visibility, 'public') = 'private',
    p_pidio, p_peticion_at, p_peticion_canal, p_peticion_prueba,
    p_aviso_texto, p_aviso_huella, p_responder_hasta, p_quien
  ) returning id into v_id;

  insert into public.peticion_ligas (peticion_id, reservation_id, token)
  select v_id, (x->>'reservation_id')::uuid, x->>'token'
    from jsonb_array_elements(coalesce(p_ligas, '[]'::jsonb)) x;

  -- Quien lo pidió queda como «aceptó por escrito», con su archivo (§12.3).
  insert into public.peticion_respuestas (peticion_id, reservation_id, respuesta, respondio_at, canal, registrada_por, prueba_path)
  values (v_id, p_pidio, 'acepta', p_peticion_at, p_peticion_canal, p_quien, p_peticion_prueba);

  -- Las demás personas que ya respondieron por fuera, una por una.
  insert into public.peticion_respuestas (peticion_id, reservation_id, respuesta, respondio_at, canal, registrada_por, prueba_path)
  select v_id, (x->>'reservation_id')::uuid, x->>'respuesta', (x->>'respondio_at')::timestamptz, x->>'canal', p_quien, x->>'prueba_path'
    from jsonb_array_elements(coalesce(p_respuestas, '[]'::jsonb)) x
   where (x->>'reservation_id')::uuid <> p_pidio;

  return v_id;
end $$;

-- 5b · Confirmar: ahí se mueve la fecha ---------------------------------------------
create or replace function public.confirmar_peticion_cambio(
  p_peticion     uuid,
  p_sin_ellas    boolean,  -- el grupo cambia sin quien no aceptó (sólo grupo privado)
  p_motivo       text,     -- la frase que queda en el cambio: quién lo pidió
  p_fecha_limite date,     -- la fecha para apartar en el espacio del grupo, recalculada
  p_quien        uuid,
  p_tokens       jsonb     -- [{ "reservation_id": uuid, "token": text }] · una por reserva pagada
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_p public.slot_peticiones_cambio%rowtype;
  v_slot public.experience_slots%rowtype;
  v_id uuid;
  v_pagadas int;
  v_aceptan int;
  v_sin_ellas boolean;
  v_respuestas jsonb;
begin
  select * into v_p from public.slot_peticiones_cambio where id = p_peticion for update;
  if not found then
    raise exception 'No se encontró esa petición.';
  end if;
  if v_p.estado <> 'abierta' then
    raise exception 'Esa petición ya se cerró.';
  end if;
  select * into v_slot from public.experience_slots where id = v_p.slot_id for update;
  if v_slot.status = 'cancelled' then
    raise exception 'Esa salida está cancelada.';
  end if;
  if v_slot.starts_at is distinct from v_p.de_inicio then
    raise exception 'La fecha de la salida cambió desde que se registró la petición: ciérrala sin cambio y regístrala otra vez.';
  end if;

  -- Si quien lo pidió retiró su «sí» (o ya no tiene su lugar), no hay petición
  -- que confirmar: la fecha se queda (§12.8 d).
  if not exists (
    select 1 from public.reservations r
     where r.id = v_p.pidio_reservation_id and r.slot_id = v_p.slot_id and r.status in ('partially_paid', 'paid', 'completed')
       and (select pr.respuesta from public.peticion_respuestas pr
             where pr.peticion_id = p_peticion and pr.reservation_id = r.id
             order by pr.orden desc limit 1) = 'acepta'
  ) then
    raise exception 'Quien pidió el cambio ya no lo acepta: cierra la petición con «La fecha se queda».';
  end if;

  select count(*) into v_pagadas from public.reservations
   where slot_id = v_p.slot_id and status in ('partially_paid', 'paid', 'completed');
  select count(*) into v_aceptan
    from public.reservations r
   where r.slot_id = v_p.slot_id and r.status in ('partially_paid', 'paid', 'completed')
     and (select pr.respuesta from public.peticion_respuestas pr
           where pr.peticion_id = p_peticion and pr.reservation_id = r.id
           order by pr.orden desc limit 1) = 'acepta';
  if v_aceptan = 0 then
    raise exception 'Ninguna reserva pagada ha aceptado la fecha nueva.';
  end if;
  v_sin_ellas := coalesce(p_sin_ellas, false) and v_aceptan < v_pagadas;
  if v_aceptan < v_pagadas and not v_sin_ellas then
    raise exception 'No todas las reservas pagadas han aceptado: la fecha no se mueve.';
  end if;
  if v_sin_ellas and not v_p.privada then
    raise exception 'En una salida pública la fecha sólo se mueve si todas las reservas pagadas aceptan.';
  end if;
  if v_pagadas <> (
    select count(*) from public.reservations r
      join jsonb_array_elements(coalesce(p_tokens, '[]'::jsonb)) x on (x->>'reservation_id')::uuid = r.id
     where r.slot_id = v_p.slot_id and r.status in ('partially_paid', 'paid', 'completed')
  ) or v_pagadas <> jsonb_array_length(coalesce(p_tokens, '[]'::jsonb)) then
    raise exception 'Las reservas pagadas de la salida cambiaron: recarga la página.';
  end if;

  -- A quien no respondió se le debe el 20 % si el grupo cambia sin ella: frente
  -- a esa reserva la fecha la movió la casa (§12.4). Igual a quien sólo tiene
  -- anotado un «no puedo» que no es elección informada (§12.8 a). A nadie más.
  select jsonb_agg(jsonb_build_object(
           'reservation_id', r.id,
           'token', x->>'token',
           'con_bonificacion', coalesce((select not pr.informada from public.peticion_respuestas pr
                                          where pr.peticion_id = p_peticion and pr.reservation_id = r.id
                                          order by pr.orden desc limit 1), true),
           'aviso_huella', v_p.aviso_huella))
    into v_respuestas
    from public.reservations r
    join jsonb_array_elements(p_tokens) x on (x->>'reservation_id')::uuid = r.id
   where r.slot_id = v_p.slot_id and r.status in ('partially_paid', 'paid', 'completed');

  v_id := public.reprogramar_salida(
    v_p.slot_id, v_p.a_inicio, v_p.a_fin, v_p.a_etiqueta,
    'peticion-cliente', null, null, p_motivo,
    v_p.created_at, 'correo', null, v_p.aviso_texto, v_p.aviso_huella,
    v_p.responder_hasta, false, false, p_fecha_limite, p_quien, v_respuestas
  );

  -- Cada reserva queda con lo que eligió: «acepta» va; el «no puedo» informado
  -- es su devolución del 100 % por la regla cambio-fecha. El «no puedo» que
  -- sólo estaba anotado NO se transcribe: queda sin respuesta, con su 20 %.
  update public.reprogramacion_respuestas rr
     set respuesta = case u.respuesta when 'acepta' then 'acepta' else 'devolucion' end,
         respondio_at = u.respondio_at,
         canal = u.canal,
         registrada_por = u.registrada_por,
         prueba_path = case when u.canal = 'liga' then null else u.prueba_path end
    from (
      select distinct on (pr.reservation_id) pr.reservation_id, pr.respuesta, pr.respondio_at, pr.canal, pr.registrada_por, pr.prueba_path, pr.informada
        from public.peticion_respuestas pr
       where pr.peticion_id = p_peticion
       order by pr.reservation_id, pr.orden desc
    ) u
   where rr.reprogramacion_id = v_id and rr.reservation_id = u.reservation_id and u.informada;

  -- A quien no respondió no le sale el aviso de «elige» de las otras causas:
  -- recibe el correo de que su grupo cambió y va su devolución.
  update public.reprogramacion_respuestas
     set aviso_enviado_at = now(), recordatorio_at = now()
   where reprogramacion_id = v_id and respuesta is null;

  update public.slot_peticiones_cambio
     set estado = 'confirmada', cerrada_at = now(), cerrada_por = p_quien, sin_ellas = v_sin_ellas, reprogramacion_id = v_id
   where id = p_peticion;

  return v_id;
end $$;

-- 5c · La fecha se queda --------------------------------------------------------------
create or replace function public.cerrar_peticion_sin_cambio(p_peticion uuid, p_quien uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_estado text;
begin
  select estado into v_estado from public.slot_peticiones_cambio where id = p_peticion for update;
  if not found then
    raise exception 'No se encontró esa petición.';
  end if;
  if v_estado <> 'abierta' then
    raise exception 'Esa petición ya se cerró.';
  end if;
  update public.slot_peticiones_cambio
     set estado = 'sin-cambio', cerrada_at = now(), cerrada_por = p_quien
   where id = p_peticion;
end $$;

revoke all on function public.registrar_peticion_cambio(uuid, timestamptz, timestamptz, text, uuid, timestamptz, text, text, text, text, date, uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.registrar_peticion_cambio(uuid, timestamptz, timestamptz, text, uuid, timestamptz, text, text, text, text, date, uuid, jsonb, jsonb) to service_role;
revoke all on function public.confirmar_peticion_cambio(uuid, boolean, text, date, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.confirmar_peticion_cambio(uuid, boolean, text, date, uuid, jsonb) to service_role;
revoke all on function public.cerrar_peticion_sin_cambio(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cerrar_peticion_sin_cambio(uuid, uuid) to service_role;

commit;
