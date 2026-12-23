-- 0098 · El texto que se firma (D35 de legal, 22 dic 2026)
--
-- El hallazgo: cada fila de `registrations` guarda la experiencia, la fecha y
-- una «versión» que es igual en casi todas («v1»), pero NO el texto del
-- deslinde ni su huella. Para saber qué firmó alguien había que mirar el
-- deslinde guardado hoy en la experiencia, que pudo cambiar después de la
-- firma. Un consentimiento electrónico vale si es «atribuible a las personas
-- obligadas y accesible para su ulterior consulta» (CCF 1834 bis): sin el texto
-- exacto, en un reclamo se prueba que la persona firmó, pero no qué.
--
-- Qué hace:
--   1. `deslinde_textos`: el texto completo (marco y cláusulas ya fusionados,
--      con la frase de aceptación; sin datos del participante), guardado UNA
--      vez por huella. No se edita ni se borra. La base comprueba que la
--      huella sea la del texto: no puede guardarse un texto bajo otra huella.
--   2. `registrations.deslinde_huella`: cada firma nueva apunta a SU texto.
--      Las firmas anteriores se quedan en NULL: la tabla no se edita.
--   3. `deslinde_constancias`: para lo ya firmado, una constancia por
--      experiencia del deslinde que tenía guardado el día en que se construyó
--      esto («texto vigente al …»). No dice que sea lo que cada quien firmó;
--      dice qué había ese día. Si la experiencia enlazaba un documento propio
--      (cuatro traían un PDF fijo), la constancia guarda su dirección y la
--      huella sha-256 de ese archivo, que es lo que la persona abría.
--
-- ADITIVA: dos tablas nuevas y una columna que nace en NULL. No toca ninguna
-- fila existente (agregar una columna sin valor por omisión no reescribe la
-- tabla ni dispara el candado de `registrations`).

-- ── 1 · El texto, por su huella ──────────────────────────────────────────────
create table if not exists public.deslinde_textos (
  huella        text primary key,
  texto         text not null,
  -- De qué experiencia se tomó la primera vez. El mismo texto puede servir a
  -- muchas firmas; no es la llave.
  experience_id uuid references public.experiences(id),
  creado_at     timestamptz not null default now(),
  constraint deslinde_textos_no_vacio check (texto is not null and length(texto) > 0),
  constraint deslinde_textos_huella_es_del_texto check (
    huella is not null
    and texto is not null
    and huella = encode(sha256(convert_to(texto, 'UTF8')), 'hex')
  )
);

comment on table public.deslinde_textos is
  'El texto exacto de cada deslinde firmado, guardado una vez por su huella sha-256 (D35, 0098). '
  'Append-only. Sin datos del participante.';

create or replace function public.forbid_deslinde_texto_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'deslinde_textos es append-only (es la prueba de lo que se firmó): ni UPDATE ni DELETE';
end $$;

drop trigger if exists deslinde_textos_immutable on public.deslinde_textos;
create trigger deslinde_textos_immutable
  before update or delete on public.deslinde_textos
  for each row execute function public.forbid_deslinde_texto_mutation();

-- Sólo el servidor (service role): RLS prendido y sin políticas.
alter table public.deslinde_textos enable row level security;

-- ── 2 · Cada firma apunta a su texto ─────────────────────────────────────────
alter table public.registrations
  add column if not exists deslinde_huella text references public.deslinde_textos(huella);

comment on column public.registrations.deslinde_huella is
  'Huella del texto que esta persona firmó (deslinde_textos). NULL en las firmas anteriores a D35 (0098).';

create index if not exists registrations_deslinde_huella_idx
  on public.registrations (deslinde_huella) where deslinde_huella is not null;

-- ── 3 · La constancia de lo ya firmado ───────────────────────────────────────
create table if not exists public.deslinde_constancias (
  id             uuid primary key default gen_random_uuid(),
  experience_id  uuid not null references public.experiences(id),
  huella         text not null references public.deslinde_textos(huella),
  tomada_at      timestamptz not null default now(),
  nota           text not null,
  registrada_por uuid,
  -- El documento que la experiencia enlazaba ese día en vez del generado, si
  -- lo había: van los dos o ninguno.
  documento_url    text,
  documento_huella text,
  constraint deslinde_constancias_con_nota check (nota is not null and length(btrim(nota)) > 0),
  constraint deslinde_constancias_documento_completo check (
    (documento_url is null and documento_huella is null)
    or (
      documento_url is not null and length(btrim(documento_url)) > 0
      and documento_huella is not null and documento_huella ~ '^[0-9a-f]{64}$'
    )
  ),
  -- Una por experiencia: es el registro de UN día, no una bitácora.
  constraint deslinde_constancias_una_por_experiencia unique (experience_id)
);

comment on table public.deslinde_constancias is
  'Para las firmas anteriores a D35: el deslinde que cada experiencia tenía guardado el día de la constancia. '
  'Una por experiencia. Append-only (0098).';

create or replace function public.forbid_deslinde_constancia_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'deslinde_constancias es append-only: ni UPDATE ni DELETE';
end $$;

drop trigger if exists deslinde_constancias_immutable on public.deslinde_constancias;
create trigger deslinde_constancias_immutable
  before update or delete on public.deslinde_constancias
  for each row execute function public.forbid_deslinde_constancia_mutation();

alter table public.deslinde_constancias enable row level security;
