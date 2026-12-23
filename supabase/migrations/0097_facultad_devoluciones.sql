-- 0097 · La facultad «devoluciones» del equipo
--
-- Luis, 22 dic 2026: la salida del Izta del 28–29 nov cambió de fecha, varias
-- personas pidieron su devolución, y quien las atiende es alguien del equipo de
-- Caminante. Hasta hoy devolver y reprogramar era sólo de la casa (0070: «lo
-- que el equipo nunca: reembolsos»), así que cada devolución esperaba a Luis.
--
-- La 0070 fijó las facultades posibles con un CHECK de cuatro valores. Aquí se
-- agrega la quinta, `devoluciones`: reprogramar una salida cobrada y devolver
-- dinero a quien pagó. Reglas que viven en el código (lib/auth/devoluciones.ts):
--   · sólo la prende la casa (una operadora no se la da a su equipo);
--   · sólo vale con el sombrero de una operadora de la casa (operators.propia),
--     porque el dinero que se devuelve sale de la cuenta de la casa;
--   · cada acto del equipo le llega por correo a la casa.
--
-- ADITIVA: el CHECK se ensancha. Ninguna fila existente deja de cumplirlo y no
-- se le prende a nadie: eso se hace desde Equipo, persona por persona.

alter table public.staff drop constraint if exists staff_facultades_validas;

alter table public.staff add constraint staff_facultades_validas check (
  facultades is not null
  and facultades <@ array['onboarding','clientes','armar','campo','devoluciones']::text[]
);

comment on column public.staff.facultades is
  'onboarding · clientes · armar · campo · devoluciones (0097). Las prende y apaga la casa.';
