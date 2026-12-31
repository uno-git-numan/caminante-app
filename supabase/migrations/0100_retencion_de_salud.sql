-- 0100 · Cuánto viven los datos de salud (D34 de legal, 22 dic 2026)
--
-- Hasta hoy ningún proceso borraba datos de salud. La regla de legal:
--   · «contenido de salud» son SEIS campos: tipo de sangre, padecimientos,
--     medicamentos, alergias, restricciones alimentarias y condición física.
--     El contacto de emergencia y el bloque de la aseguradora no lo son.
--   · El perfil vivo (titular y acompañantes) se borra tres días naturales
--     después de que termina la salida. Eso lo hace el proceso diario desde el
--     servidor: es un UPDATE normal sobre `medical_profiles` y `dependents`.
--   · La copia del registro firmado NO se vacía: se bloquea (nadie la ve en el
--     panel). Sólo la abre la cuenta de la casa, con un motivo de lista
--     cerrada, y cada apertura queda en una bitácora que no se edita.
--   · A los dos años del final de la salida, los seis campos de la copia
--     firmada se suprimen y queda la fecha. Es el ÚNICO cambio que
--     `registrations` admite, y la base misma comprueba que sea ése y que ya
--     pasaron los dos años.
--
-- Qué hace:
--   1. `registrations.salud_suprimida_at`: la fecha de la supresión.
--   2. Dos funciones que quitan los seis campos de un jsonb (del titular y de
--      la lista de acompañantes), sin tocar nada más.
--   3. El candado de `registrations` deja pasar un solo UPDATE: el que deja la
--      fila IGUAL salvo esos seis campos en nulo y la fecha puesta, y sólo si
--      la salida terminó hace dos años o más. Todo lo demás sigue prohibido.
--   4. `suprimir_salud_de_registro`: la función hecha sólo para eso.
--   5. `salud_aperturas`: la bitácora de quién abrió una copia bloqueada y por
--      qué. Append-only; la base sólo acepta a una cuenta de la casa.
--   6. `experience_slots.salud_aviso_de`: por qué día de fin ya se mandó el
--      correo de cierre a quien pudo abrir la lista.
--   7. `salud_retencion_corridas`: una fila por corrida del proceso diario,
--      con cuántos perfiles borró y cuántas copias suprimió.
--
-- ADITIVA: una columna que nace en NULL en dos tablas, dos tablas nuevas y
-- funciones. No toca ninguna fila existente. La función del candado se
-- reemplaza por una que prohíbe lo mismo que antes, menos ese único UPDATE.

-- ── 1 · La fecha de la supresión ─────────────────────────────────────────────
alter table public.registrations
  add column if not exists salud_suprimida_at timestamptz;

comment on column public.registrations.salud_suprimida_at is
  'Cuándo se suprimieron los seis campos de salud de esta copia firmada (D34, 0100): a los dos años del final '
  'de la salida. NULL = la copia los conserva (bloqueada desde tres días después de la salida).';

-- ── 2 · Quitar los seis campos, y nada más ───────────────────────────────────
create or replace function public.salud_sin_contenido(p jsonb)
returns jsonb language sql immutable as $$
  select case
    when p is null or jsonb_typeof(p) <> 'object' then p
    else p || coalesce(
      (select jsonb_object_agg(k, 'null'::jsonb)
         from unnest(array['blood_type', 'conditions', 'medications', 'allergies', 'dietary_restrictions', 'fitness_notes']) as k
        where p ? k),
      '{}'::jsonb)
  end
$$;

comment on function public.salud_sin_contenido(jsonb) is
  'El mismo objeto con los seis campos de salud en nulo (D34). No toca el contacto de emergencia ni la aseguradora.';

create or replace function public.salud_sin_contenido_de_participantes(p jsonb)
returns jsonb language sql immutable as $$
  select case
    when p is null or jsonb_typeof(p) <> 'array' then p
    else coalesce(
      (select jsonb_agg(
                case
                  when jsonb_typeof(e) = 'object' and e ? 'medical_snapshot'
                    then jsonb_set(e, '{medical_snapshot}', public.salud_sin_contenido(e -> 'medical_snapshot'))
                  else e
                end
                order by ord)
         from jsonb_array_elements(p) with ordinality as t(e, ord)),
      '[]'::jsonb)
  end
$$;

comment on function public.salud_sin_contenido_de_participantes(jsonb) is
  'La lista congelada de acompañantes con los seis campos de salud de cada uno en nulo (D34).';

-- ── 3 · El candado de `registrations` admite UN cambio ───────────────────────
create or replace function public.forbid_registration_mutation() returns trigger
language plpgsql as $$
declare
  v_fin date;
begin
  if tg_op = 'UPDATE'
     and old.salud_suprimida_at is null
     and new.salud_suprimida_at is not null
     and (to_jsonb(new) - 'medical_snapshot' - 'participants' - 'salud_suprimida_at')
       = (to_jsonb(old) - 'medical_snapshot' - 'participants' - 'salud_suprimida_at')
     and new.medical_snapshot is not distinct from public.salud_sin_contenido(old.medical_snapshot)
     and new.participants is not distinct from public.salud_sin_contenido_de_participantes(old.participants)
  then
    select (coalesce(s.ends_at, s.starts_at) at time zone 'America/Mexico_City')::date
      into v_fin
      from public.reservations r
      join public.experience_slots s on s.id = r.slot_id
     where r.id = old.reservation_id;
    if v_fin is not null
       and (v_fin + interval '2 years')::date <= (now() at time zone 'America/Mexico_City')::date then
      return new;
    end if;
    raise exception 'registrations: la salud de la copia firmada se suprime a los dos años del final de la salida, no antes (D34)';
  end if;
  raise exception 'registrations es append-only (rastro legal probatorio): ni UPDATE ni DELETE';
end $$;

-- ── 4 · La función hecha sólo para eso ───────────────────────────────────────
create or replace function public.suprimir_salud_de_registro(p_registro uuid)
returns boolean language plpgsql as $$
begin
  update public.registrations
     set medical_snapshot   = public.salud_sin_contenido(medical_snapshot),
         participants       = public.salud_sin_contenido_de_participantes(participants),
         salud_suprimida_at = now()
   where id = p_registro
     and salud_suprimida_at is null;
  return found;
end $$;

comment on function public.suprimir_salud_de_registro(uuid) is
  'Suprime los seis campos de salud de una copia firmada y deja la fecha (D34). El candado de registrations '
  'sólo lo deja pasar a los dos años del final de la salida. Devuelve false si ya estaba suprimida.';

revoke all on function public.suprimir_salud_de_registro(uuid) from public, anon, authenticated;
grant execute on function public.suprimir_salud_de_registro(uuid) to service_role;

-- ── 5 · La bitácora de aperturas ─────────────────────────────────────────────
create table if not exists public.salud_aperturas (
  id              uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id),
  motivo          text not null,
  -- El correo de la cuenta que la abrió. La base comprueba que sea de la casa.
  quien           text not null,
  abierta_at      timestamptz not null default now(),
  constraint salud_aperturas_motivo check (
    motivo is not null and motivo in ('reclamacion', 'autoridad', 'titular')
  ),
  constraint salud_aperturas_quien check (quien is not null and length(btrim(quien)) > 0)
);

comment on table public.salud_aperturas is
  'Cada vez que la casa abre la copia bloqueada de salud de un registro firmado (D34, 0100): quién, cuándo y por '
  'cuál de los tres motivos. Append-only. Se escribe ANTES de enseñar el contenido.';
comment on column public.salud_aperturas.motivo is
  'Lista cerrada de legal: reclamacion (reclamación o incidente de esa persona) · autoridad (requerimiento de '
  'autoridad) · titular (solicitud de la propia persona).';

create index if not exists salud_aperturas_registro_idx
  on public.salud_aperturas (registration_id, abierta_at desc);

create or replace function public.salud_aperturas_candado() returns trigger
language plpgsql as $$
begin
  if tg_op <> 'INSERT' then
    raise exception 'salud_aperturas es append-only: ni UPDATE ni DELETE';
  end if;
  if not exists (
    select 1 from public.admin_whitelist w
     where lower(w.email) = lower(btrim(new.quien)) and w.is_active is true
  ) then
    raise exception 'salud_aperturas: sólo una cuenta de la casa abre una copia bloqueada (D34)';
  end if;
  if exists (
    select 1 from public.registrations g
     where g.id = new.registration_id and g.salud_suprimida_at is not null
  ) then
    raise exception 'salud_aperturas: la salud de esa copia ya se suprimió; no hay nada que abrir';
  end if;
  return new;
end $$;

drop trigger if exists salud_aperturas_candado on public.salud_aperturas;
create trigger salud_aperturas_candado
  before insert or update or delete on public.salud_aperturas
  for each row execute function public.salud_aperturas_candado();

-- Sólo el servidor (service role): RLS prendido y sin políticas.
alter table public.salud_aperturas enable row level security;

-- ── 6 · El correo de cierre, una vez por fecha ───────────────────────────────
alter table public.experience_slots
  add column if not exists salud_aviso_de date;

comment on column public.experience_slots.salud_aviso_de is
  'El día de fin por el que ya se mandó el correo «la salida terminó: destruye la lista de salud» (D34, 0100). '
  'Si la salida se reprograma después, su fin cambia y el correo vuelve a salir cuando termine en la fecha nueva.';

-- ── 7 · La constancia de que el proceso corre ────────────────────────────────
create table if not exists public.salud_retencion_corridas (
  id                uuid primary key default gen_random_uuid(),
  corrida_at        timestamptz not null default now(),
  -- El día (Ciudad de México) contra el que se midió la regla.
  dia               date not null,
  perfiles          integer not null,
  acompanantes      integer not null,
  copias_suprimidas integer not null,
  avisos_de_cierre  integer not null,
  -- Lo que no se pudo hacer, en palabras. NULL = todo salió.
  errores           text,
  constraint salud_retencion_corridas_no_negativos check (
    perfiles is not null and perfiles >= 0
    and acompanantes is not null and acompanantes >= 0
    and copias_suprimidas is not null and copias_suprimidas >= 0
    and avisos_de_cierre is not null and avisos_de_cierre >= 0
  )
);

comment on table public.salud_retencion_corridas is
  'Una fila por corrida del proceso diario de retención de salud (D34, 0100): cuántos perfiles vivos se borraron, '
  'cuántas copias firmadas se suprimieron y cuántos correos de cierre salieron. Append-only. Sólo números.';

create or replace function public.forbid_salud_corrida_mutation() returns trigger
language plpgsql as $$
begin
  raise exception 'salud_retencion_corridas es append-only: ni UPDATE ni DELETE';
end $$;

drop trigger if exists salud_retencion_corridas_immutable on public.salud_retencion_corridas;
create trigger salud_retencion_corridas_immutable
  before update or delete on public.salud_retencion_corridas
  for each row execute function public.forbid_salud_corrida_mutation();

alter table public.salud_retencion_corridas enable row level security;
