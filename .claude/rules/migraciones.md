---
paths:
  - "supabase/**"
  - "src/lib/supabase/**"
---

# Migraciones y base de datos

## Las tres reglas

**1 · Solo aditivas. Luis las APRUEBA y la sesión las corre** (12 nov 2026: «Yo
Luis no corro ni promuevo. Solo apruebo y ustedes lo hacen.»). La aprobación
tiene que ser explícita y en la misma sesión que la corre. El camino probado
(0078–0082) es la API de administración desde la pestaña del dashboard, con el
hash comparado en la misma llamada (ver «Aplicarlas cuando el SQL Editor no
coopera»). Un `drop` no es reversible y necesita autorización explícita, aparte.

**2 · Los archivos de migración ≠ el estado real de la base.** Verifica siempre
contra la base antes de afirmar. Caso vivo: antes del `0007` la base solo tenía
**4 tablas**; todo el marketplace del `0001` (profiles, trips, bookings…) existe
solo en el código y **nunca se aplicó**. Y la `0035` llevaba días escrita sin
correr — el funnel de operadores estaba muerto y nadie lo sabía.

**3 · Antes de darle Run, compara el hash.** Lo que se pega en el editor se compara
por SHA-256 contra el archivo en disco. Si no empatan, no se corre.

```
shasum -a 256 supabase/migrations/00XX_nombre.sql
# en el editor:
# crypto.subtle.digest('SHA-256', new TextEncoder().encode(monaco.editor.getModels()[0].getValue()))
```

⚠️ **Esto ya cazó dos errores reales.** En la `0035` el pegado corrompió un carácter
(`timestamptf` en vez de `timestamptz`). En la `0038` faltaban 9 bytes porque se
colapsó la alineación de una línea. El typo ruidoso es el afortunado; el peligro es
el que **sí es SQL válido** — un `0.1` que llega como `0.01`, un `and` que llega
como `or`. Eso corre sin quejarse y queda mal en la base.

## Aplicarlas por el navegador

El **SQL Editor de Supabase no renderiza si la pestaña está en segundo plano**
(Monaco no hidrata). Truco: traer la pestaña al frente, luego inyectar con
`monaco.editor.getModels()[0].setValue(...)`. **Verificar SIEMPRE el resultado por
PostgREST**, no por lo que diga la pantalla.

Supabase pide su propia confirmación cuando detecta operaciones destructivas.

## Convenciones

- **RLS prendida SIN policies** en las tablas que solo toca el service-role. Nadie
  llega por PostgREST anónimo; la app entra por server action.
- **Si una condición sostiene el dinero, va en el `comment on column`**, no solo en
  el código. Quien consulta la tabla no abre el repo. Ejemplos vivos:
  `operator_payables.origen` y `operators.commission_pct`.
- **Lo obsoleto se elimina en el mismo ciclo, migrando antes sus datos.** No se
  quiere dos sistemas conviviendo.

## Trampas conocidas

- **`registrations` es APPEND-ONLY**: un trigger bloquea UPDATE/DELETE incluso al
  service-role. Corregir un dato = editar `medical_profiles` y, si importa
  legalmente, re-firmar con nueva `waiverVersion`. Borrar filas de prueba exige
  `disable trigger … enable` en transacción — **acción sensible que ejecuta Luis**.
  **Una sola excepción (0100, D34):** `suprimir_salud_de_registro(id)` pone en
  nulo los seis campos de salud de la copia firmada y deja
  `salud_suprimida_at`. El candado lo deja pasar sólo si el resto de la fila
  queda idéntico y la salida terminó hace dos años o más.
- **`contacts.mailing_unsubscribed_at` es sagrada**: nada la reactiva salvo el
  propio usuario en su perfil. El módulo de boletín solo la LEE para excluir.
- **`experience_slots.capacity_total` NULL = salida SIN TOPE**, no cero.
- **`reservations.channel`** solo admite `web|whatsapp|email|admin` (check de la
  0007). La forma de pago vive en `payments.method`, que es su lugar.
- El worktree necesita el symlink del entorno o `createSupabaseAdminClient` truena
  con ZodError: `ln -sf ~/dev/caminante-m1/.env.local <worktree>/`.

- ⚠️ **Un CHECK sólo rechaza FALSE; lo que da NULL pasa.** `x in (...)`,
  `x ~ '...'`, `x > 0` y `length(btrim(x)) > 0` dan NULL cuando `x` es NULL, y
  el candado deja pasar justo lo que debía frenar. El 17 nov 2026 cinco
  candados (0084, 0088, 0089, 0090) tenían ese hueco: una bonificación
  «pagada» sin clave de rastreo, una fuerza mayor sin clase, una reserva sin la
  huella de la política, un egreso sin acumulado. La 0091 los cerró. **Toda
  comparación dentro de un CHECK lleva su `is not null` explícito, y cada
  candado nuevo se prueba con el caso NULL** en un bloque `do $$ … raise
  exception 'REVERTIR-OK %' $$` (se revierte solo).

## Hitos aplicados que conviene conocer

`0007` CRM/reservas · `0008` deslinde y perfil médico · `0016` operadores y
atribución congelada · `0017` participantes · `0018` salidas privadas ·
`0028` boletín · `0030` branding de operador · `0034` transferencias ·
`0035` aplicaciones de operador · `0036` Connect · `0037` borra la comisión
duplicada · `0038` un solo hogar fiscal + CSD de dos archivos ·
`0042` panel del operador · `0043` contacto del operador (whatsapp, documentos) +
domicilio del participante.

## Aplicarlas cuando el SQL Editor no coopera

El editor **no hidrata en pestaña de fondo** y el botón Run manda el estado de
React, no lo que hay en Monaco. Cuando eso bloquee, la salida es la **API de
administración** con el token de sesión del dashboard (`localStorage`
→ `supabase.dashboard.auth.token`):

```
POST https://api.supabase.com/v1/projects/<ref>/database/query
Authorization: Bearer <access_token>     ← se usa DENTRO de la página, nunca se imprime
body: { "query": "<el SQL>" }
```

Es **mejor** para la regla del hash: se hashea exactamente la cadena que se manda,
en la misma llamada que la manda, y se aborta si no empata. Leer el editor de vuelta
siempre fue el eslabón débil. Ojo: `/dashboard/api/pg-meta/…` responde «Endpoint not
supported on hosted» y `/platform/pg-meta/…` pide una cadena de conexión cifrada;
el bueno es `/v1/projects/<ref>/database/query`.

**Y se verifica contra PostgREST**, no contra la pantalla:
```
curl -s "$URL/rest/v1/<tabla>?select=<columna>&limit=1" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"
```
Un `42703 column … does not exist` es la prueba de que NO corrió.
