---
paths:
  - "src/lib/experiences/**"
  - "src/lib/registration/**"
  - "src/lib/feedback/**"
  - "src/app/caminante/experiencias/**"
  - "src/app/caminante/admin/experiencias/**"
  - "src/app/caminante/admin/eventos/**"
  - "src/app/caminante/registro/**"
  - "src/lib/destinos/**"
---

# Experiencias, deslinde y salidas

## REGLA DE PRODUCTO: el formulario CREA, el dashboard OPERA

Contenido y fechas/cupo se crean y editan **solo** en el formulario de experiencia
(`/admin/experiencias/nueva` o `[slug]`). El dashboard **solo opera**: ocupación,
cerrar/reabrir ventas, operador, publicar.

**No agregues mini-forms de creación al panel.** Nada debe nacer vacío. Camino
único de fechas: `saveExperienceSlots` — las salidas quitadas del form **se
CIERRAN, no se borran**.

⚠️ El modo edición **solo carga salidas ABIERTAS**. Si entraran las cerradas, cada
guardado las re-abriría: fechas que resucitan.

## El alta rápida es la puerta por defecto (19 nov 2026)

`/admin/experiencias/nueva` abre **`AltaRapida.tsx`**: 5 tarjetas y 17 campos
con lo que hace falta para VENDER (el mínimo de la oferta que fijó legal, D27):
nombre, dónde, estado, actividad, descripción, portada y fotos, qué incluye y
qué no, hora de inicio y término, exigencia, edad mínima, precio, cupo,
política de cancelación y, opcional, la primera fecha con su punto de
encuentro. El editor completo (17 secciones, 134 campos) sigue en
`/experiencias/nueva?completo=1` y es a donde lleva «Agregar más detalle».

- **`lib/experiences/corta.ts`** (puro): `faltantesDeCorta` dice TODO lo que
  falta junto y en orden; `experienciaDesdeCorta` arma la `Experience`
  completa con el mismo modelo (`page.blocks` vía `buildBlocks`), en borrador.
- **Se pone solo:** el contacto de quien crea, la encuesta estándar prendida,
  el renglón «Seguro de accidentes durante la salida», los títulos de bloque.
- **`datosOferta`** (hora, exigencia, edad mínima) vive en la experiencia y la
  ficha lo enseña junto a las fechas, en escritorio y móvil.
- **El flyer llena el formulario** (23 nov 2026): la primera tarjeta es
  «¿Ya tienes tu flyer o tu itinerario?» (`LlenarConFlyer.tsx`). Sube PDF o
  imagen, o pega el texto; `lib/ai/prellenar-corta.ts` lee 16 datos con salida
  estructurada (unos 10 s; mismo endpoint que el pre-llenado largo, con
  `forma=corta`) y `lib/experiences/prellenado-corta.ts` (puro, con pruebas)
  decide qué entra: **sólo campos vacíos, sólo con la forma que el formulario
  exige, nunca inventa**, y dice qué llenó y qué falta. Las fotos no salen del
  flyer: se suben aparte.
- **`corta-actions.ts`** sólo encadena: `saveExperience` → `crearSalida`.
  Publicar pasa por `setExperienceStatus` y los candados de siempre.
- ⚠️ **La casa ELIGE de qué operadora es** (23 nov 2026): la primera tarjeta
  trae «De qué operadora es», sin opción puesta por omisión, y la acción no
  guarda sin ella (`duenaElegida` en `saveExperience`, sólo para la casa y
  sólo al crear). La primera prueba en producción dejó un borrador sin dueña
  que no aparecía en «Experiencias», porque el panel de la casa se recorta por
  el sombrero. No se toma del sombrero: el invariante #22 vigila también
  `corta-actions.ts`. El contacto y la variante de seguro salen de la
  operadora elegida. Una operadora no ve la pregunta: la suya nace suya.
  El editor completo (`?completo=1`) sigue naciendo sin dueña para la casa.
- ⚠️ **El deslinde estándar es texto de LEGAL** (D28;
  `lib/legal/clausulas-estandar.ts`, transcrito de
  `design/legal/DESLINDE-ESTANDAR-2026-11-19.md` y comparado por una prueba):
  16 obligatorias + 2 opcionales + las adicionales de la actividad. Dos
  variantes que salen de un HECHO: **seguro** y **menores** (según la edad
  mínima). El renglón «Seguro de accidentes durante la salida» de la página
  sigue la misma variante: no se promete un seguro que no hay.
  ⚠️ **Desde el 24 nov 2026 toda experiencia de una operadora nace «con
  seguro», y las de la casa «sin»** (`quienCrea` en `corta-actions.ts`).
  Decisión de Luis: el seguro se asume por la norma de turismo («no se puede
  tener el NOM TUR sin una póliza»), y la póliza de responsabilidad civil y
  gastos médicos —la que la plataforma sí pide antes de la primera salida—
  cubre los accidentes; por eso ese mismo día salió del expediente la póliza
  de accidentes aparte. Ya no depende de `convenio_firmado_at`: con el alta
  en cinco pasos la experiencia se arma antes de firmar y esa condición
  dejaba «sin seguro» a la primera de toda operadora. ⚠️ Legal había fijado
  horas antes «nadie nace con seguro» (D31, Sexta §2 bis de la v3.6
  preparada): lo de Luis es posterior y manda; los textos los alinea legal.
  Las 17 actividades del catálogo tienen sus adicionales **menos
  paracaidismo, a propósito**: legal no leyó la regulación aeronáutica y esa
  experiencia sólo se publica con la carta propia de la operadora fusionada
  (editor completo); en el alta rápida nace con el deslinde apagado. Código no
  redacta cláusulas ni copia las de otra experiencia.
- **El documento de una experiencia nueva lleva el marco corregido**
  (`registration.marco = 2`, `seccionesDelMarco2`): el encabezado nombra a
  quien vende según D22 (`renglonesDeQuienOrganiza`), la sección de seguro
  sigue la cláusula 9, «Deslinde de responsabilidad» pasa a «Asunción de
  riesgos y responsabilidad» y «Datos personales» es la sección nueva de legal
  (salud con consentimiento expreso, correo del aviso de privacidad). **Las publicadas conservan el marco de siempre**:
  cambiarlo pide versión nueva de su deslinde y aprobación de Luis (D28 §4).
- La hoja de estilos y las piezas del formulario (`form-base.ts`,
  `form-piezas.tsx`) se sacaron del editor completo para que las dos pantallas
  usen las mismas, no una copia.

## «Prendido TODO antes de publicar»

`listaParaPublicar(exp)` (`lib/experiences/flujo-venta.ts`) es el candado ÚNICO de
publicar y lo consultan **los dos caminos** (el form y `setExperienceStatus` — este
último era el bypass del gate).

- **`deslindeListo`** = `registration.active` && ≥1 cláusula && **`waiverDocUrl`
  presente**. Quien firma SIEMPRE debe poder leer el PDF.
- **`encuestaLista`** = activa && ≥1 categoría && `locationLabel`.

⚠️ **El deslinde también bloquea COBRAR** (`createCheckout` rebota
`?error=deslinde`). La encuesta **no** bloquea cobrar: una venta con la encuesta
apagada no le hace daño al cliente. El candado va en publicar.

## El deslinde del operador se FUSIONA con el nuestro

Casi todo operador con oficio ya trae su carta, escrita por alguien que conoce su
terreno. `lib/ai/fusionar-deslinde.ts` la concilia con la nuestra, en este orden:

1. La cláusula está en **las dos** → se queda **la suya**, con su redacción.
2. Solo la tenemos **nosotros** → se conserva.
3. Solo la tiene **él** → se agrega.

**Es una UNIÓN, nunca una intersección**, y hay un candado numérico: si la fusión
devuelve MENOS cláusulas de las que entraron, se rechaza entera. Un modelo que
«consolida» viñetas para acortar la lista produce un deslinde más débil que se lee
perfectamente razonable — esa es justo la forma en que esto podría hacer daño.
Invariante #11 lo protege.

⚠️ **Las CONTRADICCIONES no se resuelven solas.** Si su carta dice que el operador
provee seguro de gastos médicos y la nuestra declara que no se provee, no hay
fusión posible: hay una decisión de riesgo. Salen en `registration.waiverConflictos`
y el formulario las muestra en rojo.

El marco genérico E–J de `deslinde-doc.ts` (quién es el Organizador, el límite de
responsabilidad al monto pagado, datos personales, aceptación electrónica) **no
entra a la fusión**: no describe la actividad, define quién responde ante quién.

**Se sube desde tres lugares**, y los tres van al mismo endpoint: arriba del
formulario (junto al itinerario), en las secciones de deslinde y encuesta, y una
vez en el onboarding del operador (`operators.documentos`, 0043) — de ahí sirve
para todas sus experiencias con «usar el que ya subiste».

## Las cláusulas son objetos, y hay UN solo lector

`lib/legal/clausulas.ts`. Cada cláusula lleva `texto`, `obligatoria` y `origen`
(`casa` | `operador` | `fusion`). Las cadenas sueltas guardadas hasta el 26 ago
siguen siendo válidas — el lector las normaliza, por eso no hubo migración de datos.

**`obligatoria: false` solo para lo que el participante ELIGE** (uso de imagen,
boletín). El documento maestro lo plantea como una elección; listarlo con el mismo
peso que la liberación de responsabilidad le decía a quien firma que acepta todo o
no entra. En el registro solo se marca lo opcional: marcar las dos cosas convierte
la lista en un tablero de etiquetas y la distinción se pierde.

⚠️ **No leas `waiverClauses` a mano.** Con dos normalizadores las dos formas se
separan y vuelve el bug.

## El precio que se MUESTRA y el que se COBRA

`v2.tariff.price` es texto de portada; `price.amount` (o el `priceTier` más barato)
es lo que Stripe cobra. **No se sincronizan solos** —cuál de los dos está bien lo
decide quien vende— pero el formulario avisa cuando difieren y ofrece igualarlos en
un clic. Con Stripe en LIVE, divergir en silencio es dinero real.

## Contacto base: quien NO va en la salida

`Experience.baseContact`. Quien guía está donde ocurre el problema y muchas veces
sin señal; tiene que haber alguien afuera con el itinerario y la lista de
participantes. Sale como **sección propia** del deslinde generado (no como una
viñeta más): quien lo busca está en una emergencia y no va a leer la lista entera.

## El contacto de una experiencia es el de QUIEN LA OPERA

Dos capas, y hacen falta las dos:

- **Al crear**: `emptyExperience(dueno)` siembra `email`/`instagram`/`whatsapp` del
  operador que está dando de alta.
- **Al renderizar**: `fetchOperatorContactoForExperience` resuelve el bloque de
  cierre contra la ficha del operador dueño (`contactosDe` en el template).

Sembrar no bastaba: las páginas ya guardadas —la de Nomádika, en producción—
seguían invitando a escribir a `uno@numanhub.com` y a seguir a `@somos.caminante`,
porque el contacto se había copiado como texto dentro de la página. Resolviendo al
renderizar se corrigen solas en cuanto el operador captura sus datos, sin volver a
editar experiencia por experiencia.

Solo se sustituyen las tres etiquetas que el sistema conoce (WhatsApp · Email o
Correo · Instagram) y solo si el operador tiene ese dato; lo demás queda como está,
porque alguien lo escribió a mano.

## «Para tu seguro» es OPCIONAL y por experiencia

`registration.insurance`, y **nace apagado**. Prendido, el registro pide el
expediente que la aseguradora necesita: sexo, nacionalidad, CURP, identificación,
**domicilio** (`medical_profiles.address`, 0043), ocupación y beneficiario.

Apagado no se pide nada de eso, y esa es la razón de que exista el interruptor: son
ocho campos de datos personales y pedírselos a alguien que va a caminar cuatro
horas a un bosque, sin póliza detrás que los use, es recolectar datos sensibles sin
motivo. Donde sí hay póliza, sin el expediente no se puede dar de alta al
participante.

⚠️ Este bloque se anunciaba en la vista previa del admin **sin existir en el
formulario público**. Las tres superficies —vista previa, escritorio y teléfono—
se renumeran solas según el interruptor; si se toca una, se tocan las tres.

## El roster abre FICHA por persona

`RosterTabla.tsx`. La tabla resume para poder barrerla; la ficha es para cuando hay
que ACTUAR: llamar, escribir, o leerle a un médico lo que esa persona declaró. El
teléfono ya venía en la consulta y no se dibujaba en ningún lado, y alergias,
padecimientos y dieta se concatenaban en una sola celda.

⚠️ **La fila de detalle se renderiza SIEMPRE y se esconde con CSS**, nunca con un
`&&` de React. Es lo que hace que al **imprimir** salgan todas las fichas abiertas:
el guía se lleva la hoja al cerro, donde no hay a quién darle clic. Con render
condicional, imprimir daría una hoja con los datos que de verdad hacen falta
escondidos.

Un acompañante no es `contacts`: no tiene teléfono ni correo propios y la ficha lo
dice con todas sus letras en vez de quedarse en blanco.

**De dónde salieron las dos reglas:** Enyd pagó 2 lugares de una experiencia
publicada **sin deslinde activo**, y la pantalla de éxito prometía un correo que no
existía. Y la salida de hongos del 26 jul viajó con **18 personas y nadie recibió
encuesta** — la casilla nacía apagada, ningún gate la exigía, y el único síntoma
fue el silencio.

## La salud deja de mostrarse tres días después de la salida (D34, 0100)

`fetchRoster` quita los seis campos de salud de la copia firmada cuando la
salida terminó hace tres días o más (`copiaBloqueada` + `sinSalud`, en
`lib/salud/retencion.ts`), y `RosterTabla` enseña en su lugar la frase de legal
(`saludNota`). Se quita en la consulta y no en la pantalla porque de ahí salen
también la impresión, el CSV y el roster del teléfono. El contacto de
emergencia sí se sigue viendo. La casa abre una copia bloqueada desde esa
misma pantalla, con motivo y bitácora (`CopiasBloqueadas.tsx` →
`abrirCopiaBloqueada`). Regla completa en CLAUDE.md, «Cuánto viven los datos
de salud». **Una pantalla nueva que enseñe salud usa `fetchRoster`; no lee
`medical_snapshot` por su cuenta** (invariante 30).

## Las TRES cuentas de una salida

| Cuenta | Qué es | De dónde |
|---|---|---|
| **Lugares pagados** | lo que se cobró | Σ `reservations.num_people` |
| **En la lista** | quién sube al cerro | filas del roster (titular + acompañantes) |
| **Deslindes** | firmas reales | `registrations` por RESERVA |

`fetchRoster` devuelve las tres (`lugaresPagados`, `titulares`, `firmados`).
**No cuentes sobre `rows`.** Contar firmas sobre las filas daba «6/6 con
deslinde» donde había cuatro firmas — y un guía que lo lee cree que tiene seis.

⚠️ **«En la lista» puede pasar de «lugares pagados»**: un titular puede capturar
más participantes de los que compró. Se AVISA con las dos salidas (cobrar el
lugar, o corregir la reserva); **no se cuadra bajando un número en la consulta**.

## Editar una salida vive en Salidas

«Editar cupo y fechas» en el pie de la cápsula, reusando `updateSlot` — la misma
acción del panel móvil. Al sacar las fechas del formulario de experiencia, el
cupo de una salida ya creada se quedó sin editor en escritorio: el teléfono
podía y la computadora no.

⚠️ **Con reservas pagadas, la fecha NO se mueve desde «Editar»** (22 dic 2026,
D33 de legal): `updateSlot` lo rechaza y manda a **«Reprogramar»**, que deja
escrito de cuál fecha a cuál y por qué, le avisa a cada persona y le deja
elegir entre ir en la fecha nueva o recibir el 100 %. Nació del Izta del 28–29
nov: se movió por fuera, aquí pasó como «hecha», se cerró sola y le mandó la
encuesta «¿cómo te fue?» a ocho personas que no habían viajado. Detalle en
`rules/dinero.md` («Reprogramar»).

## Fechas: el fin nunca antes del inicio

Una salida de volcanes tenía `ends_at` en **julio** para un viaje de agosto. Como
`ends_at` dispara la encuesta (+24h), con la encuesta activa les habría llegado
«¿cómo te fue?» a 6 clientes que aún no viajaban. Hay guard en **los tres** caminos
que escriben `ends_at`.

**Las salidas vencidas se cierran solas** (cron `cerrar-salidas`, 8am CDMX). El
corte es por **`starts_at`, no `ends_at`**: una salida de Oct 8-11 no se vende el 9,
el grupo ya va en camino. Cerrar **no borra** — se reabre desde el dashboard.

## Salidas privadas: el espacio del grupo (27 oct 2026)

Su liga es **`/caminante/g/<access_token>`** (el espacio del grupo, estilo viaje de
Airbnb), no la página de la experiencia. `?grupo=<token>` sigue vivo en `/reservar`
y en la página de la experiencia. **Sanitiza SIEMPRE con `cleanGrupoToken`** antes
de un filtro PostgREST. Los puntos que filtran `visibility='public'`:
`fetchOpenSlotsForTemplate`, `fetchPublicAvailability`, `/reservar` y el picker del
deslinde. El form de experiencia no las ve ni las toca.

Código en `lib/grupo/` y `app/caminante/g/[token]/`; esquema en la **0073**
(`anfitrion_contact_id`, `fecha_limite`, `minimo` en la salida; `grupo_lugares`;
`codigos_celular`; `contacts.phone_verified_at`; `crm_cards.origen='grupo'`).

- **Nadie entra sin cuenta, y la cuenta pide celular y correo.** La cuenta
  nace AL INSTANTE con correo + contraseña (`auth.admin.createUser` confirmada +
  `signInWithPassword` en el mismo request), o con Google/Apple; el celular se
  pide y se guarda **sin verificar**. ⚠️ Hasta el 7 nov 2026 había un código de
  seis dígitos mandado por correo que «canjeaba una liga mágica»: para una
  persona NUEVA el token que generaba `generateLink` era de ALTA SIN CONFIRMAR
  y el canje como `magiclink` lo rechazaba siempre («invalid or has expired»);
  27 códigos pedidos en una semana, casi ninguno entró, y nadie podía pagar
  Volcanes. `codigos_celular` y `contacts.phone_verified_at` quedan en la base
  sin que nadie los escriba (quitarlos es una migración de Luis). Verificar el
  celular vuelve cuando haya número real de WhatsApp, como paso aparte, nunca
  como candado para entrar.
- **«Entré» es una fila; «pagué» y «firmé» se DERIVAN** de `reservations` y
  `registrations`. No escribas estados.
- **Apartar y «pagar por alguien más» pasan por `/reservar`** con `lugar` /
  `cubre`; `createCheckout` los valida contra `grupo_lugares` de ESA salida, y el
  webhook liga la reserva (`lib/grupo/pagos.ts`). La fecha límite se cumple en
  el cobro, pero se lee aparte y best-effort (un deploy adelantado a la 0073 no
  puede tumbar todos los cobros web).
- **Al vencer la fecha límite nada se cancela solo**: el cron avisa a la casa y
  la operadora decide (mover la fecha, bajar el mínimo o cancelar).
- La anfitriona recibe A1 («eres la anfitriona») y A2 (el texto para reenviar) al
  pasar su tarjeta a Interesado; la nota del tablero dice por dónde salió. Si la
  salida ya existía antes (como la de Miranda), el botón **«Mandarle su liga al
  anfitrión»** del bloque «Su espacio» hace lo mismo: pone anfitrión, fecha
  límite, su lugar, y manda A1/A2. Por WhatsApp no sale solo (sin número real):
  se abre `wa.me` para que la casa lo mande.
- **El login del admin en un preview** (para probar con la base real): pedir
  «Enviar enlace por correo» DESDE el preview y abrir el link del correo con el
  host cambiado al del preview. Desde el 7 nov la liga ya no es PKCE
  (`lib/supabase/otp.ts`): se canjea desde cualquier host y navegador.
- **Los previews cobran con Stripe TEST** (`buy.stripe.com/test_…`): las env
  vars de Preview en Vercel no son las de Production. Un link generado ahí no
  cobra dinero real; uno generado en producción, sí.

## Link de pago especial (29 oct 2026)

Dentro de la cápsula de cada salida en Salidas: «Link de pago especial»
(`admin/salidas/LinkEspecial.tsx` → `lib/payments/link-especial.ts`). Descuento
en % (1–99) o monto fijo (≥$10, ≤ lista) para UNA persona, con el porqué
obligatorio. Nace como reserva `requested` (canal `admin`, `notes` = «Precio
especial (…): motivo · lista $X · cobra $Y») + Payment Link de Stripe con
`precio_especial=1` y `precio_lista_mxn` en metadata; paga → el webhook de
siempre (`finalize-reservation`) la confirma. **No aparta lugar hasta pagar.**
La comisión se calcula sobre lo cobrado (regla del 27 ago). «Cancelar» en
«Links de pago sin pagar» cancela la reserva (y apaga el Payment Link viejo si
la reserva era de antes del 3 nov).

**Desde el 3 nov 2026 el link es una página de Caminante**, no Stripe:
`/caminante/pago/<token>` (`reservations.pago_token`, 0074). Explica qué se
paga (lugares, precio de lista tachado, total), «Pagar» crea la Checkout
Session (`lib/payments/pagina-pago.ts`) y al volver cae en la pantalla de éxito
con «Firmar mi deslinde». Pagada → «este pago ya está hecho» + deslinde;
cancelada o salida cerrada → contacto de la operadora. Un Payment Link **no
caducaba**; la página tampoco, pero sí deja de cobrar si la salida se cierra.

## Diseño v2 data-driven

`Experience.page.blocks` = arreglo ordenado de bloques tipados. La plantilla
`ExperienceTemplateV2.tsx` los renderiza contra CSS y script **extraídos VERBATIM**
del HTML (`template-v2-css.ts`, `template-v2-script.ts`, byte-idénticos). **Si el
diseño cambia, RE-EXTRAER del HTML — no editar a mano.**

Los `.html` en `public/landing/experiencias/` son **respaldo y fuente del diseño**,
ya no se sirven.

⚠️ **El copy de la página NO lleva fechas, conteos ni temporada.** Las fechas reales
viven SOLO en las date-cards, llenadas desde la BD. El resto del copy es atemporal.

## La IA solo PRE-LLENA

`lib/ai/prellenar.ts` + `aplicar-prellenado.ts`. **Merge NO destructivo: jamás pisa
con vacío**, preserva fotos por índice. Lo que falte queda vacío + reportado en
`notas` — **nunca se inventa**. El humano revisa y guarda.

Las categorías cerradas (estado, moneda, lens key) se **normalizan**, y los campos
de patrón se estampan por índice — no se le piden a la IA.

## Guardas que ya salvaron datos

- **`saveExperience` bloquea guardar sobre un slug existente** salvo que sea el que
  se edita o el admin confirme. El upsert por slug pisaba experiencias completas —
  casi pasa con `recoleccion-de-hongos` (Amecameca vs Xalatlaco, con ventas reales).
- **`guardarMedicoAction` FUSIONA** sobre el perfil actual. Sin el merge se
  borrarían CURP/género/beneficiario capturados en el deslinde. No lo quites.
- **Empalme de contacto**: si el contacto de la reserva aún no tiene correo, se
  **completa ese** en vez de crear otro. Si no, quedan dos fichas de la misma
  persona y un roster que no cuadra.

## El expediente de la operadora (9 nov 2026, Luis en vivo con Nomádika)

- **Física o moral se pregunta ANTES** del expediente (`mi-alta/TipoPersona.tsx`);
  sin respuesta no se enseña la lista y el expediente no cierra.
- Lo general (`GENERALES` en `lib/operadores/actividades.ts`): RNT · identificación
  (vigencia **por año**, `vencePor:"anio"`, se guarda el 31 dic) · identificación de
  quien opera (opcional) · acta constitutiva (sólo morales, **opcional**) · CSF
  (**no vence**) · póliza RC (anual o por integrante por día) · póliza colectiva de
  accidentes y enfermedades. **Salieron** primeros auxilios (va en la credencial de
  guía SECTUR), protocolo, inventario del botiquín y bitácora: el botiquín es una
  **declaración** en el anexo por actividad (marco v2, `subconvenio-doc.ts`).
- **La subida va directo al bucket** con liga firmada (`prepararSubida` →
  `uploadToSignedUrl` → `registrarSubida`). Antes pasaba por la server action,
  que corta en 1 MB: la foto de una INE tumbaba la página («Application error»).
- **La CSF se lee sola** al subirla (`lib/operadores/csf.ts`): IA (RFC, fecha de
  emisión, idCIF, señales de manipulación) + **validador público del SAT** con
  `idCIF_RFC`. Se avisa si tiene más de 90 días (decisión de producto, por
  confirmar). Guarda en `operator_documents.analisis` (**0077**).

## El texto que se firma (D35, 22 dic 2026)

**El documento del deslinde y lo que se guarda con la firma salen del MISMO
objeto** (`lib/legal/deslinde-texto.ts` → `textoDelDeslinde`). No se dibuja un
renglón del documento que no esté en ese objeto, ni se agrega al objeto algo
que el documento no enseñe: si salieran de dos lugares, un día dirían cosas
distintas y la prueba sería del texto que nadie leyó.

- La pantalla de registro manda `deslindeHuella`; `submitRegistration` compara
  contra el texto vigente **antes de cualquier escritura** y, si cambió,
  devuelve `textoCambio` con el mensaje de legal. El texto se guarda
  (`deslinde_textos`, 0098) antes que la firma, que apunta a él.
- La huella que vale es la del servidor sobre la cadena guardada
  (`serializarTexto`); la base la vuelve a comprobar. El orden de las llaves
  es parte de la huella: cambiar la forma es `v: 2`.
- Las frases de la casilla y de la firma viven en `deslinde-frases.ts`. Las
  dos pantallas las leen de ahí; una prueba lo vigila.
- Cuál cláusula es opcional se guarda con el texto; el documento no lo marca
  (la pantalla sí). Cambiarlo es decisión de legal.
- Editar las cláusulas de una experiencia ya no altera lo que firmaron los
  anteriores: cada firma nueva conserva su texto. Las anteriores a D35 sólo
  tienen la constancia de su experiencia (`deslinde_constancias`).
- `registrations` sigue siendo append-only: a las firmas viejas no se les
  escribe huella.
