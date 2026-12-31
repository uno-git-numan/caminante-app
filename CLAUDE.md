# CLAUDE.md — Caminante

**Lee esto completo antes de tocar nada.** Es el índice; el detalle vive en
`.claude/rules/`, que se carga solo cuando trabajas en el área correspondiente.

Master plan (estrategia y visión) en Notion:
https://app.notion.com/p/378b0498350f813e806bcb8bf4404a7f
Si algo importante cambia, actualízalo **ahí y aquí**.

## Qué es

Caminante = la expansión de NUMAN al mundo natural: plataforma de experiencias en
naturaleza + contenido educativo + conservación. Voz «científico-poeta». Las
**4 caras** de cada lugar: 🌿 Naturaleza · 🌊 Conservación · 🤝 Comunidades ·
⚠️ Problemas.

**En vivo:** https://caminante.numanhub.com · **Stripe en LIVE desde el 1 jul 2026**
— todo lo que toca cobros mueve dinero real.

Dos negocios: experiencias propias (100% de Numan) y **operadores externos** que
rentan la plataforma con comisión negociada.

---

# ⚠️ REGLAS DURAS

Estas no se negocian y aplican en cualquier tarea.

**1 · Nunca trabajes en un working tree que otra sesión esté usando. Cada
DEPARTAMENTO tiene el suyo, todos debajo de `~/dev/caminante/`** (Luis, 19 nov
2026: «cada departamento debe tener su propio worktree, todo debajo de
caminante»):

| Departamento | Carpeta | Rama local |
|---|---|---|
| Código (tech) | `~/dev/caminante/codigo` | `depto/codigo` |
| Legal y fiscal | `~/dev/caminante/legal-fiscal` | `depto/legal-fiscal` |
| Negocio (business model canvas y business plan) | `~/dev/caminante/negocio` | `depto/negocio` |

Negocio nació el 29 nov 2026 y trabaja en `design/negocio/` (su README dice de
dónde sale cada dato); no escribe código ni texto legal.

Los departamentos son independientes: código no decide lo legal ni lo fiscal,
y legal no escribe código. Se hablan por mensajes y por
`design/legal/BITACORA-PARA-LEGAL.md`. Todos empujan a la misma rama remota
(`git push origin HEAD:deploy/caminante-site`), con `fetch` antes. Un
departamento nuevo: `git worktree add -b depto/<nombre> ~/dev/caminante/<nombre>
origin/deploy/caminante-site` + `ln -sf ~/dev/caminante-app-notif/.env.local
<carpeta>/`. Los `~/dev/caminante-*` sueltos (`-wl2`, `-m1`, `-edu`…) son de
tareas viejas; no se abren para trabajo nuevo.

**2 · JAMÁS `git add -A` ni `git add .`** — siempre rutas explícitas, y `git status`
antes de commitear. El 18 ago un `add -A` se llevó los archivos a medio escribir de
otra sesión y rompió el build de la rama compartida.

**3 · Luis APRUEBA; las sesiones EJECUTAN. El hash se compara antes de correr.**
Luis, 12 nov 2026: «Yo Luis no corro ni promuevo. Solo apruebo y ustedes lo
hacen.» Migraciones, SQL de publicación y promociones en Vercel las corre la
sesión **después de su aprobación explícita en esa misma sesión** (una
aprobación citada desde otra sesión no cuenta). La passkey de Vercel sigue
siendo suya cuando Vercel la pide. Ver `rules/migraciones.md`: el hash ya cazó
dos corrupciones de pegado.

**4 · Nunca inventes un número.** Si un dato no está, dilo y di de dónde tendría que
salir. Un reporte con un número inventado es peor que no tener reporte.
**Verifica contra la fuente antes de afirmar.**

**5 · Nada de parches ni ajustes temporales.** Si falta un dato para cuadrar, se
pide — jamás se tapa con un ajuste.

**6 · Lo obsoleto se elimina en el mismo ciclo, migrando antes sus datos.** No se
quieren dos sistemas conviviendo.

**7 · Luis mueve el dinero y teclea los secretos.** Claude calcula, concilia,
reporta y prepara; las transferencias, los pagos y las llaves las hace él.

**8 · Datos médicos y personales de clientes JAMÁS salen a herramientas externas.**

**9 · Prendido TODO antes de publicar**: deslinde con PDF **y** encuesta activa son
gate duro. Ver `rules/experiencias.md`.

**10 · El panel se viste con el HTML de Claude Design, no se rediseña.**

**11 · Todo sistema nuevo se documenta** (aquí + Notion + Drive) pensado para
handover.

---

## Dónde está cada cosa

| Si trabajas en… | Lee |
|---|---|
| Cobros, webhook, facturación | `.claude/rules/dinero.md` |
| Operadores externos y Stripe Connect | `.claude/rules/operadores-connect.md` |
| Migraciones y base | `.claude/rules/migraciones.md` |
| Sesión, auth, middleware, invariantes | `.claude/rules/auth-sesion.md` |
| Panel del operador externo (alcance) | `design/panel-operador/README.md` |
| Experiencias, deslinde, salidas | `.claude/rules/experiencias.md` |
| Kit, redes, captions, boletín | `.claude/rules/kit-comunicacion.md` |
| Móvil y diseño | `.claude/rules/movil-y-diseno.md` |

**Planes y entregables de diseño:** `design/` — el plan de Connect
(`design/contabilidad/PLAN-CONNECT-MULTIEMISOR.md`), el contrato del sitio móvil
(`design/publico-movil/PATRON.md`), el funnel de operadores, los handoffs.
Las ideas que Luis quiere guardar para después, sin construir, van en
`design/IDEAS-A-FUTURO.md`.

Estas reglas se cargan **solas** cuando abres archivos del área. No hace falta
pedirlas.

---

## Cómo correr

**npm y node NO están en el PATH.** Usa fnm:

```
export PATH="/Users/luisdelarosa/Desktop/acting/caminante/.tools/fnm-data/node-versions/v22.22.0/installation/bin:$PATH"
```

- **Next 16.1.6 usa webpack, NO Turbopack.** Los scripts ya traen `--webpack`.
  No lo quites.
- `.env.local` tiene las llaves (gitignored). **Local y producción usan la MISMA
  base de Supabase.**
- ⚠️ **Dos `tsc`/`build` concurrentes deadlockean el FS sandboxeado** → procesos en
  estado `U`/`E` que ni `kill -9` mata (solo reboot). Corre uno a la vez, en tu
  propio worktree, o **deja que el build de Vercel sea el verificador de tipos**.
- El proyecto no vive en Documents/iCloud a propósito (dev server lentísimo).

## Deploy

```
git push origin HEAD:deploy/caminante-site   # → preview en Vercel
```

Luego **promover desde la UI de Vercel** (menú «…» → Promote to Production).

- **Todas las sesiones trabajan sobre UNA rama: `deploy/caminante-site`.** Haz
  `fetch` antes de empujar y promueve el tip integrado.
- ⚠️ Local `main` y `origin/main` tienen **historias no relacionadas**. **Nunca
  force-push a main.**
- Si `git push` falla con HTTP 400 o «sideband disconnect», no es el tamaño:
  `git config http.version HTTP/1.1`.
- GitHub `uno-git-numan/caminante-app` (cuenta de usuario, no org) · Vercel
  `uno-1425s-projects/caminante-app`.
- **Vercel captura las env vars al construir**: tras guardar una key nueva, rebuild
  antes de promover.
- **Las funciones corren en `pdx1`** (`vercel.json` → `regions`, 24 nov 2026).
  La base de Supabase vive en **us-west-2 (Oregón)** y las funciones corrían en
  Virginia: cada consulta cruzaba el país, y el panel hace varias rondas por
  pantalla (Mi alta → documentos medía 2.2 s de servidor por carga). Si la base
  se muda de región, esto se muda con ella. Para ver cuántas rondas hace una
  pantalla: un `--require` que envuelva `fetch` y escriba cada llamada a
  Supabase con su duración; lo que no depende de lo anterior va en un
  `Promise.all`.

## Verificar

`npm run verificar` corre el guardián de invariantes (30 reglas, cada una nacida de
un incidente). Corre solo en cada `prebuild` y **tumba el deploy** si se rompe una.

Preferencia de verificación: **build de Vercel** (aislado y fiel) > `tsc` local en
tu worktree > el Browser pane, que en páginas pesadas va a un twin poco fiable.

---

## Estado (24 ago 2026)

**En producción:** experiencias v2 data-driven · registro y deslinde nativos ·
cobro web con Stripe LIVE · transferencias y pago manual · panel de admin completo
(escritorio y móvil) · Kit de comunicación con publicador nativo a Instagram ·
boletín · programa de embajadores · portales de operador white-label ·
**white-label F1** (el funnel del cliente se viste del operador) ·
**rol «operador»**: el mismo panel, podado a sus experiencias
(`design/panel-operador/`) · **Stripe Connect A1 y A2**.

**El cobro sigue corriendo por `createCheckout` sin cambios.** La bifurcación a
cargo directo es lo último que se toca, a propósito.

**Desde el 26 ago:** el **deslinde del operador se FUSIONA** con el nuestro en vez
de reemplazarlo (regla e invariante #11 en `.claude/rules/experiencias.md`), las
cláusulas saben si son obligatorias y de quién son, el formulario avisa cuando el
precio que se muestra no es el que se cobra, y una experiencia nueva hereda el
contacto de SU dueño. Migración **0043** aplicada.

**Desde el 27 ago:** **Comunidad** sustituyó a «Personas» en la nav — la
biblioteca de los 60 que dejaron rastro está EN PRODUCCIÓN (lista densa, origen
en humano, cumpleaños por «hoy y los próximos 30»). El **tablero CRM** está
diseñado y con base de datos lista, pero NO construido: `crm_cards` está vacía y
un kanban con arrastre que no arrastra nada es un control muerto.

Migraciones **0044, 0045 y 0046** aplicadas (bajas de participante · el CRM y el
punto de encuentro POR SALIDA · los regalos con token). El **roster ya resta las
bajas**: el deslinde firmado conserva a quien se dio de baja, la lista no.

⚠️ **La comisión no cambia con un descuento** (Luis, 27 ago): se calcula normal
sobre lo cobrado. Operador y casa lo absorben en proporción.

⚠️ **Aplicar migraciones: usa curl leyendo el archivo, no el navegador.** Mandar
el SQL por trozos a una pestaña perdió 8 caracteres en silencio; el candado del
hash lo cazó. El token de la Management API sí se puede sacar del navegador — si
llega corrupto falla con 401, que es un fallo seguro.

**Siguiente:** A3, facturación multi-emisor con Facturapi. Y en Comunidad: el
tablero, el editor de etiquetas, «Unificar ciudades», el regalo, y mandar a
aprobar las plantillas de WhatsApp a Meta (tardan días).

⚠️ **Corrección (25 ago 2026):** aquí decía que el plan multi-organización era «un
requisito, no un detalle», como si fuera caro y aparte. **No lo es.** El plan base
—«API de Facturación CFDI», $299 MXN/mes + $0.60 por timbre— YA es multi-RFC y no
cobra por emisor adicional. Los planes que amarran a un solo RFC son los otros
(Facturación Web, E-Receipts y Autofactura, Facturapi para Stripe): NO contratar
ésos aunque el nombre suene a lo nuestro.

**Estado real:** la 0019 está APLICADA y verificada; el código de facturación vive
en la rama y está apagado por `FACTURAPI_SECRET_KEY`. Los datos fiscales de NUMAN ya
están en `operators` (RFC NHU250826CS8 · razón social **NUMAN HUB**, exacta y SIN
«S.A. de C.V.» · régimen 601 · CP 11000), leídos de la CSF.

**Bloqueado por Luis:** la cuenta de Facturapi, la llave, el CSD, y —lo importante—
que el SAT registre la actividad de turismo: las 15 actividades de la CSF son de
medios y software, y el CFDI timbraría con clave 90121500 (organización de viajes).
Ver `.claude/rules/dinero.md` y la memoria `caminante-facturacion-cfdi`.

**Y antes de facturar:** hay **49 pagos cobrados sin CFDI** según la base contra 31
en el ledger de contabilidad. Esa diferencia se cuadra ANTES de emitir.

**Comisión de operadores — FIJA desde el 23 nov 2026** (Luis: «que no se quede
la comisión escalonada y sea fija del 8% para todos parejo»): **8 %** si la
operadora trae al cliente y **12 %** si lo trae Caminante, sobre el importe sin
IVA, más IVA. Sin tramos, sin mínimo por reserva, **sin comisión pactada por
operadora** (convenio v3.5, Tercera §2: tarifa única; `operators.commission_pct`
ya no se lee). El cobro con tarjeta va dentro. Vive en un solo lugar:
`lib/operadores/comision.ts` (`TASA`). El techo del 20 % sigue (CHECK de la 0047
e invariante 17) como límite de una modificación futura. `comision_desde` sigue
siendo la fecha desde la que cada operadora genera comisión, y se escribe sola
al firmar. Lo ya cobrado no cambia: se congeló en cada venta. Qué deja: con el
8 %, después de Stripe (4.89 % de la base, medido en 19 pagos) quedan ~3 puntos;
con el 12 %, ~7. Cuentas completas en D29 de
`design/legal/DECISIONES-LEGAL-FISCAL-2026-11-11.md`.

⚠️ **No hay ni un convenio firmado todavía** — el primero está por firmarse. Hasta
entonces la comisión devengada es $0, y eso es correcto, no un pendiente.

⚠️ **PENDIENTE DE LUIS · $12,440 de utilidad que no existen (28 ago 2026).** La
salida «Ago 29-30» de Hacienda San Andrés tiene **11 personas pagadas** y dos
costos capturados que suponen **9**: hospedaje ($4,650 c/u) y caminata ($1,250
c/u), más el buffer del 5% que hereda el error. El costo real es $100,716 y no
$88,276; el margen real es 20.4% y no el 30.2% que muestra el panel.

**Esas dos filas se recapturan A MANO.** No se convierten solas: la tarifa
unitaria sólo existe dentro del TEXTO del concepto («9 x $4,650») y parsearla
para mover un número de dinero es adivinar. Al recapturarlas se decide si eran
9 u 11.

La **0049** (aplicada) hace que no vuelva a pasar: `experience_costs` guarda la
TARIFA y no el producto, con cuatro modos —`unico`, `por_persona`,
`desde_personas` (escalones) y `porcentaje` (el buffer)— y el total se resuelve
al leer contra el roster real. Se congela cuando la salida se va, para que un
reembolso tardío no reescriba un mes ya cerrado. Las 35 filas existentes
quedaron todas en `unico`: aplicarla no movió ni un número.

⚠️ Ojo con los dos ejes: **`tipo`** (fijo/variable/buffer) decide el EQUILIBRIO;
**`modo`** decide CÓMO se calcula el monto. No se deducen uno del otro.

## Reprogramar: el cambio de fecha de una salida cobrada (22 dic 2026)

La salida del Izta del 28–29 nov cambió de fecha por fuera de la plataforma.
Aquí pasó como «hecha», se cerró sola, le mandó «¿cómo te fue?» a ocho personas
que no habían viajado, y no dejaba ni mover la fecha ni devolver. Desde
entonces (D33 de legal, `design/legal/CAMBIO-DE-FECHA-2026-12-22.md`):

- **Salidas → «Reprogramar»** (quien puede devolver, ver abajo): fecha nueva, causa, motivo para
  el cliente y, si ya se avisó por fuera, el día real, el canal y la prueba.
  Le llega un correo a cada persona que pagó con su liga
  `/caminante/cambio-de-fecha/<token>`: **va en la fecha nueva o recibe el
  100 %**. El silencio no es aceptación.
- **«Reembolsar o cancelar»** propone el 100 % (regla `cambio-fecha`) a quien no
  haya aceptado, y también se ofrece en salidas pasadas.
- **Cambiar de opinión:** quien pidió su devolución puede decir por escrito que
  sí va, mientras no se le haya devuelto (migración **0096**,
  `reprogramacion_sustituciones`; la bonificación por pagar se cancela). La
  respuesta que rige se lee por `conSustituciones`. Al revés es una cancelación
  normal. La casa confirma cada devolución **a más tardar el día hábil
  siguiente**; el cron lista las que faltan.
- **«Editar cupo y fechas» ya no mueve la fecha si hay reservas pagadas.**
- **Quién reprograma y devuelve** (Luis, 22 dic: «quiero que Catalina pueda
  ejecutar estas acciones»; migración **0097**): la casa, o el **equipo de una
  operadora de la casa con la facultad «Reprogramar y devolver»**
  (`devoluciones`), sobre las salidas de esa operadora. La prende sólo la casa
  en Equipo; una operadora externa y su equipo no la tienen (el dinero sale de
  la cuenta de la casa). Una sola puerta: `lib/auth/devoluciones.ts`
  (`quienDevuelve`, `devuelveEnSalida`; invariante 26). Cada acto del equipo
  le llega por correo a la casa (`notify-equipo.ts`). Pagar la bonificación y
  las liquidaciones siguen siendo sólo de la casa.
- Migración **0095** (`slot_reprogramaciones`, `reprogramacion_respuestas`, la
  función `reprogramar_salida`, bucket privado `cambio-de-fecha`). Cron
  `cambio-de-fecha` (diario): recordatorio y aviso a la casa.
- Código: `lib/cancelacion/cambio-fecha.ts` (puro, textos de legal),
  `cambio-fecha-servidor.ts`, `cambio-fecha-actions.ts`,
  `admin/salidas/Reprogramar.tsx`. Detalle en `.claude/rules/dinero.md`.

### Lo que falló al usarlo (30 dic 2026)

Luis abrió «Reprogramar» y «Reembolsar o cancelar» en el Izta, los botones se
quedaron apagados **sin decir por qué**, y devolvió tres reservas desde el
tablero de Stripe.

- ⚠️ **Un botón apagado dice qué le falta.** `lib/cancelacion/que-falta.ts`
  (puro): la MISMA lista apaga el botón y se le enseña a quien lo mira
  («Falta: la fecha nueva · por qué cambió»). En reembolsos, la propuesta de
  una salida que ya pasó es $0: faltan el monto y el motivo, y ahora lo dice.
- **Lo devuelto directo en Stripe se registra aquí.** El webhook marca el
  PAGO como devuelto pero no toca la reserva (puede ser un ajuste): la persona
  sigue con su lugar, en el roster y en los avisos. «Reembolsar o cancelar»
  enseña esas reservas (`lib/payments/por-fuera.ts`, puro) y
  `registrarDevolucionPorFuera` las cierra: comprueba la devolución contra
  Stripe, cancela el lugar, guarda el motivo y manda el correo. **No mueve
  dinero.** Si la salida ya se reprogramó y la reserva no aceptó, queda con la
  regla `cambio-fecha` y su bonificación, si le toca.
- **El orden es uno solo (legal, D33 §10, 30 dic):** primero se reprograma;
  en ese mismo paso, con «Ya se le avisó por fuera», se marca **quién ya
  respondió** (`lib/cancelacion/respuestas-por-fuera.ts`, puro; una reserva con
  su pago ya devuelto en Stripe nace marcada «pidió su devolución»); el aviso
  con las dos opciones sale **sólo a quien quedó sin respuesta**
  (`mandarAvisos` con `excepto`); y después se registran las devueltas por
  fuera. Registrar pregunta **por qué se devolvió**: por el cambio de fecha no
  se puede sin reprogramar antes; por otro motivo, sí. Sin fecha nueva no es
  reprogramación: la salida se cancela con su causa.
- ⚠️ Pendiente (necesita migración): los tres datos del documento de fuerza
  mayor de §11 (qué es, quién lo emitió, su fecha) y el aviso de la pantalla
  si el documento es posterior al aviso.

### Cuando el cambio lo pide el cliente (D33 §12, 30 dic 2026)

Luis: «el cliente me pidió reprogramar la fecha del 22 al 15 de enero. La
plataforma no me está dejando cambiar esa fecha». Las tres causas que había
eran mentira para ese caso. Cuarta causa: **«a petición de quien reservó»**
(`peticion-cliente`, migración **0099**).

- ⚠️ **Aquí se pregunta ANTES: registrar la petición NO mueve la fecha.** La
  petición del anfitrión vale por su reserva, no por las demás (LFPC 42). Cada
  reserva pagada responde «voy» o «no puedo»; la casa confirma con las
  respuestas a la vista y **ahí** se mueve (`confirmar_peticion_cambio` llama
  a la `reprogramar_salida` de siempre).
- **Reprogramar → «A petición de quien reservó»** (`admin/salidas/Peticion.tsx`,
  `PedirCambio`): quién lo pidió (de las reservas pagadas), el día, el canal
  (sólo escritos) y la captura. Sin motivo de texto libre. En el mismo paso se
  marca quién más ya dijo que sí por escrito; sin archivo propio se guarda el
  de la petición (el chat del grupo). Quien lo pidió recibe un acuse; el aviso
  con su liga sale sólo a quien falta.
- **«Petición de cambio de fecha»** (`PeticionAbierta`, en la cápsula): con
  todas en «sí», **«Confirmar el cambio»** y no hay dinero. Si no: **«La fecha
  se queda»**, o **«Cambiar sin esas personas»** (sólo grupo privado), que
  enseña ANTES lo que cuesta: 100 % a quien dijo «no puedo» y a quien no
  respondió, **más el 20 % sólo a quien no respondió**. Esas reservas quedan
  apuntadas en el cambio (`devolucion` / sin respuesta) y la devolución se
  confirma en «Reembolsar o cancelar» por la regla `cambio-fecha`, como
  siempre. Nunca las ventanas de cancelación.
- La liga es la misma dirección `/caminante/cambio-de-fecha/<token>`: si el
  token es de una petición, la página pregunta «voy / no puedo». Con la
  petición abierta se cambia de opinión en los dos sentidos: de «no puedo» a
  «sí voy», y **retirar el «sí»** («Ya no puedo en esa fecha», §12.8 d). Si lo
  retira quien pidió el cambio, sólo queda «La fecha se queda».
- ⚠️ **No todo «no puedo» quita el 20 %** (legal, §12.8 a): sólo el que es
  una elección informada: por la liga, o por escrito, con archivo, el mismo
  día o después del aviso que se le mandó. Uno por teléfono o anterior al
  aviso (el chat del grupo) se anota y rompe la unanimidad, pero a esa
  persona se le manda su liga y, si el grupo cambia sin que confirme, cuenta
  como sin respuesta: 100 % + 20 %. Lo decide la base
  (`peticion_respuestas.informada`, la calcula el trigger); en el código,
  `cuentaComo` / `faltaSuRespuesta` de `peticion.ts`.
- Quien paga con la petición abierta paga la fecha original y entra a la
  lista: el cron `cambio-de-fecha` le manda su aviso, recuerda un día hábil
  antes del plazo y le avisa a la casa cuando vence. El sistema nunca mueve la
  fecha solo.
- Código: `lib/cancelacion/peticion.ts` (puro, textos de legal comparados por
  una prueba), `peticion-servidor.ts`, `peticion-actions.ts`. Tablas
  `slot_peticiones_cambio` (una abierta por salida), `peticion_ligas`,
  `peticion_respuestas` (append-only; rige la última).
- ⚠️ **Sólo grupos privados de operadoras de la casa, por ahora.** Salida
  pública: legal pide cerrar la venta mientras se pregunta (§12.5) y esa
  puerta no existe en las cuatro vías de cobro. Operadora externa: falta
  registrar su «sí» por escrito (§12.6). La pantalla lo dice.
- Sin la 0099 la causa no se dibuja (`Salida.peticionDisponible`).
  **Aplicada el 30 dic 2026** (hash `796be4c3…6c5e970`; candados 64/64
  contra la base real, en un bloque que se revierte solo y que incluye
  confirmar con la `reprogramar_salida` de verdad).
- **Documentación de handover** (reprogramar, la petición, lo devuelto por
  fuera y quién devuelve, en un solo manual): Notion «Caminante · Cambio de
  fecha de una salida cobrada: reprogramar, la petición del cliente y lo
  devuelto por fuera (sistema)», en Caminante foundations, y el doc «Cambio de
  fecha de una salida cobrada (sistema)» en Drive `numan/CAMINANTE/`.
- El ensayo de la migración vive en un Postgres en memoria (PGlite, fuera del
  repo): registrar no mueve la fecha, las respuestas sólo van en un sentido,
  el 20 % sólo a quien no respondió, y los candados con NULL.

## Grupo privado con anfitrión nuevo y el flyer de una fecha (30 dic 2026)

Luis: «necesito poder abrir un grupo con un cliente no existente aún, y
obtener el flyer de la salida con la fecha para grupos privados».

- **«+ Agregar salida» → Grupo privado → «+ Persona nueva»**: nombre y celular
  o correo (con uno basta). `lib/grupo/anfitrion-nuevo.ts` (puro) valida;
  `abrirGrupoPrivado` le abre su ficha con la cascada de siempre (correo →
  celular; si ya existía, se usa ésa y se dice) y con ella el grupo.
- **El flyer de UNA salida**: `?salida=<id>` en `admin/print/[slug]` y
  `admin/social/[slug]` (`lib/experiences/flyer-de-salida.ts`). La portada
  dice sólo esa fecha y, si la salida es privada, el botón del cierre lleva a
  la liga del grupo y no a la reserva pública. Las ligas están en la cápsula
  de cada salida por venir y en el resultado de abrir un grupo, y son tres
  desde el 31 dic 2026 (Luis: «el pdf vertical y horizontal de esa salida con
  esa fecha»): **PDF vertical, PDF horizontal y Flyer para redes**
  (`admin/salidas/FlyerDeFecha.tsx`; las direcciones las arma
  `lib/experiences/flyer-ligas.ts`). Vale también para una salida cerrada: no
  para una cancelada ni una que ya pasó. Sin `?salida=` el flyer es el de
  siempre (todas las fechas abiertas).

## El texto que se firma (D35, 22 dic 2026)

Cada firma guardaba la experiencia, la fecha y una «versión» igual en casi
todas, pero **no el texto del deslinde**: para saber qué firmó alguien había
que mirar el deslinde de hoy, que pudo cambiar después.

- **Un solo armador**: `lib/legal/deslinde-texto.ts` (`textoDelDeslinde`, puro).
  El MISMO objeto dibuja `/caminante/deslinde/<slug>`, se serializa, se hashea
  (sha-256) y se guarda. Lleva la frase de la casilla y la de la firma
  (`deslinde-frases.ts`, que leen las dos pantallas) y ningún dato del
  participante. ⚠️ El orden de las llaves es parte de la huella: un campo
  nuevo es una forma nueva (`v: 2`), no un retoque.
- **Al firmar** (`submitRegistration`): la pantalla manda la huella de lo que
  enseñó; el servidor arma el texto vigente y compara ANTES de escribir. Si
  cambió, no hay firma: mensaje de legal, la pantalla vuelve a traer el
  deslinde y la casilla se desmarca. La huella que se guarda es la del
  servidor.
- **Migración 0098** (`deslinde_textos` por huella, append-only, con un CHECK
  que comprueba que la huella sea la del texto; `registrations.deslinde_huella`;
  `deslinde_constancias`). `lib/legal/deslinde-firmado.ts` es el lado servidor.
  **Aplicada el 23 dic 2026** (hash `79bb6d50…935ca37c`, candados 18/18):
  desde ese día cada firma nueva guarda su texto.
- **Documentación de handover:** Notion «Caminante · El texto que se firma: el
  deslinde y su huella (sistema)», en Caminante foundations, y el doc «El
  texto que se firma: el deslinde y su huella (sistema)» en Drive
  `numan/CAMINANTE/`. ⚠️ Al 30 dic 2026 ninguna firma tiene huella todavía
  (82 firmas, todas anteriores al 23 dic): falta comprobar la primera nueva.
- **Cada firma abre su texto**: `/caminante/deslinde/<slug>?firma=<id del
  registro>` (Mi espacio → «Ver documento»). Sólo la abre su dueño o la casa:
  dice cuándo firmó y qué eligió en lo opcional. Las firmas anteriores a D35
  enseñan la constancia de su experiencia («Texto vigente al …»). Los rótulos
  son de legal y viven en `deslinde-frases.ts`; una prueba los compara con su
  decisión.
- **La constancia se registró el 23 dic 2026**: 10 experiencias, 82 firmas,
  cuatro con la huella de su PDF. `GET
  /caminante/api/admin/deslinde-constancias` cuenta, `POST` escribe (una por
  experiencia, no se repite); sólo la casa, sin pantalla.
- **Tres experiencias publicadas conservan un PDF fijo como deslinde**
  (`recoleccion-de-hongos`, `ensenada-de-muertos`,
  `el-bosque-de-los-volcanes`; `/legal/deslinde-<slug>.pdf`): el PDF trae
  mucho más que sus cláusulas cortas, así que NO se pasan al generado hasta
  que legal lleve ese contenido a las cláusulas (D28 §4). En ésas la firma
  guarda las cláusulas de la pantalla y **la dirección y la huella del
  archivo**, no el marco generado. La tabla es
  `lib/legal/documentos-enlazados.ts`; ⚠️ **un PDF de deslinde no se cambia
  en su lugar** (invariante 28 compara los bytes en cada build): uno distinto
  lleva otro nombre. Un documento enlazado que no esté en la tabla no se
  puede firmar. `el-fondo-de-la-barranca` **ya usa el generado desde el 30
  dic 2026** (su PDF era el mismo texto; Luis lo aprobó ese día y se vació
  sólo `registration.waiverDocUrl`). Los PDF no se borran: son lo que firmó
  quien firmó antes, y el de la barranca sigue en `public/legal/` y en la
  tabla.
- **El checklist del Kit ya no pide un PDF** (`lib/kit/checklist.ts`, 30 dic
  2026): el renglón «Deslinde» está completo con registro activo y cláusulas,
  igual que `deslindeListo`. Antes dejaba en «parcial · sin documento (PDF)»
  a toda experiencia con el deslinde generado, que es el camino normal.
- ⚠️ **`listaParaPublicar` pide TRES cosas** (deslinde, encuesta y, desde D23,
  la política de cancelación), y el tercer campo es opcional en el tipo: quien
  arma el objeto a mano y lo olvida compila sin aviso. Del 17 nov al 31 dic
  2026 la tarjeta del catálogo decía «No vende» en las 12 publicadas y el
  formulario de la experiencia se negaba a publicar, las dos por eso. El
  invariante 29 revisa cada llamada con objeto literal.

## El expediente en tres momentos (23 nov 2026)

Convenio **v3.5 publicado el 23 nov** (Anexo B). Ya no se pide todo antes de
vender:

| Momento | Qué | Qué detiene |
|---|---|---|
| **Arranque** | constancia fiscal + identificación (y convenio y anexo firmados) | publicar y vender |
| **Antes de la primera salida** | póliza de responsabilidad civil, credencial del guía, permisos, certificados de terceros (la póliza de accidentes salió el 24 nov; ver `rules/operadores-connect.md`) | la SALIDA, no la venta |
| **30 días desde la firma** | Registro Nacional de Turismo | nada todavía (Caminante puede suspender) |
| **Se declara en el anexo** | planes, protocolos, bitácoras, equipo | nada: no se sube |

`lib/operadores/actividades.ts` (`Momento`, `momentoDeGeneral`,
`momentoDePropio`; la clasificación es de legal, D30) · `expediente.ts`
(`completo` y `faltanTotal` hablan del ARRANQUE; `paraSalir`, `rnt`,
`todoEntregado`) · `candado-actividad.ts` (publicar = arranque + anexo) ·
`para-salir.ts` (qué le falta a cada salida; lo enseña Salidas, la lista de Mi
alta y un correo diario a 14, 7, 3 y 1 día, cron `documentos-de-salida`) ·
`subconvenio-doc.ts` (marco **v3** del anexo, texto de legal generado desde su
archivo; una prueba lo compara) · **0094** `operator_no_aplica` (la operadora
declara que el permiso del INAH o de área protegida no aplica a sus salidas).
Detalle en `.claude/rules/operadores-connect.md`.

## El alta en cinco pasos: armar es libre (23 nov 2026)

Luis, recorriendo el alta como operadora: primero lo suyo («un taste chingón
de la página») y lo demás al final, «un tipo de freemium». La operadora nunca
le paga a Caminante: sólo la comisión por venta.

| Paso | Qué | Qué abre |
|---|---|---|
| 01 Tu marca | logo y colores (opcional) | su página con su cara |
| 02 Tu experiencia | alta rápida + «Ver mi página» | nada: es libre |
| 03 Tus documentos | constancia + identificación | — |
| 04 El convenio | una firma | PUBLICAR |
| 05 Tu cuenta de cobro | donde recibe su dinero | VENDER |

- `lib/operadores/pasos.ts` (puro): `PASOS`, `pasosHechos`, `pasoActual`. Los
  pasos NO son fila india: cada uno sabe solo si está hecho; «aquí estás» es
  el primero que falta. La solicitud y la llamada ya no son un paso: son la
  pantalla de quien espera respuesta y, después, un plegable al pie.
- **Experiencias se abre con el panel**, no con la firma: el candado
  `convenio` pasó de `bloquea: "armar"` a `"cobrar"` (`operadoras.ts`).
- ⚠️ **La regla que cumplía el menú cerrado se mudó a la puerta**: una
  operadora no se publica sola sin convenio (`candadosDe`,
  `publicaLaOperadora`; sólo al publicar por PRIMERA vez, una dispensa la
  abre). La casa sí puede publicar lo de una operadora sin convenio (D6).
- **La llamada sólo es forzosa con menos de un año** (`ALTA_LLAMADA=opcional`
  en Vercel desde el 23 nov; `llamadaObligatoriaPara`). Con un año o más la
  solicitud se aprueba al llegar y entra directo a su panel.
- **Al aprobar sale UN correo**, la bienvenida con el camino completo.
- **«Tus documentos ya están aprobados: sigue la firma»** (`emailConvenioPorFirmar`
  con `documentosAprobados`) sale desde `lib/operadores/aviso-convenio.ts`
  cuando se aprueba el documento que COMPLETA el arranque y no hay firma. Lo
  llaman los tres lugares donde un documento pasa a aprobado (`csf.ts`,
  `revision-ia.ts`, `resolverDocumento`). Sin estado: la marca es la
  transición (antes incompleto, ahora completo, según `armarExpediente`), así
  que una póliza aprobada después no lo repite. Calla si la casa no ha
  publicado convenio. Pendiente: avisar a quien YA firmó cuando se publica una
  versión nueva, y los casos en que el arranque se completa sin aprobar nada
  (elegir física/moral al final, reemplazar un opcional rechazado).
- El riel de cinco columnas vive en `mi-alta/pasos-css.ts`, fuera de la hoja
  generada de la lámina.
- **Del formulario al panel, sin escalas:** aprobada al llegar, la pantalla
  siguiente sólo pide contraseña y entra a Mi alta (`alta-directa.ts`; el
  correo viaja en cookie de una hora, nunca en la URL). Esa pantalla nunca
  tuvo su hoja de estilos: `opa-ok-css.ts`, verbatim del entregable.
- ⚠️ **Un rebote del layout a media navegación sin recarga deja la página EN
  BLANCO.** La operadora en su alta salía del login hacia el Panorama, el
  layout la rebotaba a Mi alta y Next dejaba el documento vacío (título
  «Mi alta», cuerpo en blanco). Quien tiene panel de operadora sale por
  `/caminante/entrar` (`puertaPorRol` en `lib/auth/destino.ts`), que resuelve
  el destino en un solo redirect. No se ve actuando como la casa con
  `?operadora=`: hay que entrar con la cuenta de la operadora.

## El espacio del grupo (27 oct 2026)

Una salida privada tiene su **espacio** en `/caminante/g/<token>`: la anfitriona
invita y ve quién entra; cada invitado entra con su cuenta (correo + contraseña
al instante, Google o Apple; celular pedido, no verificado desde el 7 nov),
aparta su lugar y firma. Código en `lib/grupo/`; reglas en
`.claude/rules/experiencias.md` («Salidas privadas»). **0073 APLICADA el 28
oct.** ⚠️ **7 nov 2026: se quitó el código de verificación del celular** —
dejaba fuera a toda persona nueva (ver `rules/experiencias.md`) y la liga
mágica por correo dejó de ser PKCE (`rules/auth-sesion.md`). El primer grupo
real es el de Miranda (Izta, 28–29 nov), abierto el 29 oct. Memoria:
`caminante-espacio-del-grupo`.

**Link de pago especial (29 oct 2026):** dentro de cada salida en Salidas, un
link con descuento en % o monto fijo para una persona, con el porqué escrito en
la reserva. **Desde el 3 nov** ese link (y el del cobro por WhatsApp) es una
**página de Caminante** `/caminante/pago/<token>` que manda a Stripe al tocar
«Pagar» y vuelve al deslinde; y hay **códigos de descuento por salida** (botón
«Código de descuento» en la cápsula de cada salida; **cada salida tiene los
suyos**, no hay catálogo en Recursos — Luis, 4 nov) que la persona teclea en
`/reservar`. Migración **0074** (ver `.claude/rules/dinero.md`).

## El panel de operadora (24 sep 2026)

⚠️ **numan es el SOFTWARE; Caminante es una OPERADORA** (de Druidas, igual que
Kéntro; Nomádika es la única externa). La pastilla de la cabecera es un
**sombrero por operadora** (cookie, 0069 `operators.propia`): cambia QUÉ SE
MIRA, nunca QUIÉN SOY (invariantes #22 y #23). Esto corrige la sección de
abajo, que decía «Caminante es la PLATAFORMA; NUMAN es una operadora».

**Mi alta** está en producción con los cuatro pasos de la lámina «Panel
Operadora» (nos conocemos · expediente por actividad en acordeones · convenio
con firma dentro · armar y cobrar con los seis candados), el panel punteado
mientras el alta no cierra (#24), la casa actuando por cada operadora con
`?operadora=`, y **sin la palabra «Stripe» en ninguna pantalla** (#25). El alta
de la cuenta de cobro DENTRO de la plataforma está construida y **apagada**
(`COBRO_EN_PLATAFORMA`, ver `.claude/rules/operadores-connect.md`).

Documentación de handover: Notion «Caminante · Panel de operadora: alta,
expediente y cobro (sistema)» y el doc homónimo en Drive `numan/CAMINANTE/`.

**El equipo (0070 + 0071, 26 sep 2026):** tercer rol `equipo` con facultades
que la casa prende y apaga, pantalla de la lámina «Equipo» en producción, y el
libro de atribuciones (`staff_atribuciones`): tomar es actuar, todo se
transfiere, el pago congela `vendedor_id`. **Rendimiento** (27 sep): pestaña
dentro de Equipo sólo para uno@numanhub.com; comisiones DERIVADAS (10% numan
por tramo del libro, 3% Caminante por grupo cerrado); lo sin dato sale «sin
registro», nunca $0. Ver `.claude/rules/auth-sesion.md`.

⚠️ **La facultad «Operar en campo» SÍ se comprueba desde el 22 dic 2026**
(legal, D34 punto e). Decía dar «los rosters completos, con los datos médicos»
y nadie la miraba: cualquier persona del equipo de una operadora abría la
lista con salud. Una sola puerta, `lib/auth/salud.ts` (`alcanceVeSalud`): la
casa, la operadora dueña de la cuenta, o su equipo con `campo`. `fetchRoster`
empieza por ella (de ahí salen pantalla, impresión, CSV y panel-app) y las
ligas «Ver roster» no se dibujan sin ella (invariante 27). El día del cierre
no le quitó acceso a nadie: la única persona de equipo con operadora ya la
tenía.

Documentación de handover del roster y de la salud (quién la ve, por dónde
sale y cuánto se conserva): Notion «Caminante · El roster y los datos de salud:
quién los ve (sistema)», en Caminante foundations, y el doc «El roster y los
datos de salud: quién los ve (sistema)» en Drive `numan/CAMINANTE/`.

## Cuánto viven los datos de salud (D34, 31 dic 2026)

Ningún proceso borraba datos de salud: el perfil vivo se quedaba para siempre
y la lista de una salida de hace seis meses enseñaba las alergias de quien fue
igual que la de mañana. La regla es de legal (D34 en
`design/legal/DECISIONES-LEGAL-FISCAL-2026-11-11.md`):

| Qué | Regla |
|---|---|
| «Contenido de salud» | Seis campos: tipo de sangre, padecimientos, medicamentos, alergias, restricciones alimentarias y condición física. El contacto de emergencia y el bloque de la aseguradora **no** lo son y no se tocan |
| Perfil vivo (titular y acompañantes) | Se borra **tres días naturales** después de que termina la salida; antes si la reserva se cancela; no mientras la persona tenga otra salida en uso |
| Copia del registro firmado | **No se vacía: se bloquea** desde ese mismo día. La lista ya no la enseña, tampoco a quien operó |
| A los dos años del fin de la salida | Los seis campos de la copia se suprimen y queda la fecha (`registrations.salud_suprimida_at`) |

- **La regla es pura**: `lib/salud/retencion.ts` (plazos, `enUso`,
  `copiaBloqueada`, `planDeRetencion`, las frases de legal). El servidor lee,
  la regla decide, el servidor escribe (`retencion-servidor.ts`).
- **El contenido se quita en `fetchRoster`, no en la pantalla**: de esa
  consulta salen la pantalla, la impresión, el CSV y el roster del teléfono.
  Bloqueada, cada persona dice «Capturó su perfil de salud el {fecha}. El
  contenido ya no se muestra.» o «No capturó perfil de salud.» («capturó» =
  hay registro firmado suyo; no dice si declaró algo). El contacto de
  emergencia se sigue viendo. ⚠️ `fetchRoster` traía la tabla `registrations`
  ENTERA, con la copia de salud de todas las salidas, para quedarse con las de
  una: ahora pide sólo las de esa salida.
- **Abrir una copia bloqueada**: sólo la cuenta de la casa, en el roster de la
  salida («Copias bloqueadas · sólo la casa»), con un motivo de lista cerrada
  (reclamación o incidente de esa persona · requerimiento de autoridad ·
  solicitud de la propia persona). `abrirCopiaBloqueada`
  (`lib/salud/apertura-actions.ts`) escribe `salud_aperturas` **antes** de leer;
  sin bitácora no se enseña nada. Ni la operadora, ni «Operar en campo», ni
  «Reprogramar y devolver» la abren. La persona sí lee lo suyo (RLS propia).
- **Cron `salud`** (diario, 8:30 CDMX): borra perfiles, suprime las copias que
  cumplieron dos años (`suprimir_salud_de_registro`) y manda el correo de
  cierre («{experiencia}: la salida terminó», texto de legal) a quien pudo
  abrir la lista: la casa, la operadora con panel y su equipo con «Operar en
  campo». El correo sale el día siguiente al fin, una vez por fecha
  (`experience_slots.salud_aviso_de`; una salida reprogramada vuelve a avisar).
  Cada corrida deja una fila con números en `salud_retencion_corridas`.
  `GET /caminante/api/admin/salud-retencion` (sólo la casa) dice qué haría hoy
  y qué hizo la última vez: números, nunca contenido.
- **Migración 0100**: `registrations` sigue append-only y admite **un solo
  UPDATE**: el que deja la fila igual salvo los seis campos en nulo y la fecha
  puesta, y sólo si la salida terminó hace dos años o más. Lo comprueba el
  candado, no el código. `salud_aperturas` sólo acepta un correo de
  `admin_whitelist`.
- ⚠️ **Sin la 0100 el cron no borra nada** (lo primero que hace es leer su
  tabla de corridas) y la casa no puede abrir copias; el bloqueo en la lista
  sí rige desde que el código está en producción, porque no depende de la base.
  **La primera corrida es el borrado de lo acumulado** (irreversible): por eso
  la 0100 la aprueba Luis con el conteo a la vista.
- ⚠️ **Los textos definitivos (cláusula 15, «Datos personales» y la línea del
  aviso de privacidad) NO han entrado.** Son de legal, están en D34, y entran
  cuando el mecanismo ya esté corriendo: legal cambia `DESLINDE-ESTANDAR` en
  el mismo ciclo en que código los transcribe (una prueba los compara).
- Invariante 30: `fetchRoster` quita la salud bloqueada, la apertura va casa →
  bitácora → contenido, el cron no borra sin la migración, y nadie más toca
  `medical_snapshot`.
- El ensayo de la 0100 vive en un Postgres en memoria (PGlite, fuera del
  repo): 82 candados, entre ellos que la supresión no pasa un día antes de los
  dos años y que no se puede aprovechar para cambiar otra cosa de la fila.

## El panel de la PLATAFORMA (28 ago 2026)

**Caminante es la PLATAFORMA; NUMAN es una operadora — la propia.** Una pastilla
en la cabecera cambia de sombrero, y el sombrero se DEDUCE de la ruta (`x-ruta`),
no llega por prop: con prop, una pantalla nueva que olvidara pasarla se dibujaría
con el nav del otro sombrero y se vería normal.

    Caminante → /caminante/admin/plataforma · Panorama · Experiencias ·
                Comunidad · Recursos
    NUMAN     → /caminante/admin (el de siempre) · Panorama · Experiencias ·
                Comunicación · Comunidad · Recursos · Salidas

Paralelos a propósito: lo que cambia no es dónde vive cada cosa, es la unidad.
Con NUMAN, Comunidad son los clientes; con Caminante, las operadoras.

⚠️ **SOLICITUDES YA NO EXISTE.** Traía cuatro tipos revueltos y dos no eran de
NUMAN: aprobar una operadora y abrir un panel son de la casa → Pipeline de
Caminante. El cliente que pide fecha y el embajador → ARRIBA del tablero del CRM
de NUMAN (`comunidad/PorContestar.tsx`), que es donde acaban convertidos en
tarjeta. Una bandeja aparte es una pestaña que hay que acordarse de visitar.

**Experiencias se ordena por ESTADO DE VIDA, no por nombre.** El grupo que
justifica la pantalla es «en el aire»: publicada y sin fecha futura. Se ve viva
—está en el sitio y tiene histórico— y nadie puede reservarla.

**En Recursos, tres de los cinco bloques son HUECOS MARCADOS a propósito**: no
hay tabla de proveedores de la plataforma (la `providers` que existe es del
andamio viejo del marketplace), ni de impuestos, ni del expediente. Se dice en
pantalla en vez de rellenarse.

⚠️ **AL TRANSCRIBIR UN ENTREGABLE, VERIFICA ESTILOS COMPUTADOS, NO EL DOM.** La
pastilla salió a producción rota: el entregable la dibuja con `<button>`, aquí
tiene que ser `<Link>`, y las cuatro reglas apuntaban sólo a `button` — los `<a>`
quedaron sin una sola regla («NUMAN» invisible, oscuro sobre oscuro). El DOM
estaba perfecto. Y antes de escribir cada pantalla, **compara las clases que vas
a usar contra admin-css.ts**: en la segunda tanda seis eran inventadas por mí.

**Pendiente conocido:** ningún operador tiene `convenio_firmado_at`; independizar
el DNS de Squarespace. La operadora de la casa se llama `numan-caminante` y
debería llamarse sólo «Numan».
