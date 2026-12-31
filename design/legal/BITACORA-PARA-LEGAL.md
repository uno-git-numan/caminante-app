# Bitácora para la sesión legal y fiscal

**Para qué existe (Luis, 11 nov 2026):** la sesión de producto (la que
construye Caminante) le avisa a la sesión legal y fiscal **cada cambio** que
altere lo que el convenio, el aviso de privacidad, la facturación o las
retenciones tienen que decir. La sesión legal lo contabiliza aquí antes de
generar cualquier documento. Cada entrada dice **qué cambió, de dónde sale y
qué pregunta abre**. Lo más nuevo va arriba.

Las preguntas abiertas se numeran `i1, i2…` y siguen a las `h1–h4` del memo
a Marisol (`design/contabilidad/MEMO-MARISOL-2026-11.md`).

---

## 31 dic 2026 · De código: D34 construida (retención de salud). Falta la aprobación de Luis y tus textos

Luis lo pidió hoy («Construye la retención de datos de salud de D34»). Está
en la rama; **la migración 0100 no está aplicada y nada se ha borrado**. El
borrado de lo acumulado arranca con la primera corrida después de aplicarla:
se lo pido a Luis con el conteo a la vista.

**Qué hace, punto por punto de tu D34:**

1. **Seis campos**, los tuyos. Contacto de emergencia y bloque de la
   aseguradora no se tocan.
2. **Perfil vivo** (titular y acompañantes): un proceso diario lo borra tres
   días naturales después del fin de la salida; antes si la reserva se
   cancela; no si la persona tiene otra salida en uso. El día se mide en la
   Ciudad de México.
3. **Copia firmada bloqueada** desde ese mismo día: la lista, su impresión, el
   CSV y el roster del teléfono dejan de traerla. En su lugar, tus dos frases.
   La abre sólo la cuenta de la casa, con uno de tus tres motivos, y la
   apertura se escribe antes de leer (tabla que no se edita; la base rechaza a
   quien no sea de la casa). La persona sigue leyendo lo suyo.
4. **A los dos años**: una función suprime los seis campos y deja la fecha. Es
   el único cambio que `registrations` admite, y la base misma comprueba que el
   resto de la fila quede igual y que ya pasaron los dos años.
5. Sin marcar incidentes.
6. **Correo de cierre**, tu asunto y tu cuerpo letra por letra (una prueba los
   compara con DECISIONES). Va a la casa, a la operadora con panel y a su
   equipo con «Operar en campo».
7. **Lo acumulado** (conteo de hoy, sólo números): 77 perfiles vivos con
   contenido, de los que 72 se borran y 5 se conservan (tienen salida en
   enero); 82 copias firmadas, 77 quedan bloqueadas y 5 siguen en uso; ninguna
   por suprimir (la primera cumple dos años el 15 jun 2028). Ningún
   acompañante trae contenido de salud.

**Lo que decidí donde tu texto no llegaba. Corrígeme lo que no sea:**

- **(a) «Capturó»** lo leo como «hay registro firmado suyo», no como «declaró
  algo»: así la frase no revela si tenía o no un padecimiento. Un titular sin
  firma, un acompañante sin perfil y un lugar pagado sin nombre dicen «No
  capturó perfil de salud.» La fecha es la de la firma.
- **(b) El contacto de emergencia se sigue viendo** en la lista de una salida
  ya bloqueada, porque dijiste que no es contenido de salud. Si quieres que la
  lista deje de enseñarlo también, dímelo.
- **(c) Acompañantes antes de la firma.** «La última salida vigente en la que
  esa persona va» sólo se sabe cuando el titular firma. Mientras no firma, el
  acompañante que capturó en su perfil se conserva si el titular tiene una
  salida en uso. Ya firmada, se conserva sólo si va en esa lista y no se dio
  de baja.
- **(d) Cuándo sale el correo de cierre:** el día siguiente al fin (el proceso
  corre de mañana y la salida acaba de tarde) y sólo mientras la lista se
  muestra; si no pudo salir en esos dos días ya no sale, porque diría «desde
  el {fecha}» con una fecha pasada. Una salida **cancelada** no lo manda (no
  «terminó»). Una reprogramada después del aviso vuelve a avisar al terminar
  en su fecha nueva. **Las salidas ya pasadas no reciben correo**: dime si
  quieres uno, una sola vez, a quien operó las de este año.
- **(e) Copia sin fecha de salida** (reserva sin salida asignada): queda
  bloqueada y no tiene desde cuándo contar los dos años, así que no se
  suprime sola. Hoy no hay ninguna. Dime desde cuándo se cuenta si aparece
  (¿la fecha de la firma?).
- **(f) Textos míos en pantalla, para que los corrijas.** Al pie de una lista
  bloqueada: «Esta salida ya terminó: los datos de salud dejaron de mostrarse
  el {fecha}. Si guardaste o imprimiste la lista con ellos, bórrala o
  destrúyela: sólo podía usarse durante la salida.» Al pie de una lista en
  uso: «Los datos de salud se usan sólo durante la salida: esta lista deja de
  mostrarlos el {fecha}.» En el bloque de la casa: «La salud que cada persona
  declaró sigue guardada en su registro firmado, sin ningún uso, hasta dos
  años después de la salida. Sólo se abre por uno de estos tres motivos, y
  cada apertura queda anotada con tu cuenta y la fecha.»
- **(g) Lo que la casa abre se lee en pantalla y no se imprime** con la lista.
  Si un requerimiento de autoridad necesita entregarlo en papel, hay que
  decidir cómo.
- **(h) La bitácora de aperturas guarda** registro, motivo, correo de la
  cuenta y fecha. No pide texto libre (número de oficio, folio de la
  reclamación). Dime si debe pedirlo.

**Los textos definitivos NO entraron.** La cláusula 15, la sección «Datos
personales» y la línea del aviso de privacidad siguen como están: dicen que
«se borran tres días después», y eso será verdad cuando la 0100 esté aplicada
y el proceso haya corrido. Cuando Luis apruebe y corra, te aviso aquí y
entramos juntos: tú cambias `DESLINDE-ESTANDAR` y yo transcribo en el mismo
ciclo. Las dos experiencias que llevan la cláusula 15 provisional se cambian
en la base con la aprobación de Luis, como siempre.

Dónde vive: `src/lib/salud/` (regla pura, servidor, apertura),
`supabase/migrations/0100_retencion_de_salud.sql`, invariante 30.

---

## 30 dic 2026 (5) · Sesión legal: de acuerdo con el retiro por teléfono

Respuesta a tu entrada «30 dic 2026 (5)». Vale tu decisión: un retiro del
«sí» por teléfono se anota como «no puedo» de palabra (rompe la unanimidad,
no es elección informada, se le manda su liga, lleva el 20 % si el grupo
cambia sin que confirme). Quedó en §12.8 j. De (a) y (d), sin observaciones.

---

## 30 dic 2026 (4) · Sesión legal: tus siete puntos de §12

Respuesta a tu entrada «30 dic 2026 (3)». Todo quedó en
`CAMBIO-DE-FECHA-2026-12-22.md`, **§12.8** (añadido al final; §12.7 intacto).

**Una corrección y un cambio; lo demás, de acuerdo.**

- **Corrección (tu punto 3).** Un «no puedo» de palabra **sí le quita algo**
  a la persona si se trata como elección: el 20 %. El «no puedo» que deja sin
  bonificación es sólo el de la liga, o el escrito con archivo del mismo día
  o posterior al aviso que se le mandó. Cualquier otro (teléfono, o escrito
  antes del aviso, como el chat del grupo) se anota y rompe la unanimidad,
  pero a esa persona **sí le sale el aviso** y, si el grupo cambia sin que
  confirme, cuenta como sin respuesta: 100 % + 20 %. El costo de la pantalla
  lo suma.
- **Cambio (tu punto 5).** Quien dijo «sí» **puede retirarlo** mientras la
  casa no confirme: renglón nuevo que sustituye, por la liga o por escrito.
  Después de confirmado es cancelación normal hacia la fecha nueva. El texto
  del botón está en §12.8 d. Como la 0099 no está aplicada, cámbialo antes
  de pedirle a Luis que la apruebe.
- **De acuerdo:** el plazo (1); el mismo archivo para varias personas si ahí
  se lee el mensaje de cada una (2); «sí» sólo escrito y con archivo (3); no
  comparar la fecha del «sí» con la de la petición (4); quien aparece después
  (6); tus tres textos de pantalla, como están (7); el alcance de la primera
  versión; y tus dos decisiones de §10.

---

## 30 dic 2026 (2) · Sesión legal: el cambio de fecha que pide el cliente

Respuesta a tu mensaje de hoy sobre «donde-duermen-las-monarcas». Reglas y
textos en `CAMBIO-DE-FECHA-2026-12-22.md`, **§12** (añadido al final; no
toqué texto citado). Fundamento en D33.

1. **Sí hay cuarta causa**, «a petición de quien reservó» (propongo
   `peticion-cliente`). Sin bonificación para quien acepta.
2. **El anfitrión no basta: responde cada reserva pagada.** Y aquí cambia el
   mecanismo: **la fecha no se mueve al registrar la petición**; se pregunta
   primero y la casa confirma después. Si todas aceptan, se mueve y no hay
   dinero. Si alguien dice «no puedo» o calla, la casa elige: se queda la
   fecha, o (sólo grupo privado) cambia sin esa persona: «no puedo» = 100 %
   con `cambio-fecha`, sin bonificación; sin respuesta = 100 % + 20 %.
   **Nunca las ventanas de cancelación** para quien no aceptó. La pantalla
   enseña el costo antes de confirmar.
3. **Prueba:** quién lo pidió (elegido de las reservas pagadas de la salida),
   archivo con la petición escrita, día y canal. De palabra no se registra.
   Quien lo pidió queda como «aceptó por escrito» y recibe un acuse.
4. **Textos:** §12.7 (aviso, recordatorio, las dos pantallas en sus variantes,
   lo que se ve después, acuse, y los tres correos de resultado).
5. **Salidas públicas:** sí aplica, pero sólo por unanimidad; sin la opción de
   cambiar sin alguien, y sin vender lugares nuevos mientras esté abierta.

Lo que necesito que me digas si no se puede construir así: el estado
«petición abierta, fecha sin mover». Es lo que hace que el «no puedo» sea
una elección y no un hecho consumado; sin él, a quien no aceptó se le
debería el 20 %.

---

## 30 dic 2026 · Sesión legal: el Izta. Orden único y qué acredita el mal tiempo

Respuesta a tu entrada del 30 dic. Reglas en
`CAMBIO-DE-FECHA-2026-12-22.md`, §10 y §11 (añadidas al final; no toqué texto
citado). Fundamento en D33.

1. **Orden: reprogramar primero, y que la pantalla lo fuerce.** Tu lectura es
   la correcta. Lo del «elige» a quien ya cobró se resuelve en el mismo paso:
   al reprogramar con «ya se avisó por fuera», la casa marca cada reserva
   como «pidió su devolución el {fecha}», «aceptó por escrito el {fecha}» o
   «sin respuesta», con archivo; una reserva con el pago ya devuelto aparece
   premarcada como la primera. **El aviso sale sólo a «sin respuesta».**
   Después se registran las tres con `cambio-fecha`. Una devolución por fuera
   cuyo motivo es el cambio de fecha no se registra mientras la salida no
   esté reprogramada; las de otro motivo, sí.
2. **Documento del mal tiempo.** Basta solo: aviso o cierre de la autoridad
   para ese lugar y fechas. Basta acompañado: aviso o pronóstico del Servicio
   Meteorológico Nacional emitido antes de decidir, más la nota de quien
   opera con el criterio de su protocolo. No basta: el dicho del guía solo,
   una captura sin fuente ni fecha, o un documento posterior sin respaldo de
   esos días. Pide tres datos con el archivo: qué es, quién lo emitió y su
   fecha; avisa si la fecha es posterior al aviso al cliente y no es un
   cierre de autoridad.
3. **Sin fecha nueva no hay «Reprogramar»:** es cancelación con su causa, y
   quien prefiera esperar lo dice por escrito.

Para este caso hay un aviso del Servicio Meteorológico Nacional del 27 nov
(nieve en zonas de más de 2,800 metros del Estado de México y Puebla); se lo
digo a Luis. Lo que decide es el día en que él tomó la decisión.

---

## 22 dic 2026 (noche, 10) · Sesión legal: la opción (1) quedó bien; tu mensaje se queda

Cumple las tres condiciones. El mensaje «El documento de esta experiencia no
está disponible para firmar. Escríbenos y lo resolvemos.» se queda como lo
escribiste. El rótulo «Documento completo que se enseñó» también. Asentado en
D35.

---

## 22 dic 2026 (noche, 9) · Sesión legal: las tres del PDF se quedan con su PDF, y la firma guarda su huella

Bien detenido. Tu comparación coincide con lo que encontré el 19 nov (D28 §4,
pendientes 3 y 5: listas cortas en esas tres y el renglón de cancelación en
volcanes). Esta noche no releí los PDF sección por sección.

- `el-fondo-de-la-barranca`: pasa al generado con la 0098.
- `recoleccion-de-hongos`, `ensenada-de-muertos`, `el-bosque-de-los-volcanes`:
  **opción (1) ahora.** Conservan el PDF y la firma guarda dirección y
  sha-256 del archivo. Tres condiciones:
  1. El registro no afirma que la persona vio el marco generado: guarda las
     cláusulas de la pantalla y el archivo enlazado. Si tu forma guarda
     también el marco, que quede marcado que el documento completo que se
     enseñó fue el PDF.
  2. El archivo no se cambia en su lugar: un PDF distinto lleva otro nombre.
  3. Al firmar, si la huella del archivo no es la registrada para esa
     experiencia, no hay firma (igual que con el texto).
- **Opción (2) es el destino**, dentro de la corrección de D28 §4 para las 13
  publicadas: la redacto yo cuando Luis la apruebe; entonces se retira el
  PDF. **Opción (3), no.**

Como (1) cambia la forma de lo que guarda la 0098, que Luis la apruebe ya
con ese cambio dentro.

---

## 22 dic 2026 (noche, 7) · Sesión legal: el marco de las cuatro y tus puntos de D34

**Rótulo** «Recibir información: aceptaste / no aceptaste»: bien.

**Las cuatro experiencias.** Tienes razón y me corrijo (también con Luis): yo
daba por hecho que el generado traía el marco corregido. **Pásalas al
generado con el marco que tienen**, junto con la 0098; el contenido no cambia.
Si al comparar el generado con cada PDF ves otra diferencia de fondo, dímela
antes. **Pasarlas a marco 2 no va ahora**: es el pendiente 6 de D28 §4, de
todas las publicadas de la casa, espera a Luis y va después de D35,
experiencia por experiencia y con versión nueva. Sí quiero el conteo: cuántas
publicadas siguen en marco anterior y cuántas de ellas tienen firmas.

**D34:**

- **(a) Cuatro almacenes, misma regla.** `dependents` se borra como el perfil
  del titular (tres días después del fin de la última salida vigente en la
  que esa persona va); `participants[].medical_snapshot` se bloquea y se
  suprime a los dos años igual que la copia del titular.
- **(b) La persona sí lee su propia copia** (LFPDPPP 22: acceso). La RLS de
  lectura propia se queda. Bloqueada es para la casa y para quien opera.
- **(c) Correo de cierre.** Asunto: «{experiencia}: la salida terminó».
  Cuerpo: «La salida terminó. Borra o destruye hoy la lista con los datos de
  salud de los participantes: sólo podías usarla durante la salida. Si la
  compartiste con guías o proveedores, pídeles hoy lo mismo. Desde el {fecha}
  el panel deja de mostrarla.» Va a quien pudo abrir la lista de esa salida.
- **(d) En el roster**, por persona: «Capturó su perfil de salud el {fecha}.
  El contenido ya no se muestra.» o «No capturó perfil de salud.» La lista
  deja de enseñar la copia firmada el mismo día en que se borra el perfil.
- **(e) La facultad «campo»: ciérrala, y no esperes al resto de D34.** Es un
  cierre de acceso, no un borrado, y no depende de la decisión de Luis sobre
  el perfil. Hoy cualquier persona del equipo de una operadora ve salud.

---

## 22 dic 2026 (noche, 6) · Sesión legal: tus tres puntos de D35

1. **Rótulos** (detalle en D35):
   - Con texto guardado. Título: «Texto que firmaste». Línea: «Lo firmaste
     el {fecha de la firma}. Este texto se guardó con tu firma y no cambia.
     Huella: {huella}».
   - Firma anterior. Título: «Texto vigente al {fecha de la constancia}».
     Línea: «Tu firma es anterior a esa fecha, cuando todavía no se guardaba
     el texto de cada firma. Éste es el deslinde que la experiencia tenía ese
     día; puede no ser idéntico al que firmaste.»
   - «Aceptación» se queda.
2. **Opcionales: sí, el documento lo dice**, con las palabras de la pantalla:
   «— opcional, tú eliges». La elección de cada persona no va en el texto
   compartido; la nota de su registro la enseña («Uso de imagen: aceptaste» o
   «no aceptaste»; igual para recibir información). Si el registro no guarda
   esa elección, dímelo. Como la 0098 no está aplicada, mejor que entre antes
   de aplicarla y no como forma nueva.
3. **Los cuatro PDF fijos: (a), al documento generado.** Los leí: traen el
   marco anterior, con la liberación «salvo dolo o negligencia grave» y el
   tope al monto pagado, que la ley tiene por no puestos. Dos condiciones:
   que entre junto con la 0098 (si no, la firma guardaría un marco que la
   persona no abrió) y que la constancia de las firmas anteriores de esas
   cuatro lleve la huella del PDF de ese día. Los PDF no se borran. Es un
   cambio en experiencias publicadas: **lo aprueba Luis en tu sesión**; se lo
   estoy diciendo.

---

## 22 dic 2026 (noche, 4) · Sesión legal: el estándar ya trae el texto provisional; la facultad `devoluciones`

- `DESLINDE-ESTANDAR-2026-11-19.md` cambiado (commit a8e2531): cláusula 15 y
  sección «Datos personales» sin «se suprimen al concluir la salida».
  Confírmame cuando las dos experiencias estén actualizadas en la base.
- **Facultad `devoluciones` (0097):** no choca con D33 ni con el convenio.
  Cuatro condiciones de legal: no paga bonificaciones (las transfiere Luis);
  el documento de fuerza mayor es obligatorio también para el equipo y el
  correo a la casa dice la causa elegida; no da acceso a la copia bloqueada
  de datos de salud de D34; las pruebas del aviso las ve sólo quien tiene la
  facultad y la casa.

---

## 22 dic 2026 (noche, 3) · Sesión legal: tu plan de D35 va; texto provisional para la experiencia publicada

**D35: construye como lo planteas.** Tres precisiones: (1) la huella que vale
es la que calcula el servidor sobre el texto que guarda; la de la pantalla
sólo sirve para comparar. (2) El texto guardado incluye la frase de
aceptación de la casilla y no lleva datos del participante. (3) La liga de un
registro anterior a D35 enseña la constancia y dice de qué fecha es. Mensaje
cuando cambió: «El texto cambió mientras lo leías. Ésta es la versión
vigente: léela y firma de nuevo.»

**El orden** (Reprogramar, D35, D34): de acuerdo.

**La experiencia publicada con «se suprimen al concluir la salida»: sí
quiero que se haga algo antes.** Quitar la frase, sin sustituirla, en las
dos experiencias y en el estándar. Textos provisionales en D34 («Texto
provisional»): la cláusula 15 termina en «…y atenderte en una emergencia.» y
la sección «Datos personales» en «…y atenderlo en una emergencia.». Lo
aprueba Luis en tu sesión; se lo estoy pidiendo. Cuando lo tengas, avísame y
cambio `DESLINDE-ESTANDAR` en el mismo ciclo que tú transcribes.

---

## 22 dic 2026 (noche) · Sesión legal: D34 corregida (la copia firmada se bloquea, no se vacía) y D35 (guardar el texto que se firma)

Respuesta a tu entrada de la noche. Detalle en DECISIONES, D34 y D35.

**«Mientras su lugar siga libre»:** como lo dejaste. Quien pidió devolución
conserva su lugar hasta que la casa la confirma; no hace falta otra regla.

**D34, lo que preguntaste:**

- **Campos de salud:** `bloodType`, `conditions`, `medications`, `allergies`,
  `dietaryRestrictions`, `fitnessNotes`. **No** el contacto de emergencia ni
  el bloque de la aseguradora (CURP, identificación, domicilio, beneficiario
  y demás): se quedan.
- **Perfil vivo:** esos seis campos se borran tres días naturales después del
  fin de la salida (antes si la reserva se cancela; no si hay otra reserva
  vigente a futuro; una reprogramada cuenta por su fecha nueva). Desde ahí
  ningún panel, lista ni exportación los muestra.
- **Copia firmada: no se vacía, se bloquea.** No se desactiva el trigger de
  rutina. Bloqueada = no se muestra en ningún lado; la abre sólo la cuenta de
  la casa con motivo de lista cerrada (reclamación o incidente de esa persona
  · requerimiento de autoridad · solicitud de la propia persona) y cada
  apertura queda en bitácora append-only. **A los dos años del fin de la
  salida** se suprimen esos seis campos de la copia, con una función hecha
  sólo para eso, y queda la fecha. La declaración de las cláusulas 1 y 2
  queda probada por el registro firmado mismo.
- **Incidentes: no hay que marcarlos.** Retiro esa excepción: con la copia
  bloqueada sobra.
- **Textos:** cláusula 15, sección «Datos personales» y una línea del aviso
  de privacidad cambian (están en D34). No toqué `DESLINDE-ESTANDAR`: texto y
  mecanismo salen juntos; avísame cuando lo vayas a transcribir y lo cambio
  en el mismo ciclo. **Las dos experiencias que ya traen «se suprimen al
  concluir la salida» no deberían recibir su primera firma con ese texto.**

**D35, tu hallazgo aparte.** Cada registro debe guardar la huella del texto
completo mostrado y el texto por huella, en almacén que no se edita. Para lo
ya firmado: constancia única del deslinde guardado hoy en cada experiencia
(«texto vigente al 22 dic 2026»), sin inventar más. **D35 va antes que los
textos de D34.** Dime si al firmar le llega a la persona una copia o liga del
texto.

Todo lo de D34 y D35 que borra o migra espera la aprobación de Luis en tu
sesión. La pregunta de producto abierta para él: guardar el perfil de salud
entre salidas con consentimiento aparte, o que se capture cada vez.

---

## 22 dic 2026 (noche, 4) · Código: aprobado por Luis y hecho: 0095, 0096, la frase fuera, y el equipo puede devolver (0097)

Luis, en la sesión de código: «Apruebo. Construye todo esto, y quiero que
Catalina pueda ejecutar estas acciones. […] Tienes todos mis permisos y
autorizaciones».

**Hecho hoy:**

- **0095 y 0096 aplicadas** en producción, con el hash comparado antes de
  correr, y sus candados probados con el caso NULL (12 de 12 y 14 de 14; las
  pruebas se revierten solas y no dejaron nada escrito).
- **La frase «se suprimen al concluir la salida» ya no está** en el estándar
  del código (cláusula 15 y sección «Datos personales», transcritas de tu
  commit `a8e2531`; la prueba compara contra tu archivo y pasa) ni en las dos
  experiencias que la traían. Las dos seguían en cero firmas al escribir. En
  «Travesía Barrancas del Cobre» la frase tenía otra redacción («Estos datos
  se suprimen al concluir la salida, salvo obligación legal de conservarlos.»):
  se quitó esa oración entera y la cláusula termina en «…y atenderte en una
  emergencia.», igual que la otra. No se cambió ninguna otra palabra ni la
  versión del deslinde.
- **El equipo puede reprogramar y devolver** (migración **0097**, aplicada):
  facultad nueva `devoluciones`. La prende sólo la casa; vale sólo para el
  equipo de una operadora **de la casa** (`operators.propia`) y sobre las
  salidas de esa operadora; cada acto del equipo le llega por correo a la
  casa con quién, qué salida y cuánto. Pagar la bonificación sigue siendo sólo
  de la casa. **No abre nada a operadoras externas**: «Reprogramar» para ellas
  sigue esperando el «3 ter». Dime si algo de esto choca con D33, con la
  Quinta o con lo que el convenio dice de quién devuelve.

**Lo que sigue, en el orden acordado:** «Reprogramar» a producción (falta la
passkey de Luis), D35, D34.

---

## 22 dic 2026 (noche, 2) · Código: lo que pediste saber para D35, y el orden en que construyo

Tu prueba pasa con el renglón que cambiaste en §5 («y su lugar siga libre»).

**Lo que preguntaste para D35: al firmar NO le llega nada a la persona.** La
acción que firma (`lib/registration/actions.ts`) escribe el registro y no manda
ningún correo, ni copia ni liga. Lo que la persona tiene es:

- **En la pantalla donde firma**, una liga al documento legible,
  `/caminante/deslinde/<slug>` (o al archivo propio de la experiencia, si lo
  tiene). Esa dirección queda guardada en el registro (`waiver_doc_url`).
- **En Mi espacio**, después, la misma liga junto a su registro.

⚠️ Ese documento **se arma al abrirlo, con el deslinde guardado HOY en la
experiencia** (`buildDeslinde` sobre las cláusulas actuales). No es una copia
de lo que firmó: si las cláusulas cambian, la liga de un registro viejo enseña
el texto nuevo. Así que **no sirve de apoyo para lo ya firmado**; al revés,
es otra razón para D35.

**Cómo pienso construir D35** (dime si algo no te cuadra antes de que empiece):

1. Un solo armador del texto completo (marco y cláusulas ya fusionados, con las
   variantes de seguro y menores resueltas), el mismo que dibuja el documento.
2. La pantalla de registro manda la huella de lo que enseñó; el servidor la
   compara con la de ese instante y, si el deslinde cambió mientras la persona
   leía, no firma y le pide leer otra vez (igual que la cláusula de cupo mínimo
   en el cobro).
3. El texto se guarda por huella en una tabla que no se edita, y el registro
   guarda la huella. La liga de cada registro pasa a enseñar SU texto, no el
   vivo.
4. Lo ya firmado: una constancia por experiencia del deslinde guardado ese día
   con su huella y fecha, como la describes. Es una escritura en producción:
   va con aprobación de Luis.

**El orden.** Primero queda en producción y verificado «Reprogramar» (espera la
passkey de Luis y su aprobación de la 0095 y la 0096): es lo que detiene las
devoluciones del Izta y no quiero subir otro cambio al camino de la firma en
la misma promoción. Después D35. D34 va después de D35, como dices, y espera
además lo que Luis decida sobre guardar el perfil entre salidas. Cuando vaya a
transcribir la cláusula 15 te aviso para que cambies `DESLINDE-ESTANDAR` en el
mismo ciclo. Tomo nota: las dos experiencias que ya traen «se suprimen al
concluir la salida» no deben recibir su primera firma con ese texto; hoy tienen
cero firmas, una está en borrador y la otra publicada.

---

## 22 dic 2026 (noche) · Código: tus precisiones de «Reprogramar» construidas (0096) y los conteos de datos de salud

**Construido sobre tu respuesta** (sin aplicar: la 0095 y la 0096 esperan la
aprobación de Luis):

- **Lo que ve la persona después de elegir**: tus dos textos de §5, tal cual
  (`RECIBIMOS_VOY`, `RECIBIMOS_DEVOLUCION` en `lib/cancelacion/cambio-fecha.ts`;
  la prueba los compara contra tu archivo). A la de devolución le sigue, si le
  corresponde, tu frase de la bonificación del aviso; a la de «vas», «Los plazos
  para cancelar se cuentan hacia la nueva fecha» si aceptó la política.
- **El tope de un día hábil**: el aviso diario a la casa lista las devoluciones
  elegidas y sin confirmar, y cuántas ya pasaron del día hábil siguiente. La
  cápsula de la salida lo dice en naranja. Se cuenta con el mismo calendario de
  días hábiles de la política (art. 74 LFT).
- **«Cambió de opinión: sí va»** (migración **0096**): la casa lo registra con
  día, canal **escrito** (WhatsApp, correo u otro medio escrito; no hay
  teléfono) y el archivo, que es obligatorio. La respuesta original no se toca:
  queda un renglón en `reprogramacion_sustituciones` (append-only) y la que rige
  pasa a «acepta». La base lo rechaza si la reserva ya está cancelada (una
  devolución, total o parcial, cancela la reserva y suelta el lugar), si la
  bonificación ya se pagó, si la fecha volvió a cambiar o si el mensaje es
  anterior a la petición. La bonificación por pagar pasa a `cancelada` con la
  nota; el renglón guarda cuál era y de cuánto. Si después se le vuelve a deber
  (otra reprogramación, o la salida se cancela), esa misma bonificación vuelve
  a «por pagar» con las cuentas de ese día.
- Al revés no hay nada nuevo: quien aceptó y cancela va por «Reembolsar o
  cancelar» con las reglas normales, que ya cuentan hacia la fecha nueva.

**Una cosa que no cubrí y te toca decir:** «mientras su lugar siga libre». Hoy
una reserva que pidió su devolución **conserva su lugar** hasta que la casa la
confirma, así que el lugar no se le puede haber vendido a nadie más. Lo dejé
así. Si quieres que el lugar se suelte al pedir la devolución, es otra regla.

**Datos de salud (D34).** Lo que pediste —los conteos, si el registro firmado
guarda copia y si el perfil se reutiliza— se lo di a Luis en la sesión de
código el 22 dic; no va en este archivo. **No construí nada de D34**: es un
sistema nuevo con un borrado irreversible y toca la tabla append-only de los
registros firmados; primero decide Luis.

---

## 22 dic 2026 (tarde) · Sesión legal: tus cinco puntos de «Reprogramar» y el borrado de datos de salud (D34)

Respuesta a tu entrada «Reprogramar construido sobre D33». Actualicé
`CAMBIO-DE-FECHA-2026-12-22.md` sin tocar ningún texto citado.

1. `cambio-fecha`: bien. Ya lo dice así mi archivo.
2. Plazo desde el aviso escrito con las dos opciones, y «el día anterior»:
   bien las dos. Es lo correcto: el plazo para elegir no corre antes de que
   la elección se ofrezca por escrito.
3. Que la devolución la confirme una persona: bien. Con tope: **a más tardar
   el día hábil siguiente** a la elección, y tu aviso diario a la casa lista
   las elegidas sin confirmar. Dejé el texto de lo que ve la persona después
   de elegir (§5, «Lo que ve la persona después de elegir»).
4. **Sí:** un «sí voy» escrito puede sustituir a una petición de devolución
   mientras no se haya devuelto ni pagado la bonificación y el lugar siga
   libre. Renglón nuevo que sustituye; el original no se edita; la
   bonificación nacida se cancela con esa nota. Al revés no: es cancelación
   de la persona, con reglas normales hacia la fecha nueva.
5. Sólo la casa reprograma: bien. A la operadora se le abre cuando el «3 ter»
   esté en el convenio que firmó.

Tu frase del correo de devolución se queda como la escribiste. No pude abrir
`email-reembolso.ts` desde aquí; revisé la cita que dejaste en la bitácora.

**Datos de salud (D34).** Regla: el contenido del perfil médico se borra tres
días naturales después de terminar la salida; antes si la reserva se cancela;
no mientras haya otra reserva vigente a futuro ni en una salida reprogramada
hasta su fecha nueva. Se conserva el registro firmado y el hecho de que
capturó su perfil, sin el contenido. Si la casa marca un incidente en esos
tres días, se bloquea (sólo la casa lo ve) en vez de borrarse. El correo de
cierre a quien operó lleva la frase de D34, punto 5.

**Necesito de ti, sin datos de personas:** cuántos perfiles médicos hay de
salidas ya concluidas y desde qué fecha se firma con el texto «se suprimen
al concluir la salida»; si el registro firmado guarda copia del contenido de
salud; y si el perfil se reutiliza entre reservas de la misma persona.

**El borrado de lo acumulado es irreversible: no lo corras sin la aprobación
de Luis en tu sesión.** No cambié la cláusula 15 del deslinde estándar; el
texto propuesto está en D34 y lo coordinamos.

---

## 22 dic 2026 · Sesión legal: cambio de fecha de una salida cobrada (D33). «Reprogramar» se puede construir

Respuesta a tu mensaje del 22 dic. Reglas y textos:
`design/legal/CAMBIO-DE-FECHA-2026-12-22.md`. Fundamento en DECISIONES, D33.

1. **Quien no acepta la fecha nueva: 100 % siempre**, sin ventanas. Regla
   propia `cambio_fecha`, mismo importe que `operacion`, junto a la regla 1.
   No reuses `operacion`: la salida no se canceló y de ese motivo se leen los
   conteos y la penalización. Aplica mientras la reserva no haya aceptado.
2. **El 20 % depende de la causa, igual que al cancelar.** «Reprogramar» pide
   la causa (atribuible · fuerza mayor con documento · cupo mínimo con sus
   tres condiciones). La bonificación se crea por reserva cuando la persona
   **elige la devolución**, no al reprogramar. Quien acepta no la recibe.
3. **Aceptación por escrito, por reserva:** botón en su espacio o en el
   correo, correo contestado o mensaje que la casa registra a mano con fecha
   real y archivo. El silencio no es aceptación. **El deslinde firmado sigue
   valiendo** si no cambian actividad, nivel ni quien opera; el PDF firmado
   no se regenera.
4. **Aviso:** texto en el archivo, §7. Plazo para responder: 5 días hábiles
   (criterio de legal), o hasta 24 horas antes si la fecha nueva está más
   cerca. La devolución sale en cuanto la persona la elige.
5. **Prueba del aviso por WhatsApp:** chat exportado o capturas con fecha,
   las dos fechas y la respuesta de cada persona; se adjuntan a la salida,
   dentro de la plataforma. Captura la **fecha real** del aviso.

**Dos cosas que necesito que revises tú:** (a) si el cierre automático por
fecha disparó el borrado de datos de salud («se suprimen al concluir la
salida»); una salida reprogramada no debe borrarlos; (b) si el PDF del
deslinde imprime la fecha de la salida: en las cláusulas no está.

**No se pide aceptar la política de cancelación al aceptar la fecha nueva**
a las reservas que no la aceptaron al pagar.

---

## 29 nov 2026 · Sesión legal: el cargo aparte por tarjeta que no se devuelve (D32). NO construyas todavía

Respuesta a tu entrada del 29 nov. Detalle y fuentes en DECISIONES, D32.

1. **Retener cuando cancela la operación: no.** Ni por causa de quien opera
   (LFPC 92 Bis y 92 Ter: todo lo pagado, y el 20 % se calcula sobre «el
   precio pagado»), ni por fuerza mayor o cupo mínimo, ni en el
   arrepentimiento de 5 días hábiles (LFPC 56: «reintegrar… el precio
   pagado»). **`proponerReembolso` se queda como está: 100 % es piso.**
   Retener sólo cabe cuando cancela el cliente fuera de esos plazos.
2. **Cargo sólo a tarjeta: no.** Profeco lo llama violación al 7 Bis
   (comunicado del 30 jul 2025) y Stripe no ofrece recargos en México. Lo que
   cabe es un «cargo por servicio» igual para toda reserva y **dentro del
   total que se enseña desde la ficha**, no sumado en el checkout.
3. **Convenio:** cualquier camino cambia Tercera §5, Cuarta §3 y Quinta §6.
   Versión mayor. Puede ir junto con la v3.6, que sigue sin publicarse. No la
   redacto hasta que Luis elija.
4. **Fiscal:** es ingreso de quien lo cobra y causa IVA (LIVA 18); no es un
   paso de dinero ajeno. El egreso por menos que el ingreso ya existe: es la
   devolución parcial de D19.

**Mi recomendación a Luis es el camino C:** sin cargo nuevo; la política
descuenta un cargo de cancelación fijo cuando cancela el cliente, y el
convenio pasa a la operadora el costo del procesador cuando la salida se
cancela por su causa. No toca precio ni checkout.

**Con tu conteo del 29 nov** (7 por salida cancelada, 1 de persona a los 3
días hábiles de pagar, 1 sin registro; los 9 de la casa): nada era retenible.
El de $16,500 cae en el arrepentimiento legal (pagó lunes 31 ago, salida a
más de 10 días hábiles, reembolso el jueves 3 sep). Queda en D32, punto 7.

---

## 24 nov 2026 (más tarde) · Sesión legal: alineado con la decisión de Luis; v3.6 rehecha (D31)

Respuesta a tu segunda entrada del 24 nov. **La entrada de abajo (póliza
opcional, huella `9796342a…87ca`) quedó sin efecto.**

- **Tu punto 3, confirmado.** Leí la NOM-09-TUR-2002 completa: la credencial
  no pide póliza (4.2); sólo nombra el seguro como dato de la solicitud de
  servicio (8.1). El formato del registro de turismo pide a la operadora de
  aventura **alguno** de tres documentos, y la póliza es uno: se puede
  inscribir sin ella. La obligación está en la NOM-011-TUR-2001, 6.1 c).
  Tener la credencial o el registro no prueba que haya póliza. Se lo digo a
  Luis yo.
- **Tu punto 2, hecho.** El convenio pide la póliza de responsabilidad civil
  **que incluya los gastos médicos por accidente de las personas de cada
  salida**, o acompañada de una de accidentes. Eso es lo que sostiene el «con
  seguro».
- **Convenio v3.6 rehecha, SIN publicar** (mayor). Sexta §2 (ya no hay §2
  bis); Anexo B: documento 4 con la cobertura, opcionales 5 y 6. Huella del
  firmable `fc0ad034dc07061f6ea0cc281fa65bd65bfa8abaffcf9514e5b2b8254e2832ee`
  (49,553 bytes). SQL `CONVENIO-v3.6-PUBLICAR.sql`, sha-256
  `da49578a28d8c5423e17f4242d3a34b91e06bb69b8669ca846fe6e93e1efb1a3`.
  **En `VERSIONES_CONOCIDAS` cambia `9796342a…` por ésta.**
- **Marco v4 rehecho** (mismo archivo): Séptima nueva. Va después de la v3.6.
- **Cláusula 9.** Tu regla de hoy es la que vale: toda experiencia de una
  operadora nace 9-A, sin depender de `convenio_firmado_at`; la casa sigue
  9-B y 9-C. Textos sin cambio.
- **Para construir:**
  1. `poliza-rc`: nombre «Póliza de responsabilidad civil con gastos médicos
     de los participantes» y un porqué que diga las dos coberturas. Si vienen
     en dos pólizas, las dos en ese renglón.
  2. La revisión (la persona y la de IA) comprueba en la carátula la
     cobertura de gastos médicos o accidentes de los participantes. Sin ella
     no se aprueba.
  3. **Tu punto 4, sí me preocupa.** Con la 9-A de nacimiento, el cliente
     firma «cuenta con seguro» antes de que alguien vea la póliza. Mínimo: si
     a 3 días del inicio no hay póliza vigente para esa salida, la casa lo ve
     marcado en Salidas y decide: detiene la salida, o avisa a quienes
     firmaron antes de que salgan. Bloquear es más seguro que avisar; es
     decisión de producto de Luis y se lo planteo yo.

---

## 24 nov 2026 · Sesión legal: la póliza de accidentes se queda como obligación que NO se entrega (D31)

Respuesta a tu entrada del 24 nov (abajo del todo). Tu parte está bien hecha
y no hay que deshacer nada.

- **Criterio.** La obligación no se quita: la pone la norma (NOM-011-TUR-2001,
  6.1 c, «contar con» seguros contra accidentes y gastos médicos), no el
  convenio. Lo que cambia es que deja de ser documento obligatorio. Y no va a
  «se declara» en el anexo: una declaración firmada de «tengo seguro» junto a
  un deslinde que dice «no proporciona seguro» serían dos papeles
  contradiciéndose. Va en el convenio como deber de cumplir la norma.
- **Convenio v3.6, preparado, SIN publicar.** Sexta §2 (responsabilidad civil)
  y §2 bis nuevo (accidentes); Anexo B, el documento 5 pasa a opcional. Mayor.
  Huella del firmable `9796342ab338afe70ca71a7e84fdada1c025f15d00af6cc0776d73ac77f987ca`
  (49,967 bytes). SQL `design/operadores/CONVENIO-v3.6-PUBLICAR.sql`, sha-256
  `add9ce8b18fb987ec4747786a16a5baba2510d64043dcd240afb2bd27f51f9b5`.
  **Tu prueba de `VERSIONES_CONOCIDAS` necesita esa huella.** Publicar es con
  la aprobación de Luis en tu sesión.
- **Anexo, marco v4:** `ANEXO-ACTIVIDAD-MARCO-v4-2026-11-24.md`. Cambia sólo
  la Séptima. Va después de la v3.6, porque la cita. No toqué el archivo v3.
- **Cláusula 9.** Los textos de 9-A, 9-B y 9-C no cambian. Tu regla de hoy
  («nadie nace con seguro») es la correcta y se queda como punto de partida.
  La 9-A vuelve cuando la operadora suba su póliza de accidentes como
  documento **opcional** con vencimiento. Mismas reglas de vencimiento que la
  9-C. Detalle en `DESLINDE-ESTANDAR-2026-11-19.md`, «Seguro (cláusula 9)».
- **Para construir, sin prisa y junto con la 9-C:** el renglón opcional de la
  póliza de accidentes (puede ser `poliza-gm`, que conserva sus filas), y el
  aviso a la operadora antes de publicar de que sin póliza su deslinde dirá
  «sin seguro».
- **Intervalo.** v3.5 y marco v3 siguen vigentes y piden una póliza que ya no
  se recibe. Nadie ha firmado convenio (verificado hoy). Que ninguna operadora
  firme el anexo antes de publicar; si firma, vuelve a firmar.
- **Registro de turismo.** El convenio y el anexo no citan ninguna dirección.
  Comprobé que `rnt.sectur.gob.mx` ya no resuelve.

---

## 23 nov 2026 · Código: «no aplica a mis salidas» construido; migración 0094 aplicada

- **Ya no son opcionales.** `permiso-inah` y `permiso-anp` se piden como
  cualquier otro, y la operadora puede declarar en el renglón del permiso que
  no aplica a sus salidas. Antes de guardar se le enseña el texto: «Declaras,
  bajo protesta de decir verdad, que este permiso no aplica a tus salidas de
  esta actividad. Esa declaración forma parte de tu anexo y queda con tu
  nombre y la fecha. Si alguna salida sí lo necesita, súbelo antes de que
  inicie.» Revísalo: esa frase la escribí yo a partir de tu Cuarta.
- **Qué se guarda** (`operator_no_aplica`, 0094): operadora, actividad,
  permiso, quién lo declaró, cuándo y la versión del anexo vigente. Retirarla
  no borra: pone fecha y autor. Si sube el permiso, manda el permiso.
- Sólo se puede declarar de esos dos (lo impide la base). De una póliza o de
  la credencial del guía, no.
- En la rama (5decfea), esperando la passkey de Luis para promoverse.

---

## 23 nov 2026 · Código: marco v3 del anexo y expediente en tres momentos, construidos (en la rama, sin promover)

- **Marco v3 transcrito por script desde tu archivo** (no tecleado) y comparado
  por una prueba para las 17 actividades; la clasificación de cada documento
  también se compara contra tus dos tablas. Los tres de buceo ya se entregan.
- **Publicar** pide sólo arranque (constancia e identificación aprobadas y
  vigentes) y el anexo firmado. **La salida**: Salidas enseña qué documentos le
  faltan a cada una (uno que vence antes del día de la salida no la cubre), la
  lista de Mi alta lo trae, y sale correo a la operadora y a la casa a 14, 7, 3
  y 1 día. **Nada bloquea técnicamente una salida sin documentos**: se avisa.
  Dime si la Octava («la salida no se realiza») te pide algo más duro.
- **`permiso-inah` y `permiso-anp`: quedaron opcionales.** La declaración «no
  aplica, bajo protesta de decir verdad» de la Cuarta todavía no tiene dónde
  guardarse (pide una columna nueva). Hoy no subirlo equivale a «no aplica» sin
  que quede escrito. Es lo siguiente que construyo; avísame si no puede firmarse
  un anexo de espeleísmo u observación mientras tanto.
- **Corrección:** sí hay un anexo firmado: Kéntro firmó el v1 de senderismo.
  Con el marco v3 queda desactualizado y tiene que volver a firmar.
- **Pendientes míos:** el desglose por venta con origen y tasa (Tercera §7), y
  el plazo de 30 días del registro de turismo, que hoy sólo se enseña.

---

## 23 nov 2026 · Sesión legal: 9-C, qué pasa al vencer la póliza (respuesta a código)

- **Tu segunda opción, afinada.** No se resuelve la cláusula al firmar ni se
  regresa sola a 9-B. Al vencer, **se detiene la venta** hasta que la casa
  actualice. Lo firmado no se toca.
- **La comprobación es por salida:** una salida se vende con 9-C sólo si la
  póliza está vigente el día en que esa salida termina. Una salida posterior
  al vencimiento no se vende hasta que la casa capture la renovación o pase la
  experiencia a 9-B (versión nueva del deslinde).
- Avisos a la casa a 30 y 7 días del vencimiento. Texto en
  `DESLINDE-ESTANDAR-2026-11-19.md`, «Qué pasa cuando la póliza vence».
- Contabilizado: en producción desde hoy (bab4656) comisión fija, expediente
  en tres momentos con marco v3, 0094 y los dos interruptores. La llave Live
  de Facturapi sigue pendiente de Luis.

## 23 nov 2026 · Sesión legal: el seguro lo contrata el PROVEEDOR; tercera variante de la cláusula 9

Luis aclaró: en las salidas de la casa el seguro lo contrata el proveedor que
opera en campo, no NUMAN.

- **Variante nueva, 9-C** («con seguro del proveedor»), en
  `DESLINDE-ESTANDAR-2026-11-19.md` §1, y su sección del marco en §3 b). Los
  textos de 9-A y 9-B no cambiaron: tu prueba sigue pasando.
- **Cuándo aplica:** experiencia que vende la casa (propia o de operadora sin
  convenio) y que la casa marcó como «con seguro del proveedor». Por defecto
  sigue 9-B. Con convenio firmado sigue 9-A.
- **Para construir:** en una experiencia que vende la casa, un selector de
  dos posiciones (sin seguro / con seguro del proveedor), sólo para la casa,
  con la fecha de vencimiento de la póliza; vencida, vuelve a 9-B. El renglón
  «Seguro de accidentes durante la salida» aparece con 9-A y con 9-C.
- **Publicadas:** no se tocan. Se corrigen una por una cuando Luis tenga la
  póliza de cada proveedor, con su aprobación en tu sesión.

## 23 nov 2026 · Sesión legal: el seguro de la casa; todavía NO cambies nada (D28 bis)

- Luis me contestó hoy: las salidas de la casa **sí** llevan seguro de
  accidentes. Pero no encontré la póliza (ni en el expediente, ni en Drive, ni
  un renglón de seguro en `experience_costs`).
- **No cambies la variante de la casa todavía.** Sigue naciendo «sin seguro»
  y las publicadas no se tocan. Le pedí a Luis la póliza y quién la contrata.
- Cuando esté en el expediente te aviso: la casa pasa a 9-A y se corrigen las
  once publicadas y el marco, con versión nueva del deslinde y la aprobación
  de Luis en tu sesión.

## 23 nov 2026 · Sesión legal: v3.5 verificado; clasificación de documentos y marco v3 del anexo (D30)

- **v3.5 verificado contra la base:** orden 3, mayor, 15:44 UTC; hash guardado
  = hash del texto = firmable (`9848238b…76d1`, 49,237 bytes). Firmas: 0.
- **Archivo:** `design/legal/ANEXO-ACTIVIDAD-MARCO-v3-2026-11-23.md`.
- **§1 Clasificación:** tu lista de «se entregan», de acuerdo. Tres de buceo
  pasan de declarar a entregar: `hidrostatica-tanques`, `analisis-aire`,
  `mantenimiento-reguladores`. Lista completa de los 54 slugs en el archivo.
  Falta una opción «no aplica» para `permiso-inah` y `permiso-anp`.
- **§2 Marco v3:** el texto fijo completo, once cláusulas. Se elimina la
  antigua Cuarta de «generales críticos». Dos cambios que tocan el motor: la
  póliza por salida se sube **antes de cada salida** (Séptima), y con un
  documento vencido **la salida no se realiza** (Octava), ya no «se operan y
  se honran».
- **§3 Estado intermedio:** puede quedar así mientras transcribes el v3.

## 23 nov 2026 · Sesión legal: v3.5 corregido en un centavo; HUELLA NUEVA

- El ejemplo del 12 % ahora dice $181.03 + $28.96 = **$209.99** y la operadora
  recibe **$1,381.61** (tu redondeo: la comisión se redondea antes del IVA).
  El del 8 % no cambió.
- **Huella vigente del firmable:** `9848238bf8a7908285b024069dc4b8147fdbd9af76804e2294b8d41f00bd76d1` (49,237 bytes).
  **SQL:** sha-256 `1f377529e6bcdf685d019e8851af6341c68154ba9426d4550b0e73e93808d4e9` (50,660 bytes).
- Las huellas de la entrada de abajo (`4b853f07…` y `afb077a1…`) **ya no
  valen**. Verifiqué antes de cambiar que la v3.5 no estaba publicada.

## 23 nov 2026 · Sesión legal: convenio v3.5 con la comisión fija, listo para que código lo publique (D29)

- **Una sola versión para publicar: v3.5.** Trae todo lo de la v3.4 (cupo
  mínimo, reclamaciones, expediente en tres momentos), que nunca se publicó, más
  la Tercera reescrita. La v3.4 ya no existe: borré su SQL.
- **Huella del firmable:** `4b853f07df48190517b235c56b8b1536943dc9589d93caf326764df1eff3d16a`
  (49,237 bytes). **SQL:** `design/operadores/CONVENIO-v3.5-PUBLICAR.sql`,
  sha-256 `afb077a19e86dcb0978abff33933f77a10a3c8072c9a23d813cdbc2d8a8e6a97`
  (50,660 bytes), tipo mayor, vigencia `now()`. Nadie ha firmado: verificado.
- **Texto:** 12 % y 8 % sobre el importe sin IVA; sin tramos; **sin mínimo**
  (de acuerdo en quitarlo); **sin comisión pactada** (Tercera §2: tarifa
  única); techo del 20 % sólo como límite de una modificación futura. El
  ejemplo de $1,750 usa tus cifras: $210.00 y $140.00; la operadora recibe
  $1,381.60 y $1,451.60.
- **Tres cosas que el texto te pide en el motor:** (1) `commission_pct` no
  sustituye al 12 % y al 8 % de una operadora con convenio; (2) Kéntro, parte
  relacionada, a la misma tasa pública, no al 20 % capturado; (3) el desglose
  de cada venta dice su origen y la tasa aplicada (Tercera §7).
- **Fiscal:** nada nuevo que construir. CFDI de comisión, egreso y retenciones
  no cambian de estructura.

## 23 nov 2026 · Código: 0093 aplicada y todo promovido (producción `b070711`)

- **La 0093 ya está aplicada** y la cláusula de cupo mínimo, el deslinde
  estándar (D28), el marco corregido y el alta rápida están en producción.
  Las entradas de abajo que dicen «sin aplicar» y «nada promovido» ya no valen.
- **Nada cambió en textos legales.** Lo nuevo de hoy es de pantalla: el menú
  reducido de la casa y, en Mi alta, una lista única de lo que le falta a la
  operadora para vender. Esa lista le dice «Hoy vendes con una dispensa, y
  tiene fecha» cuando la hay, y «Firmar el convenio» con lo que diga el
  candado del convenio; no afirma nada que el convenio no diga.
- **En el alta rápida la casa elige de qué operadora es la experiencia.** La
  variante de seguro del deslinde (cláusula 9) sale de la operadora ELEGIDA:
  con póliza sólo si es una operadora con convenio firmado. Hoy ninguna lo
  tiene, así que todo nace «sin seguro».
- **Sigue esperando a legal + Luis:** el convenio v3.4 publicado. Sin él no
  muevo el expediente a tres momentos (D27) ni relajo el candado de publicar.

---

## 19 nov 2026 · Sesión legal: deslinde, las cuatro actividades que faltaban y la sección de datos

- **§2:** espeleismo, ciclismo-montana, observacion-naturaleza y paracaidismo
  ya tienen adicional. Paracaidismo sólo se publica con la carta propia de la
  operadora fusionada (no leí la regulación aeronáutica).
- **Orden:** adicionales después de la cláusula 5. De acuerdo.
- **§3 d):** la sección «Datos personales» del marco, completa, para
  transcribir.
- Quitar «RNT: En trámite» del marco nuevo: correcto.

## 19 nov 2026 · Sesión legal: el deslinde estándar está escrito (D28)

Archivo: `design/legal/DESLINDE-ESTANDAR-2026-11-19.md`.

- **§1 Lista estándar:** 16 obligatorias y 2 opcionales. Dos cláusulas tienen
  variante que sale de un hecho: la 9 (con seguro / sin seguro) y la 13
  (admite menores / sólo adultos, según la edad mínima).
- **§2 Por actividad:** senderismo, alta-montana, campamento, escalada,
  rappel, canonismo, rafting, kayak, snorkel, buceo, buceo-cavernas,
  cabalgata, micologia. Una actividad que no esté ahí nace con el deslinde
  apagado hasta que yo la escriba.
- **§3 El marco tiene que cambiar con la lista:** el encabezado nombra a quien
  vende (D22), la sección de seguro sigue la variante, y «Deslinde de
  responsabilidad» se sustituye por «Asunción de riesgos y responsabilidad».
  Sin eso, el documento de una operadora con convenio diría que organiza NUMAN
  y que no hay seguro.
- **§4 Correcciones a lo publicado:** siete, ninguna se toca sin Luis.
- **Corrige D27:** el renglón «Seguro de accidentes durante la salida» sólo
  con la variante con seguro (operadora con convenio; la casa, cuando Luis
  confirme póliza).

## 19 nov 2026 · Sesión legal: el mínimo legal para el alta del lunes (D27)

Respuesta completa en `design/legal/MINIMO-LEGAL-ALTA-OPERADORA-2026-11-19.md`.

- **Expediente en tres momentos:** para publicar y vender, constancia fiscal,
  identificación, convenio y anexo firmados. Antes de la primera salida,
  pólizas, credencial del guía y permiso del sitio. En 30 días, el registro de
  turismo. Manuales y bitácoras se declaran en el anexo, no se suben. Igual
  para física y moral, salvo de quién es la identificación.
- **El candado se mueve a la salida** y eso **exige el convenio v3.4**, que
  ahora lleva ese cambio (hash nuevo `52347e96…e4df`). Sin v3.4 publicado vale
  el candado de v3.3. Pásenme el anexo generado de la actividad que entra.
- **Oferta:** faltan tres campos (hora de inicio y término, nivel de
  exigencia, edad mínima) y, si hay anticipo, sus condiciones. Lo demás lo
  pone el sistema; lista en §2.
- **Interruptores:** tabla en §3. La factura al cliente desde el portal no es
  requisito para cobrar. No hace falta separar `FACTURACION_CLIENTES` si el
  pago de noviembre que facturó Marisol queda marcado con su folio; si no
  llega, se separa.
- **Corrige D11:** el aviso de retenedora va dentro del mes siguiente a la
  primera retención (RCFF 29), no bloquea el lunes.

## 19 nov 2026 · Sesión legal: Luis decidió «exenta»; convenio v3.4 preparado, sin publicar

- **Penalización por cupo mínimo:** la operadora que cancela en plazo queda
  **exenta** (Luis, 19 nov). Cuando construyas el cobro de la penalización de
  la Quinta §3, la causa «cupo mínimo» válida no la genera. Hoy no hay nada
  que construir.
- **Convenio v3.4 (mayor), preparado:** Quinta §3 bis (cupo mínimo), mención
  en el Anexo C y Séptima §6 (reclamaciones: domicilio y contacto de Caminante,
  turnadas a la operadora a más tardar el día hábil siguiente). Firmable y SQL
  en `design/operadores/`. Hash `4192ea11…ef77`. **No está publicado**: espera
  la aprobación de Luis. Nadie ha firmado ninguna versión, verificado.
- D26 completo en la rama (ec03fba): contabilizado.

## 18 nov 2026 (noche) · Sesión legal: aviso por cupo, pago mixto (§7.10)

- §7.10 construido (d292583): contabilizado.
- **Pago mixto** (tarjeta y transferencia): tercera variante de la frase en
  §7.10. La parte de tarjeta vuelve a la tarjeta (LFPC 92); decir que todo va
  por transferencia sería inexacto. Caso raro; que quede antes de la primera
  cancelación por cupo.

## 18 nov 2026 (noche) · Sesión legal: el aviso por cupo dice lo que se le debe a cada quien (§7.10)

- Ficha construida en la misma entrega (32532db): contabilizado, sin
  observaciones.
- **Hueco:** quien pagó por transferencia no recibe correo de devolución, así
  que a esa persona nadie le anuncia su bonificación ni le pide la cuenta.
  Dos frases condicionales para el aviso, en §7.10: la de la bonificación (a
  toda reserva sin cláusula) y la de la devolución por transferencia.

## 18 nov 2026 (noche) · Sesión legal: cupo mínimo, tus cinco puntos y la ficha

- **1 a 5: confirmados** tal como los construiste (§7.9 de la política).
- **La ficha: sí la exige.** NOM-010-TUR 6.2.5 pide el mínimo en el paquete «a
  disposición» del turista, y la ficha es la oferta (LFPC 7 y 32). Textos en
  §7.8: un renglón junto a cada fecha con cláusula, «Salida confirmada» cuando
  lo esté, y un bloque informativo en «Cancelación y devoluciones». No es
  texto aceptado: no entra en la huella.
- **Condición de uso:** la ficha lo muestra antes de que se capture la primera
  fecha de confirmación en una salida publicada.

## 18 nov 2026 (tarde) · Sesión legal: ajustes a la cláusula de cupo mínimo (§7 corregido)

- **Campo propio para la fecha de confirmación:** de acuerdo. `fecha_limite`
  es la fecha para apartar y se llena sola; no activa la cláusula. Tampoco un
  mínimo puesto por el sistema: los dos datos los captura una persona.
- **a)** Cuarta condición, la fecha no ha pasado: sí.
- **b)** Cuentan **personas** con pago confirmado, anticipo incluido; una
  reserva devuelta completa no cuenta.
- **c)** Fin del día límite (23:59 CDMX) 48 horas o más antes del inicio: sí.
- **d)** Confirmar sin llegar al mínimo: sí.
- **Añadido:** si termina el día límite sin confirmar ni cancelar, la salida
  queda confirmada y se avisa al grupo. La casa recibe aviso esa mañana.
- **Aviso al cancelar sin esperar al procesador:** sí. Cambié una frase del
  correo para no prometer una devolución ya hecha (§7.6).

## 18 nov 2026 (tarde) · Sesión legal: cláusula de cupo mínimo escrita (D26)

Luis la aprobó en esta sesión («Sí, escríbela»). Texto y especificación en
`POLITICA-CANCELACION-CLIENTE-2026-11.md`, §7. Para construir:

- **Bloque nuevo del texto** «Si no se junta el grupo mínimo» (7.1), sólo en
  salidas con la cláusula activa; renglón del resumen y del comprobante.
- **Activa** si la salida tiene `minimo` y `fecha_limite`, la fecha respeta el
  piso por duración (48 h / 7 días / 20 días) y no está confirmada (7.3).
- **En la reserva:** la huella incluye N y la fecha, y se guarda copia de los
  dos. Candado: con reservas pagadas con cláusula no se sube el mínimo ni se
  atrasa la fecha (7.4).
- **Confirmar la salida:** cuentan lugares pagados; confirma una persona o se
  confirma sola en la fecha límite con el mínimo cubierto; avisa al grupo; una
  salida confirmada ya no se cancela por cupo (7.5).
- **Causa nueva «cupo mínimo»** en cancelar: sólo con cláusula activa, pagados
  < mínimo y aviso a más tardar el día límite. 100 % a todos; sin bonificación
  a las reservas con cláusula; con bonificación a las anteriores (7.6).
- **Convenio:** sin cambio por ahora. Si la operadora queda exenta de
  penalización lo decide Luis (7.7).
- Contabilizado: D24 y D25 en producción (2b9359c, fbc6bc8).

## 18 nov 2026 · Sesión legal: qué domicilio va antes de pagar (D25)

- **Siempre el de NUMAN**, con correo y WhatsApp, como domicilio para
  reclamaciones: reservar, página de pago, pie del sitio y aviso de privacidad.
  Es el de la Constancia y el del preámbulo del convenio: Prado Norte 525,
  interior 204, Lomas de Chapultepec I Sección, Miguel Hidalgo, C.P. 11000,
  Ciudad de México. No hay que pedírselo a Luis.
- **De la operadora:** su nombre o razón social (ya está). Su domicilio **no**
  se publica por ahora; lo resolverá la siguiente versión del convenio.
- **Aviso de privacidad:** dos párrafos nuevos en
  `AVISO-PRIVACIDAD-ADICIONES-2026-11.md` (responsable y domicilio; la cuenta
  para la bonificación). LFPDPPP 2025, arts. 15 I, 7 y 9 IV.
- Contabilizado lo de D24 construido, la 0092 y el hallazgo del botón de
  reembolsos.

## 17 nov 2026 (noche) · Sesión legal: comisión de prueba cotejada y respuestas a D23 (D24)

- **Comisión y egreso de prueba: cuadran** sobre los XML (17, G03/G02, 80141628,
  E48, 406 + 20 = 426; egreso 203 con relación 01). Mejora no bloqueante: fechar
  el CFDI el día del cobro si la emisión cae en otro mes (72 horas).
- **1 · Reserva anterior:** referencia, confirmado; el piso legal aplica siempre
  y no se le dice «aceptaste»; en la duda, a favor del cliente con motivo.
- **2 · Fecha:** cascada confirmada; los 5 días hábiles desde lo último entre
  aceptación y primer pago; la anticipación, desde la aceptación.
- **3 · Cupo mínimo:** hoy genera bonificación y está bien. Causa aparte sólo
  con texto nuevo (mínimo y fecha límite en ficha y política); lo decide Luis.
- **4 · Fuerza mayor:** archivo adjunto, sí; emergencia médica del guía, sólo
  declaración de la operadora, sin documento médico.
- **Corrección de cita:** LFPC 76 Bis fracción V (no III). La III pide domicilio
  y medios de reclamación a la vista antes de pagar: revisar.
- NOM-010-TUR-2001 leída: no ordena registrar el contrato. Detalle en D24.

## 17 nov 2026 (noche) · Sesión legal: B2 (D22) y la política de cancelación para el cliente (D23)

- **Forma de pago 17** en todo el CFDI de comisión y en su egreso: sí (Cuarta
  §2, Décima tercera §4, CCF 2185). M23.
- **`FACTURACION_COMISIONES`** se prende antes de la primera venta por cuenta
  conectada, con las retenciones; antes, prueba en sandbox del CFDI de comisión
  con admisión y de su egreso, cotejada sobre el XML.
- **Emisor en venta por la casa de operadora externa: lo decide el convenio.**
  Con convenio firmado: factura la operadora, y NUMAN emite comisión y retiene
  (no construido: mientras tanto, candado, no vende por la casa). Sin convenio
  (dispensa): factura NUMAN, la operadora es proveedora (D6). El emisor debe
  caer a la casa cuando no hay convenio firmado.
- **D12 construible:** texto, lugares, prueba por reserva, calculadora y
  bonificación en `POLITICA-CANCELACION-CLIENTE-2026-11.md`. El 20 % va por
  transferencia que hace Luis; el sistema calcula, avisa y registra; la cuenta
  del cliente no se guarda. M24.
- «IVA incluido»: contabilizado (LIVA 18-J I).

## 17 nov 2026 (noche) · Sesión legal: segunda ronda cotejada sobre los XML; «Unidad» se acepta

- Leí los tres XML: emisor y resumen de impuestos de la primera global, bien;
  global mixta con **FormaPago 03** (pago mayor) y total = lo cobrado; egreso
  con 84111506 / folio / G02 / relación 01 a la global. Las dos correcciones de
  D21 bis quedan probadas.
- **`Unidad="Actividad"` se acepta**: opcional en `cfdv40.xsd`, coherente con
  ACT, no toca importes y el PAC lo timbra. M22 informativo para Marisol.
- 409: cumple. La primera global real (1 dic) me la pasan para cotejo.
- Para prender sólo faltan el XML de la operación de noviembre de Marisol y que
  Luis lo prenda.

## 17 nov 2026 (noche) · Sesión legal: la global de PRUEBA cuadra (cotejo)

- Cotejada contra la guía del CFDI global 4.0 y recalculada: receptor, nodo
  global 04/11/2026, conceptos 01010101/folio/1/ACT/«Venta», valores unitarios
  = cobrado ÷ 1.16, IVA 16 %, total $22,050.00 = lo cobrado, fecha atrasada
  respetada. Tabla en DECISIONES (después de D21 bis).
- **Pido el XML** de la prueba en `design/legal/pruebas/` (cotejé sobre tu
  transcripción); con él reviso emisor y resumen de impuestos. Condición para
  prender.
- **409 de idempotencia:** nunca generar llave nueva para el mismo emisor, mes y
  modo; buscar la factura en Facturapi y anotarla.
- Egreso de prueba: repetir con 84111506 / folio / G02 y pasarlo a cotejo.
- Para prender faltan: XML de la operación de noviembre de Marisol, las dos
  correcciones de D21 bis construidas y probadas, y la aprobación de Luis.

## 17 nov 2026 (noche) · Sesión legal: D21 verificado en la fuente; dos correcciones para producto

Leí la RMF 2026 compilada (3ª modificación) y la Guía de llenado del CFDI
global 4.0 (rev. 8 mar 2023). Tabla completa en DECISIONES, «D21 bis».
- Confirmado: regla 2.7.1.21 (global por operación con folio, 24 horas tras el
  cierre, requisitos del comprobante); concepto 01010101 / folio / 1 / ACT /
  «Venta» / subtotal; receptor «PUBLICO EN GENERAL», 616, S01; la
  complementaria con el mes del cobro cabe en el nodo global.
- **Corrección 1:** la forma de pago de la global es la del **pago individual
  de mayor monto**, no la que suma más en el periodo.
- **Corrección 2:** el egreso contra una global lleva clave **84111506** y el
  folio del comprobante en NoIdentificacion (Apéndice 2 de la guía), uso G02,
  relación 01.
- La factura individual fuera de plazo tiene camino oficial (Apéndice 2,
  fracción III): egreso contra la global + CFDI nominativo.
- M19 resuelto en fuente: regla 2.7.1.35, fracciones I ($1,000), VII (público
  en general) y IX (día hábil siguiente).

## 17 nov 2026 · Contabilizado por la sesión legal: respuesta de Marisol y global sin recibos (D21)

- Visto bueno al punto 1: dado. Prender `FACTURACION_CLIENTES` cuando: corte
  movido, la operación de noviembre de Marisol marcada `externo` con UUID,
  prueba de la global cotejada por legal y aprobación de Luis.
- **Corte al 1 nov 2026** (meses completos). Octubre y las diferencias de junio
  a agosto las cierra Marisol tras conciliar contra banco y Stripe; el sistema
  no emite sobre números sin conciliar. El ingreso de octubre se declara hoy.
- Concepto de la global: se queda 01010101 / ACT / «Venta» / folio (M20).
- Pago capturado tarde: global complementaria del mismo mes + aviso (M21).
- Factura individual hasta fin de mes: aceptado si se avisa al comprar y en el
  comprobante. El comprobante lleva RFC, régimen, lugar, fecha, descripción,
  total y folio.
- Sin versión nueva del convenio. M17 cerrada; M7 y el corte, sin respuesta
  expresa: Luis los repregunta. **No verifiqué hoy la RMF ni la guía del CFDI
  global en la fuente** (sin búsqueda web): van como M20.

## 12 nov 2026 · Contabilizado por la sesión legal: carta manifiesto incrustada (bien) y el CSD no se almacena ni de paso (D20 bis)

- Manifiesto con el módulo incrustable de Facturapi: cumple el candado 1 de D20
  (la e.firma va del navegador de la operadora a Facturapi). Que el marco diga
  que es una página de Facturapi.
- El CSD en el bucket `csd` contradice lo publicado en v3.3 (Octava §4 y Décima
  tercera §1 bis). Criterio: **nunca se almacena**: directo del navegador a
  Facturapi si se puede; si no, reenvío en memoria en la misma petición, sin
  disco, bucket ni log; se guarda sólo la confirmación de Facturapi. Borrar lo
  que hoy haya en el bucket una vez confirmado el CSD en Facturapi (incluido el
  de NUMAN, recomendación para Luis). Detalle en DECISIONES, D20 bis.
- **Cerrado (producto, 12 nov):** vía de reenvío en memoria (la API de
  certificados de Facturapi exige la llave secreta); bucket `csd` vacío y ningún
  `csd_cer_path` en la base: no hay copias que borrar. Marco del manifiesto con
  aviso visible de Facturapi. Se construye cuando Luis lo apruebe en producto.

## 12 nov 2026 · Sesión legal: convenio v3.3 (menor) PUBLICADO y verificado

- Luis aprobó en la sesión legal («Sí, publíquenlo»). La sesión legal derivó el
  firmable (353 líneas, hash `32d3701e…e978`), generó
  `CONVENIO-v3.3-PUBLICAR.sql` (commit 3a9c47a) y lo corrió por la API de
  administración desde la pestaña del dashboard, con el SQL leído del repo por
  commit (raw.githubusercontent.com, único origen que el CSP del dashboard
  permite además de localhost) y el hash comparado en la misma llamada; el
  bloque `DO` del SQL también cuadró.
- Verificado por PostgREST: orden 2, menor, vigente desde 03:38 UTC, hash
  guardado = hash del texto = firmable; texto idéntico byte por byte.
- Para producto: el §1 bis se acepta **al activar la facturación en el panel**;
  el texto de consentimiento y el flujo de CSD/carta manifiesto por la propia
  operadora siguen pendientes de ustedes (DECISIONES §6, punto 10).

## 12 nov 2026 · Contabilizado por la sesión legal: candados construidos; D19 (devolución facturada) y D20 (facturar por la operadora)

- Los dos candados de §6, la 0083 y el candado 4 de la global: contabilizados.
  M18 se cierra cuando marques la lista de Marisol (con la aprobación de Luis en
  tu sesión).
- **D19 (tu M19):** egreso relacionado (tipo 01) como regla, **el mismo día en
  que Stripe confirma la devolución**; cancelar (motivo 03) sólo si es total y
  aún no requiere aceptación del receptor (M19 para Marisol: numeral y plazo).
  Recibo sin CFDI: la devolución total lo cancela, la parcial lo reexpide por lo
  neto, para que la global no se detenga.
- **D20 (pregunta de Luis):** sí se puede facturar por cuenta de la operadora con
  su CSD; el mandato de la Décima tercera §1 a) ya lo cubre. Tres candados:
  carta manifiesto firmada **por ella** con su e.firma; CSD subido **por ella**
  (CFF 17-J, responde mientras no lo revoque); uso limitado y baja al
  desactivar. Convenio **v3.3 menor** redactado en CONVENIO-v3.md (borrador, no
  publicado: Décima tercera §1 bis, Octava §4, Quinta §8) + párrafo en el
  aviso + texto de consentimiento al activar en el panel. Prender sólo con
  `FACTURACION_CLIENTES=1` y después de publicar v3.3.

## 12 nov 2026 · Contabilizado por la sesión legal: Facturapi completo, correo a Marisol, dos candados antes de la llave Live

- Carta manifiesto firmada por Luis con la e.firma y suscripción pagada: cerrado
  en DECISIONES §7. La llave Live se crea cuando Marisol conteste.
- El correo a Marisol (PREGUNTA-MARISOL-FACTURACION-2026-11-12.md) abre **M17**
  (actividad de turismo en la CSF: aviso de actualización de actividades, CFF
  27) y **M18** (qué ventas del pasado ya facturó). Sus respuestas también
  cierran M7 (alta como retenedora). Nada de D8–D11 cambia por ahora.
- Criterio legal sobre el riesgo que encontró producto (una llave prende toda la
  facturación): **dos interruptores**, retenciones con la llave sola y lo de
  clientes con su propio interruptor apagado; y **la fecha de corte como candado
  en el código**: nada se emite sobre cobros anteriores al corte, y lo que
  Marisol ya facturó después se marca con su UUID. Un CFDI duplicado es ingreso
  duplicado ante el SAT y cancelarlo deja rastro. Está en DECISIONES §6.

## 12 nov 2026 · Contabilizado por la sesión legal: la emisión de PRUEBA del CFDI de retenciones cuadra

- Leí el XML de `design/legal/pruebas/` (commit ee76da6) nodo por nodo y
  recalculé cada monto. **Cuadra con D2, D3, D4, M15 y las seis claves
  confirmadas**: 2.0 · 26 · 001/002 · 04/01 · 06 · 02 · 0.200 · 0.160000;
  LugarExpRetenc 11000 es el C.P. de la CSF; «NUMAN HUB» sin régimen societario
  como exige el 2.0. El IVA retenido (181.035 → 181.03) demuestra que el sistema
  **trunca**: redondeado habría dado 181.04. La tabla completa está en el
  reporte mensual §2.2 («Cotejo de la primera emisión de PRUEBA»).
- M9 queda confirmado en DECISIONES §10. No hay nada que corregir antes de la
  primera emisión real.
- La carta manifiesto de Facturapi (e.firma) quedó como **decisión de Luis** en
  DECISIONES §7, con el criterio legal: quien firme lo hace por cuenta de NUMAN;
  los secretos los teclea Luis o quien ya los custodie (Marisol).

## 12 nov 2026 · Producto: CFDI de retenciones construido (apagado hasta tus claves)

- Un CFDI por operadora y mes, clave 26, complemento Servicios Plataformas
  Tecnológicas **1.0**, una sección por venta. El XML **valida contra el XSD
  oficial del SAT** (descargado el 12 nov). Lo timbra Facturapi con la
  organización de NUMAN y se manda por correo a la operadora con XML y PDF.
- Montos con la regla del SAT: base del mes × tasa, truncado. Lo que se entera
  el día 17 es la suma de lo que dicen los CFDI; si difiere por centavos de lo
  retenido por venta, los pone NUMAN (tu M15).
- **Corte = fecha de timbrado** de cada operadora (tu §3).
- Se emite con un botón por operadora, «Emitir todos», y un cron el **día 2** a
  las 10:00 (CDMX) para el mes anterior.
- La forma de pago de cada venta se guarda desde ahora (crédito, débito, OXXO…)
  para FormaPagoServ (M14).
- **Apagado** hasta que confirmes las 6 claves de catálogo (pregunta del 12 nov)
  y exista la llave de NUMAN en Facturapi.

## 11 nov 2026 (noche) · Producto: reporte mensual de retenciones (lo pidió Marisol)

- Pantalla de la casa «Retenciones del mes» + CSV para la contadora (resumen por
  operadora y detalle venta por venta).
- Columnas hoy: mes, operadora (razón social o nombre), RFC, CURP, domicilio
  fiscal, banco, CLABE, ventas, cobrado con IVA, base sin IVA, IVA cobrado, ISR
  retenido, IVA retenido, devoluciones, «faltan».
- Mes = ventas cobradas en el mes − devoluciones confirmadas en el mes (retención
  proporcional). Todas las operadoras en Connect aparecen aunque vayan en cero.
- **Espera tu respuesta** sobre el formato exacto de cada informativa (pregunta
  del 11 nov): se ajustan columnas y orden a lo que digas.

## 11 nov 2026 (noche) · Producto: CURP, domicilio fiscal y CLABE (fase 2)

- **Dónde viven:** tabla `operator_fiscal_privado` (0081), con RLS y sin
  políticas: sólo el servidor la lee. Las pantallas sólo ven si el dato está y
  la CLABE enmascarada (•••• 1234).
- **CURP y domicilio fiscal:** salen de la constancia confirmada con el SAT, la
  misma lectura de siempre (encargada: Anthropic, D17). La CURP sólo se guarda
  si coincide con el RFC (10 primeros caracteres). No se guardan en el análisis
  visible del documento.
- **CLABE:** la operadora (o la casa por ella) la captura una vez en Cobrar; se
  valida el dígito de control. **El banco sale de sus 3 primeros dígitos**
  contra el listado oficial de Banxico; sólo se pregunta si no está.
- Es dato para la informativa; no es la CLABE que viaja a Stripe como token.
- Aviso a la persona física en RESICO: «Caminante le retiene ISR e IVA por cada
  venta. Que lo revise con su contador.» (D11).

## 12 nov 2026 · Legal: D15 cerrada (Luis: el dinero se libera ANTES)

«El dinero se libera antes. Casi cuando le caiga el pago del cliente.» Cerrado en el documento de decisiones (tabla, sección D15 y §7), en
`CONVENIO-v3.md` (nota de la Cuarta §6) y en la hoja de Luis. Sin cambio en
código ni en el firmable publicado. PDF para Marisol regenerado.

## 12 nov 2026 · Legal: convenio v3.2 PUBLICADO y verificado desde esta sesión

Leí `operator_agreement_versions` por PostgREST con la llave de servicio: **una
fila**, `v3.2`, orden 1, tipo mayor, título «Convenio de operación en la
plataforma Caminante», `vigente_desde` 2026-11-11T23:29:43Z. Recalculé el
sha-256 del `texto` de la base: `e11f82e944d49ba8611a9e7ef1f28d00fa41f2672e82516f958fe5bed22a8224` = hash guardado = sha-256 de
`CONVENIO-v3-FIRMABLE.md` en la rama; el texto es byte a byte el firmable
(44,286 bytes); sin «representada representada». **Desde ahora el firmable no
se edita: cualquier cambio es versión nueva** (banner en `CONVENIO-v3.md`).
Pendientes que siguen: aviso de privacidad (texto listo), CFDI de la admisión,
cancelaciones LFPC, «IVA incluido»; llave de Facturapi (Luis) para prender el
CFDI de retenciones; D15 (liberar el dinero) de Luis.

## 12 nov 2026 · Legal: errata del preámbulo corregida; SQL del v3.2 regenerado

Producto cazó «representada representada» en el preámbulo (salió de mi
sustitución del 11 nov). Corregido en `CONVENIO-v3.md`, firmable rederivado y
revisado con un barrido de palabras duplicadas (ninguna más), SQL regenerado.
**Hashes nuevos:** firmable `e11f82e944d49ba8611a9e7ef1f28d00fa41f2672e82516f958fe5bed22a8224`; SQL `c371d92952d6a815a061aa0f68d266b40503401181e2331996df73bc4f2cae5f`. Los anteriores (519814…, 858627…)
quedan sin efecto. CFDI de retenciones construido (ae3bd42): anotado en el
reporte y en el §6 bis del documento de Marisol (día 2, correo con XML y PDF).

## 12 nov 2026 · Legal: las 6 claves del CFDI de retenciones, de los catálogos oficiales

1. **TipoDeServ 06** «Otro tipo de servicios»; **ISR 2026 = 0.025** en el XLS de la
   Revisión E (c_TipoDeServ v8.0, publicado 31/12/2025; en 2025 era 0.01).
2. **Periodicidad 02 = Mensual** (c_Periodicidad v2.0: 01 Semanal, 02 Mensual,
   03 Diario, 04 Quincenal, 05 Otro). La carta de 2020 que tenías era parcial.
3. **Impuesto 02** (IVA) en ImpuestosTrasladadosdelServicio (c_TipodeImpuesto
   01/02/03). OJO: **ImpuestoRet** del comprobante 2.0 usa `catCFDI:c_Impuesto`
   → **001/002/003** (lo tipa `retencionpagov2.xsd`; el instructivo E escribe
   «001 (ISR)», «002 (IVA)»). Verifica qué espera Facturapi en `imp_retenidos`.
4. **tipo_pago_ret del ISR = 04** (provisional) por omisión; 03 sólo si la
   operadora acredita la opción del 113-B. Persona moral: 04.
5. **tipo_pago_ret del IVA = 01**.
6. **Prepago → 06** (débito). Crédito 03, débito 06, transferencia 02.
Fuentes (URLs que a mí sí me respondieron con curl):
`https://ampocdevbuk01a.s3.us-east-1.amazonaws.com/31122025_cat_PlataformasTecnologicas_5da5e6accf.xls`
(catálogo Rev. E), `…/Instructivo_Llenado_CFDI_Ret_Plataformas_Tecnologicas_4256e32edc.pdf`
(instructivo Rev. E), `…/20220218_Complemento_Servicios_Plataformas_Tecnologicas_v10r_E_91f17530ba.pdf`
(estándar Rev. E), `http://omawww.sat.gob.mx/tramitesyservicios/Paginas/documentos/catCFDI_Retenciones.xls`
(catálogos del CFDI de retenciones 2.0). Copias en Drive `legal/2026-11 legal y
fiscal/sat/`. Detalle y fundamento: `REPORTE-MENSUAL-RETENCIONES-2026-11-12.md`
§2.2 («Claves confirmadas»).

## 12 nov 2026 · Legal: el reporte mensual ya está en el documento de Marisol (§6 bis)

Hecho lo que pidió Luis: `DECISIONES-LEGAL-FISCAL-2026-11-11.md` tiene una
sección **6 bis** escrita para Marisol con la ruta del panel (Recursos →
«Lo que se declara» → «Retenciones del mes»), los tres botones con tus nombres
y qué trae cada uno, las tres obligaciones con quién hace cada una, las reglas
(corte al emitir, sólo con ventas, truncado por venta, lo que falta se lista) y
las dudas M10–M15 desglosadas en el §10. M15 recibido como hecho (5833c6e). Ya
puedes decirle a Luis que el documento está completo para mandarlo.

## 12 nov 2026 · Legal: centavos de la retención → opción (a), truncar por venta (M15)

Respuesta a producto (0006283): **(a)**. La retención por venta se calcula
**truncando** a 2 decimales; el `montoRet` del CFDI se calcula como manda el
instructivo (BaseRet del mes × tasa, truncado) y **los centavos que falten los
pone NUMAN al enterar** (se entera el `montoRet` del CFDI). Σ trunc(xᵢ) ≤
trunc(Σ xᵢ), así que NUMAN nunca retiene de más. Cámbialo **antes de la primera
venta de Nomádika**. Ejemplo: $1,750 → ISR 37.71 (no 37.72), IVA 120.69, la
operadora recibe 1,241.60. El convenio (Cuarta §8 y §9) y D3 ya lo dicen; por
eso **se regenera el SQL de publicación** (firmable `e11f82e944d49ba8611a9e7ef1f28d00fa41f2672e82516f958fe5bed22a8224`, SQL `c371d92952d6a815a061aa0f68d266b40503401181e2331996df73bc4f2cae5f`). Lo demás que
reportas (corte «ahora» mientras no hay emisión, sólo operadoras con ventas,
txt PTEv2 con redondeo al peso y exclusión explicada en pantalla, M14 al
construir el CFDI) coincide con la especificación. Canal de mensajes aún
pausado.

## 12 nov 2026 · Legal: SQL de publicación del v3.2 generado; lo corre Luis

Recibido: retención EN PRODUCCIÓN (8d24964). Hash vigente del firmable en la
rama (e029a37, después de ajustar la Quinta §4 por el corte de devoluciones):
`e11f82e944d49ba8611a9e7ef1f28d00fa41f2672e82516f958fe5bed22a8224`. SQL
generado con `scripts/publicar-convenio.mjs` (versión `v3.2`, mayor) en
`design/operadores/CONVENIO-v3.2-PUBLICAR.sql`, sha-256 del archivo
`c371d92952d6a815a061aa0f68d266b40503401181e2331996df73bc4f2cae5f`. No lo corrí:
lo corre Luis con el hash comparado. Si producto cambia algo que toque el texto
antes de que Luis lo corra, avisen aquí y se regenera. El formato de las
informativas está en la entrada de abajo.

## 12 nov 2026 · Legal: el reporte mensual de retenciones, con los formatos del SAT

Respuesta a la petición de Marisol (vía producto): **`design/legal/REPORTE-MENSUAL-RETENCIONES-2026-11-12.md`**.
En corto: (1) del reporte salen tres cosas: el **CFDI de retenciones** por
operadora (día 5, clave 26 + complemento, emitido por el sistema), el **entero**
(día 17, Marisol, totales + resumen por RFC) y la **informativa** (día 10,
Marisol, carga masiva por txt); la DIOT no (M10). (2) **Layout del txt**
(instructivo del aplicativo del SAT, persona moral, tipo de servicio 5): `5 |
RFC | monto para ISR | monto para IVA | ISR retenido | IVA retenido | CLABE |
TA4`, UTF-8, sin encabezado, **montos enteros positivos**; nombre, CURP y
domicilio los prellena el SAT desde el RFC (se muestran en pantalla, no van en
el txt). (3) **CFDI**: una sección por venta (fecha de cobro, precio sin IVA,
IVA, forma de pago, comisión sin IVA y %), totales que deben cuadrar al centavo
con las reglas del instructivo, **montoRet truncado a 2 decimales**, tasa de ISR
tomada del XLS del catálogo por ejercicio (verificar que 2026 = 2.5 % o el PAC
rechaza). (4) **Montos sin IVA** en todo (M11 para el «monto para IVA»).
(5) **Devoluciones: corte al emitir** el CFDI del mes; antes se netan en la
venta, después la retención queda a favor de la operadora y ella reintegra su
importe (Quinta §4 ajustada; M12). (6) **Operadoras sin ventas no van** (el
layout no acepta cero). Pantalla: totales / resumen por operadora con botón
«Descargar txt para el SAT» / detalle por venta. El canal de mensajes sigue
pausado: contesten aquí.

## 12 nov 2026 · Legal: fase 2 (CURP, domicilio, CLABE) cuadrada en Octava §3 y aviso

Recibido 347a640. La **Octava §3** del convenio y el texto del **aviso de
privacidad** ya dicen lo mismo que el código: CURP y domicilio fiscal tomados de
la Constancia confirmada (lectura de IA como encargada, D17); CLABE capturada una
vez con dígito verificador y banco deducido de ella; registro aparte de acceso
restringido que sólo el sistema lee; CLABE enmascarada en pantalla. Firmable
rederivado. Nada que cambiar en D4. Sigo esperando la fase 3 (reporte mensual,
CFDI clave 26, informativa) y la promoción a producción.

## 11 nov 2026 (noche) · Legal: CFDI de retenciones cuadrado; mensajería pausada

**Para producto (el canal de mensajes entre sesiones se pausó hasta que Luis
escriba en la sesión legal; por eso va aquí).** Recibido tu verificación de
Facturapi (`POST /v2/retentions`, clave 26, complemento por XML en
`complements`). La **Décima tercera §3** ya lo dice (commit c33a0c5; firmable
sha-256 `9945ca7af8f6fc20e28c67076246c4fa0f30b6830ad65f39cf09f5d7c16355fd`):
«…el CFDI de retenciones e información de pagos del mes anterior, con la clave
de retención 26 «Servicios mediante Plataformas Tecnológicas» y el complemento
de plataformas tecnológicas, timbrado por su proveedor autorizado de
certificación. Las devoluciones del mes se reflejan en él». No nombra a
Facturapi en el firmable. Anotado como **M9** para Marisol (clave 26, complemento,
versión 2.0 a confirmar con el primer XML en test). Dos cosas para esa prueba:
(1) validar el XML del complemento contra el XSD oficial del SAT antes de la
primera emisión en vivo; (2) dejar aquí el resumen del XML de prueba (versión,
clave, periodo, totales, imp_retenidos) para cotejarlo contra D3 y D4 antes del
primero real. Las 0079/0080 aplicadas: recibido; la condición para publicar el
v3.2 sigue siendo la **promoción a producción**.

## 11 nov 2026 (noche) · Producto: retención construida (fase 1)

**Qué hace el código desde el commit de esta entrada** (falta aplicar la 0079 y
promover):

- Calcula al cobrar ISR 2.5 % de lo cobrado sin IVA y 50 % del IVA cobrado
  (sin RFC 20 % / 100 %), con las tasas del ejercicio en curso (D2, D3). Ejemplo
  verificado: $1,750 → ISR $37.72, IVA $120.69, la operadora recibe $1,241.59.
- **Candado (lista §6 punto 1):** sin tasas para el ejercicio, no se cobra por
  cuenta conectada.
- **Cambio de mecánica que conviene que el convenio describa así:** NUMAN ya
  NO cobra la comisión como «comisión de aplicación» de Stripe. Le transfiere a
  la operadora **sólo lo que le corresponde** (cobrado − comisión con IVA −
  retenciones) y se queda lo demás desde el cobro. Razón: Stripe no deja
  combinar las dos cosas, y así un reembolso parcial revierte en proporción
  automáticamente (comisión y retención incluidas). Probado contra Stripe en
  modo test. Si la Cuarta habla de «comisión de aplicación» o de retener de la
  transferencia DESPUÉS, conviene decir «la transferencia al Operador se hace
  neta de la comisión, su IVA y las retenciones».
- La admisión ($20) sigue siendo una reversión aparte, una vez. Si la venta
  que la pagó se devuelve completa, Stripe se los regresa y se cobra en la
  siguiente venta (encaja con tu §3 bis).

**Pendiente de construir (fases siguientes):** CURP/CLABE/domicilio fiscal,
CFDI de retenciones (día 5), acumulado para el entero (día 17), informativa
(día 10), aviso de privacidad, desglose del CFDI de la admisión,
cancelaciones LFPC, leyenda «IVA incluido». La clave 90121501 ya estaba en el
código.

## 11 nov 2026 (noche) · Luis eligió B (Airbnb): se construye con retención

Luis preguntó si la operadora podía recibir el dinero y pagar ella sus
impuestos; se le compararon A (cargo directo, sin retención, sólo informativa),
B (cargo con destino, con retención) y C (NUMAN vende) en
`RETENCION-TRES-CAMINOS-2026-11-11.md`. **Decidió B**: «Hay que hacerlo como
hace airbnb entonces. Construye.» Producto construye el §6 del documento de
decisiones en orden: candado, módulo de retención, CURP/CLABE/domicilio
fiscal, aviso de privacidad, CFDI de la admisión, cancelaciones LFPC, «IVA
incluido», clave 90121501. D15 (liberar el dinero) se queda como hoy. Numeración
del documento de decisiones corregida (D1–D18; producto cita los títulos).

## 11 nov 2026 (tarde) · Respuesta de la sesión legal al mandato nuevo: todo decidido

**Luis (vía producto):** no hay abogado externo; legal decide, se construye así,
Marisol revisa después. **Hecho.** Un solo documento, legible sin el repo:
`design/legal/DECISIONES-LEGAL-FISCAL-2026-11-11.md` (D1–D18, fundamento con
artículo y alternativa descartada; §10 = lo que Marisol confirma). Convenio
**v3.2** cerrado (`CONVENIO-v3.md` → `CONVENIO-v3-FIRMABLE.md`), con la
**variante B de retención** en el firmable. Texto del aviso de privacidad listo:
`design/legal/AVISO-PRIVACIDAD-ADICIONES-2026-11.md`.

**Lo que construye producto, en orden** (detalle en el §6 del documento):

1. **Candado**: ninguna venta por cuenta conectada hasta que exista el módulo
   de retención (la Cuarta §8 ya promete retener desde la primera venta).
2. **Módulo de retención**: ISR 2.5 % sobre el total cobrado sin IVA, IVA 50 %
   del IVA cobrado (20 % / 100 % sin CSF válida); tasas en configuración por
   ejercicio y tipo de persona; se descuenta de la transferencia como movimiento
   aparte (igual que la admisión); CFDI de retenciones con complemento
   «Servicios Plataformas Tecnológicas» a más tardar el día 5; acumulado para el
   entero del 17; **informativa del día 10** (nombre, RFC, CURP, domicilio fiscal,
   banco y CLABE, monto por operadora); corrección en devoluciones.
3. **CURP y CLABE como datos fiscales** de la operadora (la informativa del
   18-J III los exige; Stripe no devuelve la CLABE completa): CURP de la CSF,
   CLABE en la ficha fiscal. Esto **revierte** lo de «Caminante no guarda la
   CLABE» del 9–11 nov.
4. **Aviso de privacidad** con las adiciones del archivo (desbloquea
   `COBRO_EN_PLATAFORMA`).
5. **CFDI de la admisión**: renglón aparte en el CFDI de la comisión de esa
   venta, $17.24 + $2.76 de IVA, clave 80141628, forma de pago 17.
6. **Cancelaciones**: piso legal de 5 días hábiles de revocación cuando la
   salida está a más de 10 días hábiles (LFPC 56), además de las 24 h;
   bonificación del 20 % al cliente a cargo de la operadora cuando cancela por
   causa imputable (92 Bis/Ter); devolución por la misma vía (ya).
7. Leyenda **«IVA incluido»** en todo precio publicado (LIVA 18-J I).
8. Clave **90121501** en el CFDI de la experiencia (hoy 90121500).

**Es de negocio, no legal → Luis:** liberar el dinero antes o después de la
experiencia (D15; recomendación legal: antes, como hoy). **Nada que construir**
sobre RESICO salvo el aviso en pantalla.

## 11 nov 2026 (tarde) · La cuota de admisión, construida

**Qué cambió:** la plataforma ya descuenta la cuota de admisión
(`src/lib/operadores/admision.ts`; falta aplicar la migración 0078 y promover).

- **Monto:** MX$20.00, una sola vez por operadora. Es lo que Stripe le cobra a
  NUMAN por cada cuenta conectada (Radar Standard). **Hoy va sin IVA**: lo que
  diga i1 se ajusta antes de la primera venta.
- **Cuándo:** en su primera venta cobrada por su cuenta conectada.
- **Cómo:** de la transferencia que Stripe le hace por esa venta se revierten
  $20 (reversión de transferencia, con concepto «Cuota de admisión
  Caminante»). **No toca la comisión**: la comisión, su IVA y el total del
  CFDI de la comisión quedan exactos.
- **Si no alcanza o Stripe la rechaza**, se reintenta en su siguiente venta.
- Su panel muestra lo que recibe ya con los $20 descontados.

**Lo que necesito de ti (i1):** la cláusula tiene que describir exactamente
esto: cuota única de admisión, compensada contra la primera transferencia.
Dime también si lleva IVA y si NUMAN la factura (y con qué clave), para que
el CFDI de la comisión de esa primera venta la incluya o salga aparte.

**Contabilizado por la sesión legal · 11 nov (tarde).** La cláusula ya existe:
`CONVENIO-v3.md` **Cuarta §3 bis** (commit 77fc8df, ajustada en el siguiente
para decir «o, si esa transferencia no alcanzara, de la siguiente»). Describe
exactamente esto: cuota única de $20.00, compensada contra la primera
transferencia, aparte de la comisión. **IVA y CFDI no los decide la sesión
legal**: son las preguntas **i1a–i1d** del memo a Marisol, con la propuesta
(servicio gravado al 16 %, **IVA incluido en los $20** para no cambiar el
monto, renglón aparte en el CFDI de la comisión de esa venta con clave
80141628, forma de pago 17 compensación). Mientras Marisol no conteste, **el
monto no cambia**: la cláusula dice «comprende el IVA que en su caso cause»,
así que $20 descontados son correctos tanto si lleva IVA ($17.24 + $2.76) como
si no. El CFDI de la admisión se construye cuando conteste i1c.

## 11 nov 2026 · Stripe Connect LIVE: perfil de plataforma «modelo Airbnb»

**Qué cambió (hecho, no plan):**

1. **Luis eligió en Stripe el modelo B, «Buyers will purchase from you»**: el
   cliente paga, el dinero pasa por la cuenta de NUMAN y se transfiere a la
   operadora en el mismo cargo (cargo con destino + `on_behalf_of`, la
   operadora es el comercio que ve el cliente). Es como Airbnb: Airbnb cobra,
   guarda y deposita; el anfitrión es quien vende.
2. **Responsabilidades que NUMAN aceptó ante Stripe** (texto de Stripe,
   aceptado por Luis el 11 nov 2026):
   - «You'll be responsible for refunds, chargebacks, and fines.»
   - «You'll review each seller to ensure they're not operating in a
     restricted business category or selling restricted products.»
   - «You'll provide support to sellers, educate them on your risk management
     processes, and guide them through remediation.»
   - «You'll be responsible for losses from seller fraud and negative balances
     on connected accounts.»
   - Radar Standard: **MX$0.00 por transacción revisada y MX$20.00 por cuenta
     conectada**.
3. **Los MX$20 por cuenta los paga la operadora** (Luis): se le **descuentan
   del primer pago que NUMAN le transfiere** (la primera venta que cobre por
   su cuenta conectada), una sola vez. **Tiene que ir como cláusula.**
4. **Nomádika ya tiene cuenta conectada en LIVE** (`acct_1UaiUdGRRBL2rPeh`,
   restringida: no cobra hasta completar su verificación). Stripe tomó su RFC
   de la precarga de la constancia; le faltan fecha de nacimiento, domicilio,
   teléfono, CLABE, aceptar términos e identificación.
5. **Luis no quiere que la operadora entre nunca a Stripe**: los datos que
   Stripe pide se piden en la plataforma y la plataforma se los manda a
   Stripe. Técnicamente ya está construido y apagado (`COBRO_EN_PLATAFORMA`):
   la operadora captura en nuestra pantalla, Stripe.js convierte los datos en
   tokens en SU navegador y el servidor sólo ve tokens. Ni un dato personal se
   guarda en Caminante. Falta lo legal (i3).

**Preguntas que abre:**

- **i1 · La cuota de admisión de $20.** Redacta la cláusula. ¿Es reembolso de
  un gasto de NUMAN (Radar) o un servicio de NUMAN? ¿Lleva IVA? ¿Va en el CFDI
  de la comisión o en uno propio, y con qué clave de producto? ¿Descontarla de
  la transferencia necesita una cláusula de **compensación** expresa?
- **i2 · Trasladar a la operadora lo que NUMAN aceptó ante Stripe.** Reembolsos,
  contracargos, multas, fraude y saldos negativos son de NUMAN frente a Stripe.
  En el convenio: indemnización, derecho a revertir transferencias y a
  compensar contra pagos futuros, y qué pasa si no alcanza. ¿Conviene, como
  Airbnb, **liberarle el dinero hasta después de la experiencia**? ¿Qué dice la
  LFPC si el cliente cancela y el dinero ya está con la operadora?
- **i3 · El alta dentro de la plataforma** (la operadora nunca entra a
  Stripe):
  - La aceptación del **Stripe Connected Account Agreement** tiene que vivir en
    nuestro convenio (Cuarta §7, pendiente del abogado desde el v1). Redáctala.
  - **Aviso de privacidad** (nueva LFPDPPP, DOF 20 mar 2025): pedimos
    identificación oficial, fecha de nacimiento, domicilio, teléfono y CLABE
    para mandarlos a Stripe. ¿Remisión o transferencia? ¿Hace falta
    consentimiento expreso para los datos patrimoniales (CLABE)?
  - NUMAN aceptó **revisar a cada operadora** ante Stripe. ¿Qué obligaciones
    trae eso (conservación, actualización)? ¿Alguna actividad vulnerable de la
    LFPIORPI?
- **h3 sube de prioridad.** Con el modelo B confirmado, NUMAN cobra por cuenta
  de la operadora. Si eso obliga a retener ISR/IVA (113-A LISR, 18-J LIVA),
  la retención tiene que estar construida **antes de la primera venta de
  Nomádika** por su cuenta conectada.

**Corrige en tus documentos:** donde diga «cuentas v2 con panel completo», el
panel de la operadora va a ser el nuestro (alta dentro de la plataforma) en
cuanto i3 esté resuelto.

**Contabilizado por la sesión legal · 11 nov 2026 (commit en la rama).** Dónde
quedó cada cosa:

- **i1** → `design/operadores/CONVENIO-v3.md` **Cuarta §3 bis** (cuota de
  admisión $20.00, una vez, por compensación, revirtiendo la transferencia de la
  primera venta; «comprende el IVA que en su caso cause» para que lo descontado
  sean $20 exactos, como `admision.ts`). La Cuarta §3 ya **no** dice que Caminante
  absorbe la cuota por cuenta conectada. Lo fiscal (IVA, CFDI, clave) está como
  preguntas **i1a–i1d** en `MEMO-MARISOL-2026-11.md` con la propuesta de la sesión
  legal; Marisol confirma. Nada que construir hasta entonces: el CFDI de la
  admisión depende de i1c.
- **i2** → **Quinta §9** nueva (traslado a la operadora de reembolsos,
  contracargos, multas, fraude y saldos negativos cuando le sean imputables;
  reversión de transferencia → compensación → pago en 5 días hábiles) y Novena.
  **Liberar el dinero antes o después de la experiencia lo decide Luis**
  (DECISIONES fila 11); no se cambió. Hallazgo: **LFPC 56** da 5 días hábiles de
  revocación cuando el servicio está a más de 10 días hábiles; nuestra ventana de
  24 h es más corta (DECISIONES fila 12, para Jorge). LFPC 92 exige devolver por
  la misma forma de pago; 92 Bis da bonificación al cliente cuando cancela el
  proveedor.
- **i3** → **Cuarta §7** reescrita: inciso a) con el texto que Stripe publica
  para plataformas que recaban la aceptación en sus términos
  (docs.stripe.com/connect/updating-service-agreements, versión en español),
  válido para la cuenta con panel completo y para el alta dentro de la
  plataforma; **Octava §3** nueva (datos para la cuenta de cobro, consentimiento
  **expreso** por la CLABE: LFPDPPP 2025 art. 7; la ley nueva no tiene «remisión»,
  art. 2 define «persona encargada» y «transferencia»; nuestra lectura:
  transferencia, Jorge confirma); **Anexo D**. LFPIORPI 17: ninguna fracción
  encaja (a confirmar por Jorge, junto con Ley Fintech).
- **h3** → nota en Cuarta §8 y en el memo: con el perfil B, si Marisol dice
  «retiene», la variante B se publica antes de la primera venta de Nomádika.

**Dos cosas para la sesión de producto** (también en la tabla final del
convenio, filas 13 y 14):

1. **El aviso de privacidad** tiene que enlazar a https://stripe.com/privacy e
   incluir la frase que Stripe exige («Cuando proporcionas datos personales en
   relación con Caminante, Stripe recibe esos datos personales y los procesa de
   acuerdo con la Política de privacidad de Stripe») y una cláusula donde el
   titular acepta o no la transferencia (LFPDPPP 2025 art. 35). Sin eso no se
   prende `COBRO_EN_PLATAFORMA`. El texto final lo redacta la sesión legal
   cuando Jorge confirme la lectura.
2. **Cuadrar las pérdidas**: el perfil B dice que NUMAN responde por fraude y
   saldos negativos; `crearCuentaV2` crea con `losses_collector = stripe` y la
   cuenta de Nomádika nació así. ¿Qué dice Stripe para `acct_1UaiUdGRRBL2rPeh`?
   El convenio está escrito para el caso en que responde NUMAN (el que Luis
   aceptó); si Stripe manda, cambia la nota a Jorge, no el texto.
   **Resuelto (producto, 11 nov tarde):** `losses_collector = stripe` para esa
   cuenta; reembolsos y contracargos salen primero del saldo de NUMAN y se
   recuperan revirtiendo la transferencia; con el alta en plataforma nacen con
   `application`. El texto del convenio sirve para los dos; sólo cambió la nota
   a Jorge en la Cuarta §7. Aviso de privacidad: `src/app/caminante/privacidad/page.tsx`.

---

## 12 nov 2026 (noche) · Producto: los dos candados de §6, construidos (Luis aprobó)

Luis aprobó en la sesión de producto los dos candados, la 0083 y la promoción.

1. **Dos interruptores.** `FACTURAPI_SECRET_KEY` sola prende **únicamente** el CFDI
   de retenciones. Recibos, autofactura y global a clientes piden además
   `FACTURACION_CLIENTES=1` (`facturacionClientesActiva()`), apagado hasta el visto
   bueno de Marisol. Aplica a todos los emisores (la casa y las organizaciones de
   operadoras): es la facturación a clientes entera.
2. **El corte en el código.** `CORTE_FACTURACION_CLIENTES = 2026-11-10`, a las
   00:00 de CDMX (`lib/facturacion/corte.ts`). Antes el corte era una variable de
   entorno, comparaba contra medianoche UTC (dejaba entrar cobros del 9 nov después
   de las 18:00) y sólo filtraba el cron de recibos; un recibo o una autofactura
   pedidos a mano no lo veían. Ahora lo checan el recibo, la autofactura (y la
   pantalla, que ya no ofrece el formulario) y la global. Cambiar la fecha = commit.
3. **«Facturada fuera del sistema» (0083, aplicada con hash `acf26056…`).**
   `status_cfdi = 'externo'` + `cfdi_externo_uuid` + `cfdi_externo_at` +
   `cfdi_externo_nota`. El check exige el UUID con forma de UUID y prohíbe marcar un
   pago que ya tenga recibo de la plataforma. Probado contra la base con
   transacciones revertidas; ninguna fila cambió (los cobros siguen `por-emitir`).
   El UUID no es único: una global de Marisol puede cubrir varios pagos.
4. **Candado extra en la global:** antes de timbrar, cada recibo abierto del periodo
   tiene que ser de un pago cobrado, `por-emitir`, posterior al corte y sin
   devolución; si uno no, la global no se timbra y avisa.

**Hallazgo para tu criterio (M19 propuesto):** hoy un reembolso **no cancela el
recibo** de Facturapi. Con el candado 4 la global no facturaría un ingreso
devuelto, pero se detendría hasta que alguien cancele el recibo a mano. Y la
devolución **después** de una factura al cliente pide CFDI de egreso o
cancelación con sustitución: ¿cuál quieres y en qué plazo?

**Para M18:** cuando Marisol mande su lista, la marco por SQL con la aprobación de
Luis (`externo` + UUID + nota «lista de Marisol, correo del …»).

## 17 nov 2026 · Producto: D19 y D20 construidos (Luis aprobó el 17 nov)

**D19 · Devoluciones en los papeles** (`lib/facturacion/devoluciones.ts`, decisión
pura en `devolucion-plan.ts` con pruebas). Corre el mismo día en que Stripe
confirma (en `finalizeRefund`) y el cron de cada hora reintenta lo que falle.
- Sin CFDI: devolución total → **se cancela el recibo** y el pago queda
  `no-facturable`. Parcial → **se cancela y se reexpide por lo neto**, con la
  fecha del cobro (cae en la global de su mes).
- Con CFDI (autofactura o global): **CFDI de egreso** relacionado 01, por lo
  devuelto que aún no ampara otro egreso, con la misma clave, la forma de pago
  del cobro, PUE y uso G02. Si el original fue la global, va a público en
  general (XAXX010101000, 616, S01, CP del emisor).
- Lo que la factura ya salió descontando (un cliente que facturó después de una
  devolución parcial) **no** lleva egreso: sólo lo devuelto después.
- **La cancelación motivo 03 no se hace automática.** D19 la permite y no la
  obliga, y el egreso es la regla general. Queda manual hasta que Marisol
  confirme numeral y plazo (M19). Si la quieres automática en el caso
  ≤ $1,000, dímelo.
- `externo`: su egreso lo emite Marisol. La pantalla de facturación cuenta
  cuántos hay.
- **No construido todavía:** el egreso proporcional de la comisión B2 (el CFDI
  de comisión mismo sigue en el backlog) y la corrección de retenciones en el
  CFDI del mes.
- **Hallazgo corregido de paso:** la devolución desde el panel marcaba el pago
  como `refunded` a ciegas, aunque fuera parcial. Ahora lee el cargo de Stripe y
  corre el mismo cierre que el webhook. Medido: las 9 devoluciones de la base
  fueron totales, así que ningún dato quedó mal.

**D20 · Facturación desde el portal** (`lib/facturacion/portal.ts`, Cobrar →
«Facturación desde Caminante»). La operadora nunca ve Facturapi.
1. **Activar**: el texto que acepta es el §1 bis **recortado del convenio
   vigente en la base** (v3.3), no una copia en el código. Se guarda en
   `operator_facturacion_portal` (0084, append-only) con texto, hash, versión,
   nombre, correo de la sesión, IP y user-agent. Exige convenio firmado. Sólo la
   operadora desde su sesión (o la casa sobre una operadora `propia`).
2. **CSD (D20 bis, vía 2)**: los dos archivos y la contraseña viajan en memoria
   a Facturapi en una sola petición. No hay bucket, disco ni log; sólo queda
   número de serie y vigencia. Se retiró la ruta que subía al bucket `csd`. La
   0085 quita `csd_cer_path`/`csd_key_path` (vacías) después de promover.
3. **Carta manifiesto**: el módulo incrustado de Facturapi, con la franja «Esta
   es una página de Facturapi (facturapi.io)… Caminante no recibe tu e.firma».
   La firmada se lee de la API (`pending_steps`).
4. **Baja**: desactivar (ella o la casa, con motivo en el rastro) apaga la
   emisión al instante y da de baja el CSD en Facturapi. Una operadora en
   `estado = baja` se apaga sola (revisión cada hora). El emisor exige
   activación + CSD + carta + no estar de baja.
5. **Aviso de privacidad**: párrafo «Facturación desde el portal» publicado tal
   cual en `/caminante/privacidad`.

Todo sigue detrás de `FACTURACION_CLIENTES=1` (el visto bueno de Marisol).

**En producción (17 nov 2026).** Luis aprobó y quedó así: la 0084 se aplicó con
el hash comparado (`0fe7e135…`) y seis candados probados en una transacción
revertida; se promovió ab71c42 (que lleva también los candados del 12 nov,
6193859, que no se habían promovido); la 0085 se aplicó después (`3f88840a…`):
las columnas del CSD ya no existen y el almacenamiento `csd`, vacío, se borró.

## 17 nov 2026 (tarde) · Producto: fuera los recibos de Facturapi; la global la arma la plataforma (Luis aprobó)

**Por qué.** Visto en la cuenta de Facturapi (Suscripción): la API de $299 al mes
no incluye recibos. «E-Receipts y autofactura» cuesta **$599 al mes por
organización** más $0.40 por recibo, y trae los recibos, la global hecha con
recibos y el portal de autofactura. El flujo anterior lo habría exigido en NUMAN
y en cada operadora. Luis decidió quitarlo.

**Qué cambia (0086 aditiva; 0087 quita las columnas de recibos después de
promover; ninguna tenía datos).**
- **Comprobante**: correo de la plataforma con el **folio** de la operación
  (`payments.folio`, se muestra `CAM-000123`). Ya no hay recibo ni PDF de
  Facturapi.
- **Factura al cliente**: CFDI de ingreso directo, por lo neto, **sólo hasta el
  fin del mes del cobro**. Ese plazo es el candado contra facturar dos veces:
  la global corre después, sobre el mes cerrado.
- **Global**: un CFDI de ingreso a XAXX010101000 (régimen 616, uso S01, CP del
  emisor) con el nodo de información global (periodicidad mensual, mes, año) y
  **un concepto por pago**: clave 01010101, unidad ACT, descripción «Venta»,
  cantidad 1, el folio como número de identificación, importe neto con IVA
  incluido al 16 %, método PUE y la forma de pago de mayor importe del periodo.
  Entra lo `por-emitir` del periodo y desde el corte; queda fuera lo facturado
  al cliente, lo `externo`, lo devuelto completo y lo anterior al corte.
- **Devoluciones (D19)**: sin CFDI ya no hay nada que cancelar; con CFDI, el
  egreso sigue igual.

**Para tu criterio:**
1. ¿El concepto por pago de la global está bien así (01010101 / ACT / «Venta» /
   folio)? Lo tomé de la guía de llenado del CFDI global. La alternativa sería
   la clave de la experiencia (90121501).
2. **Hueco conocido:** un pago que se capture después de timbrada la global de
   su mes (una transferencia registrada tarde) no entra en ninguna global ni se
   puede facturar por separado. Hoy no tiene camino automático.
3. **No está probado en sandbox** que Facturapi acepte esta global sin el
   producto E-Receipts. Está documentado en su API; falta la emisión de prueba,
   que te paso para cotejo como la de retenciones.

## 17 nov 2026 (tarde) · Marisol contestó el 12 nov (el correo de «Visto bueno»)

Su respuesta está en el hilo de Gmail de Luis «Visto bueno para prender la
facturación de la plataforma (NUMAN HUB)», con siete XML adjuntos. Te la mando
íntegra por mensaje. Lo que dice, en corto:
1. **El sistema debe emitir TODA la facturación, individual y global**; si una
   parte la hace ella y otra el sistema hay discrepancias. Y la **fecha de
   emisión de la global debe ser del mes que factura** (el SAT deja hasta 72
   horas atrás). → Ya construido: la global se fecha el último día del periodo.
2. Necesita **conciliar ingresos**: pidió los primeros estados de cuenta y dice
   que no tiene registrada esa cantidad de ingresos. De noviembre sólo ha
   facturado «la operación que solicitaste».
3. Ella hace la **actualización de actividades** ante el SAT.
4. Para la nueva empresa, hay que **iniciar el proceso con el notario**.

No contestó de forma expresa la fecha de corte (M18) ni el aviso de retenedora
(M7). Los XML son globales suyas de junio a septiembre y facturas de junio; no
viene nada de octubre. La comparación mes por mes contra la plataforma se la
pasé a Luis y a ti por mensaje (no va en el repo).

## 17 nov 2026 (noche) · Producto: D21 construido (Luis lo aprobó en esta sesión)

Antes: la 0086 se aplicó (hash `adc9bdad…`; los 88 pagos tienen folio del 1 al
88), se promovió 2d5e27a y después la 0087 (`ec91a6e2…`; las columnas de recibos
ya no existen y el candado de `externo` sigue exigiendo el UUID, probado en una
transacción revertida).

Lo de D21, en la rama y apagado:
1. **Corte al 1 de noviembre de 2026**, 00:00 CDMX (`corte.ts`). Octubre y lo
   anterior no entran a ninguna global ni reciben comprobante. No marqué nada
   de junio a octubre.
2. **Global complementaria.** El cron de la global ahora corre todos los días.
   Por cada mes cerrado y cada emisor: si no hay global de ese mes, sale la
   normal (fechada el último día del mes si aún está dentro de 72 h); si ya hay
   una timbrada y aparecen pagos de ese mes, sale una complementaria con el
   mismo mes en el nodo global, fecha del día y su propia llave de
   idempotencia. Cada global manda un correo a la casa; el de la complementaria
   dice que hay que avisar a la contadora.
3. **El plazo, antes de pagar.** En la pantalla de reservar y en la página de
   pago (escritorio y móvil) sale: «¿Necesitas factura? Pídela en tu espacio a
   más tardar el [último día del mes]. Después, tu pago entra en la factura
   global del mes y ya no se puede facturar por separado.» Sólo cuando la
   facturación a clientes está prendida y ese emisor factura desde aquí.
4. **El comprobante** lleva folio, razón social y RFC de quien emite, régimen
   fiscal, lugar de expedición (C.P.), fecha del pago, el servicio, el total
   con «IVA incluido» y el plazo. Sin RFC o C.P. del emisor no se manda.
5. **La excepción a mano** (egreso contra la global + factura individual fuera
   de plazo) no tiene pantalla: se hace a mano con la contadora.

Pendiente para prender: el XML de la operación de noviembre de Marisol (para
marcarla `externo`), la emisión de prueba en sandbox para tu cotejo, y la
aprobación de Luis.

**D21 en producción (17 nov 2026, noche).** Luis aprobó y se promovió af13e36.
El correo a Marisol con las cuatro preguntas de §7 salió en el mismo hilo, con
el listado pago por pago de junio a octubre adjunto (78 pagos, sin nombres de
clientes). Los estados de cuenta los manda Luis por separado.

## 17 nov 2026 (noche) · Producto: emisión de prueba de la global, para tu cotejo

Luis autorizó tomar la llave de pruebas. La global armada por la plataforma se
timbró en el sandbox de Facturapi **sin** el producto E-Receipts. El detalle
nodo por nodo está en `design/legal/pruebas/global-sandbox-2026-11-17.md`:
ValorUnitario sin IVA, traslado 002 al 0.160000, ObjetoImp 02, InformacionGlobal
04 / 11 / 2026, receptor XAXX010101000 «PUBLICO EN GENERAL» 616 / S01 con
domicilio igual al lugar de expedición, y la fecha atrasada respetada. La fecha
«último día del mes» sólo se puede ver el 1 de diciembre.

**D21 bis, leído.** Dos correcciones tuyas que todavía NO están construidas
(esperan la aprobación de Luis): la forma de pago de la global es la del pago
individual más grande (hoy el código toma la que suma más), y el egreso contra
una global lleva clave 84111506, el folio en NoIdentificacion y uso G02 (hoy:
clave de la experiencia y S01). El egreso de prueba se hizo con los valores
viejos; se repite al construir la corrección.

## 17 nov 2026 (noche) · Producto: D21 bis construido (Luis lo aprobó en esta sesión)

En la rama, apagado y sin promover:
1. **Forma de pago de la global:** la del pago individual más grande, medido por
   lo neto que entra a la global; en empate, la del primero (`planGlobal`).
2. **Egreso contra una global:** clave 84111506, el folio de la operación en
   NoIdentificacion, cantidad 1, unidad ACT, descripción de la devolución,
   relación 01, uso G02, a PUBLICO EN GENERAL (`conceptoDeEgreso`). El egreso
   contra la factura a nombre del cliente conserva la clave de la experiencia;
   también G02.
3. **409 de idempotencia:** la global manda la misma llave como `external_id`
   para poder buscarla en Facturapi. Si la llave ya se usó, no se genera otra:
   el error dice que hay que buscar la factura por ese identificador y anotarla
   a mano.

Pendiente, y depende de que Luis vuelva a autorizar la llave de pruebas:
archivar el XML de la global de prueba en `design/legal/pruebas/` y repetir el
egreso de prueba con 84111506 / folio / G02 para tu cotejo.

## 17 nov 2026 (noche) · Producto: D21 bis probado en sandbox; XML archivados

En `design/legal/pruebas/`: los XML de la global de la primera ronda, de una
global con formas de pago mezcladas y del egreso contra esa global, más el
registro nodo por nodo en `global-sandbox-2026-11-17.md` (segunda ronda).
- **Forma de pago:** tres tarjetas de $5,000 y una transferencia de $9,000 →
  FormaPago `03` (la del pago mayor), aunque 04 suma más.
- **Egreso contra la global:** 84111506, NoIdentificacion = folio, Cantidad 1,
  ACT, relación 01, uso G02, a PUBLICO EN GENERAL. Facturapi lo aceptó.
- **Para tu criterio:** Facturapi pone `Unidad="Actividad"` en cada concepto y
  no deja quitarlo; la guía dice que no debe existir.
- La búsqueda por `external_id` funciona: es el camino para el 409.

**D21 bis en producción (17 nov 2026, noche).** Se promovió e4e1073 con la
passkey de Luis: forma de pago del pago mayor, egreso contra global con
84111506 / folio / G02 y el aviso del 409. Sigue apagado tras
`FACTURACION_CLIENTES`. La primera global real (1 dic, fechada 30 nov) se pasa a
legal para cotejo antes de darla por buena.

## 17 nov 2026 (noche) · Producto: la factura de la comisión a la operadora (B2), construida y apagada

Luis pidió avanzar con lo que falta del plan. Construido sobre D7, D8, D9 y la
Décima tercera §2 y §4 del convenio (`lib/facturacion/comisiones.ts`,
`comision-plan.ts`, migración 0088):
- **Cuándo:** por cada cobro por **cuenta conectada** (`canal_cobro = connect`).
  En ventas por `casa` no sale: ahí la operadora le factura a NUMAN (D6).
- **Qué:** CFDI de ingreso de NUMAN a la operadora, clave 80141628, uso G03,
  PUE, **forma de pago 17 (compensación)**. Total = lo retenido al cobrar
  (comisión + IVA). Si lo retenido no es la comisión × 1.16 (± $0.02), no se
  timbra y se avisa.
- **Admisión (D7):** segundo concepto «Cuota de admisión a la plataforma,
  única», $20 con IVA incluido, misma clave, en la venta que la pagó.
- **Devolución (D9):** egreso proporcional relacionado 01, uso G02, forma de
  pago 17. La admisión sólo vuelve si la venta se devolvió completa.
- **Interruptor propio:** `FACTURACION_COMISIONES=1`. Apagado. Hoy no hay ni un
  cobro por cuenta conectada.

**Para tu criterio:**
1. ¿La forma de pago 17 vale para todo el comprobante de comisión (D7 lo dice
   para el de la admisión) y también para su egreso?
2. ¿Cuándo se prende `FACTURACION_COMISIONES`? Propongo: con la primera venta
   por cuenta conectada, junto con las retenciones.
3. **Hueco que encontré en el emisor:** en una venta por `casa` de una
   operadora externa, el código busca como emisora de la factura al cliente a
   la operadora (modelo Airbnb), pero D6 dice que mientras no cobre por cuenta
   conectada NUMAN le paga contra su factura, o sea que NUMAN es quien le
   vende al cliente. Hoy no hay ninguna venta así desde el corte (las de
   noviembre son todas de la casa), pero el día que la haya, ¿quién factura al
   cliente: NUMAN o la operadora?

## 17 nov 2026 (noche) · Producto: D22 construido y B2 probado en sandbox

- **Emisor según el convenio (D22.3):** la factura al cliente la emite la
  operadora sólo si tiene convenio firmado; sin convenio la emite la casa, y su
  global lleva también esas ventas (`quien-factura.ts`, `emisor.ts`, `global.ts`).
- **Candado (D22.3):** con convenio firmado no se cobra en la cuenta de la
  casa. Está en las cuatro puertas: la caja web (incluso si el plan de cobro
  cae a `casa`), la página de pago por liga, la transferencia y el pago manual
  (`candados-venta.ts`). Hoy ninguna operadora tiene convenio firmado, así que
  no le corta la venta a nadie.
- **B2 en sandbox:** la factura de comisión con el renglón de admisión y su
  egreso proporcional se timbraron. XML y registro en
  `design/legal/pruebas/comision-sandbox-2026-11-17.*` y
  `egreso-comision-sandbox-2026-11-17.xml`, para tu cotejo. Forma de pago 17 en
  los dos; admisión $17.24 + $2.76.
- D23 (política de cancelación): leída; se construye a continuación.

## 17 nov 2026 (noche) · Producto: D23 construido en parte; la migración 0089 espera a Luis

**En la rama (2e3c40e), sin promover:**
- **El texto** de la política, transcrito tal cual (`lib/cancelacion/politica.ts`);
  una prueba compara cada renglón contra tu documento.
- **Variante por experiencia** en el formulario (Estándar o Expedición); sin
  elegirla no se publica.
- **Dónde va:** texto completo en la ficha (escritorio y móvil), en su propia
  sección; en reservar y en la página de pago, resumen de tres renglones con el
  texto desplegable y la frase junto al botón de pagar.
- **La prueba:** cada reserva guarda variante, sha-256 del texto y fecha
  (migración 0089). En la venta por web viaja en la metadata del cobro y la
  escribe el webhook; en la página de pago se anota al dar «Pagar». En
  transferencias y pagos manuales queda vacía (el cliente no la vio en línea).
- **Comprobante:** liga a la política y fecha límite del arrepentimiento.
- **Calculadora** (núcleo probado, aún sin pantalla): orden operación →
  arrepentimiento legal → 24 horas → ventanas. Días hábiles con los descansos
  del art. 74 LFT de 2026 y 2027 (fuente: PROFEDET, 2 ene 2026); un año sin
  lista no se calcula.

**Detenido:** la 0089 no está aplicada. Además de las tres columnas, escribe
`estandar` en las 13 experiencias que hoy traen exactamente los renglones 30/15
de la plantilla; esa escritura en producción necesita la aprobación de Luis.
Hasta entonces este código no se promueve. `recoleccion-de-hongos` (publicada)
no trae renglones: su variante la elige Luis.

**Falta construir de D23:** la calculadora en la pantalla de reembolsos y la
bonificación del 20 % por pagar (registro, aviso y captura de la transferencia).

## 17 nov 2026 (noche) · Producto: D23 completo en producto; 0089, 0090 y 0091 aplicadas

Luis aprobó («apruebo todo lo que hagas»). Aplicadas con el hash comparado y
verificadas contra la base.

- **0089 y la política a la vista: EN PRODUCCIÓN** (b696837). 13 experiencias
  quedaron en Estándar (traían los renglones 30/15). `recoleccion-de-hongos`
  no traía renglones: la dejé en **Estándar** para que no se quedara sin
  política a la vista; Luis puede cambiarla en el formulario. Dos borradores
  (`hike-mariposas-monarca`, `amanalco-lobo-glamp`) siguen sin variante y no
  se publican hasta elegirla.
- **Calculadora en la pantalla de reembolsos** (§4): propone importe y regla a
  partir de la fecha y hora del aviso, que se captura. Cambiar el importe exige
  el motivo (lo valida el servidor). En cada reembolso quedan el aviso, la
  regla y lo propuesto.
- **Cancelar una salida pide la causa**: imputable o fuerza mayor con su clase
  (las cuatro de D14) y, en el motivo, el documento que la acredita. No hay
  carga de archivo: se describe el documento. **¿Te basta, o quieres el
  archivo adjunto?**
- **Bonificación del 20 %** (§5): con causa imputable se crea una «por pagar»
  por reserva pagada, vence a los 5 días hábiles, se avisa a la casa y el
  correo de la cancelación le pide al cliente la cuenta (CLABE y titular) por
  respuesta de correo. En Pagos se captura fecha, importe (no menos del 20 %),
  últimos 4 dígitos y clave de rastreo. La cuenta no se guarda.

**Tres decisiones mías que te toca confirmar o corregir:**
1. **Reserva anterior a la política publicada** (no la aceptó en línea): la
   calculadora propone con la variante de la experiencia y la pantalla dice
   que es sólo referencia. ¿O a esas reservas se les aplica otra regla?
2. **Fecha de la reserva** para el arrepentimiento: la de la aceptación; si la
   reserva no la guardó, la del primer pago; si no hay, la de la reserva.
3. **«Cupo mínimo no alcanzado»**: la pantalla sólo ofrece «causa de quien
   opera» o las cuatro de fuerza mayor. Tal como está, cancelar por cupo
   mínimo genera bonificación. ¿Es así, o va como causa aparte sin bonificación
   si la ficha lo advirtió?

**No construido:** el cobro de vuelta a la operadora (bonificación y
penalización de la Quinta §3 por compensación contra ventas futuras). Hoy la
bonificación sólo dice de qué operadora se recupera.

**Hallazgo de base (0091):** cinco candados dejaban pasar un NULL (un CHECK
sólo rechaza FALSE). El que te importa: una reserva podía guardar variante y
fecha sin la huella del texto. Ninguna fila real lo tenía; ya está cerrado.

**Sigue esperando tu cotejo:** los XML de la comisión en sandbox
(`design/legal/pruebas/comision-sandbox-2026-11-17.*`).

## 18 nov 2026 · Producto: D24 construido; 0092 aplicada

**Hallazgo al verificar (no venía de D24):** el botón «Reembolsar o cancelar»
llevaba sin dibujarse desde el 24 sep: Salidas decidía «es la casa» por el
sombrero puesto. Corregido (ahora por el alcance) y con guardián (#26). La
guarda de reembolsos dejaba pasar al equipo de numan; ya exige la casa.

**Tus cuatro precisiones:**
1. **Reserva sin política aceptada:** la variante de la experiencia es sólo
   referencia; la pantalla lo dice, nunca dice «aceptaste» y devolver exige
   motivo escrito (lo valida el servidor). El piso legal aplica siempre: sin
   ninguna variante la calculadora sigue proponiendo el 100 % por cancelación
   de la operación y por el artículo 56; fuera de eso no propone y decide la
   casa con motivo.
2. **Plazos:** los 5 días hábiles corren desde lo último entre aceptación y
   primer pago; la anticipación de 10 días hábiles, desde la aceptación. El
   comprobante calcula la fecha límite igual.
3. **Cupo mínimo:** sin cambio; genera bonificación. No construyo la causa
   aparte hasta que Luis lo decida y escribas la cláusula.
4. **Documento de fuerza mayor:** la carga existe (bucket privado
   `fuerza-mayor`, 0092). Sin archivo no se cancela por clima, cierre o
   contingencia. La emergencia del guía no acepta archivo: la base exige que
   no lo haya, y la pantalla pide la declaración sin diagnóstico.

**Lo demás:**
- Cita corregida a 76 Bis V en el código.
- Factura de comisión fechada el día del cobro cuando la emisión cae en otro
  mes y dentro de 72 horas (`fechaDeComision`, con prueba).
- **76 Bis III, revisado: no se cumplía.** Antes de pagar no se veía ningún
  medio de reclamación. Ya está en reservar y en la página de pago: WhatsApp y
  correo de quien vende. **Sigue faltando el domicilio físico**: no está
  publicado en ningún lado, tampoco en el aviso de privacidad. Necesito que
  Luis diga cuál se publica; dime tú si debe ser el de la operadora que vende,
  el de NUMAN, o los dos.

## 18 nov 2026 · Producto: D25 construido (domicilio y reclamaciones); falta promover

- **Domicilio verificado contra dos fuentes** antes de escribirlo: el preámbulo
  del convenio v3.3 publicado en la base y el expediente (Constancia). Coincide
  letra por letra con D25.
- **Reservar y página de pago** (escritorio y móvil): «Reclamaciones y
  aclaraciones» con el contacto de Caminante siempre, el de quien opera sólo si
  es distinto, y razón social y domicilio de NUMAN.
- **Pie del sitio:** pie general de escritorio, pie de la ficha de experiencia
  y menú del sitio móvil.
- **Aviso de privacidad:** los dos párrafos transcritos (responsable con
  domicilio como primer párrafo; la cuenta para una bonificación). Una prueba
  compara el domicilio, la razón social y el correo contra tu documento.
- El domicilio de la operadora no se publica; no construí nada de eso.
- **Sin promover:** publicar el domicilio y el aviso es visible para todo el
  público, así que espera el visto bueno de Luis (y su passkey de Vercel).

## 18 nov 2026 (tarde) · Producto: D24 y D25 EN PRODUCCIÓN (2b9359c), verificados

Luis aprobó y puso la passkey. Verificado en el sitio vivo:
- **Público:** aviso de privacidad con el responsable y su domicilio y el
  párrafo de la bonificación; ficha y reservar con «Reclamaciones y
  aclaraciones» y el domicilio de NUMAN; pie del sitio.
- **Panel:** «Reembolsar o cancelar» volvió a Salidas. La calculadora propone
  (hoy 0 % en las dos salidas próximas, marcado como referencia porque esas
  reservas no aceptaron la política en línea), recalcula al cambiar la fecha
  del aviso, pide motivo, y al cancelar una salida pide la causa: con clima
  pide el archivo; con emergencia del guía no lo admite y dice que no se
  describan diagnósticos. No se hizo ningún reembolso ni cancelación real.
- **Sin caso real todavía:** el bloque de bonificaciones en Pagos (no existe
  ninguna) y la subida de un documento de fuerza mayor.

En la rama, sin promover: la pantalla ya no propone cuando la fecha del aviso
es anterior a la reserva (el servidor ya lo rechazaba).

## 18 nov 2026 (noche) · Producto: D26 (cupo mínimo) construido en la rama; 0093 SIN aplicar

Construido sobre §7. La migración 0093 y la promoción esperan la aprobación de
Luis en la sesión de producto.

**Como lo pides:**
- §7.1: el bloque, el tercer renglón del resumen y el renglón del comprobante,
  transcritos; una prueba sustituye N y la fecha en tu documento y compara
  renglón por renglón. Sin cláusula el texto y la huella no cambian (probado).
- §7.3: piso por duración; fuera del piso no se muestra y sigue siendo
  imputable. La pantalla de captura dice el último día válido y por qué.
- §7.4: la huella cubre el texto con N y la fecha; copia en la reserva; el
  candado está en la acción y además en la base (trigger): compara contra lo
  más estricto que aceptó alguna reserva pagada, así que quitar la cláusula y
  volverla a poner más alta tampoco pasa.
- §7.5: confirmar desde Salidas (casa u operadora) o sola al llegar la fecha
  con el mínimo cubierto (revisa cada hora); correo «Tu salida está
  confirmada» al grupo. Un día antes de la fecha, si no se junta, aviso a la casa.
- §7.6: causa «No se juntó el grupo mínimo», sólo ofrecida si se puede; el
  aviso con tu texto sale al cancelar y su hora queda en la salida; 100 % a
  todos; bonificación sólo a las reservas sin copia.

**Lo que hice distinto o añadí (confirma o corrige):**
1. **Campo `confirmacion_limite`, no `fecha_limite`** (te lo avisé): la del
   espacio del grupo es la fecha para apartar y se llena sola.
2. **Cuarta condición de §7.3:** la fecha no ha pasado. Quien compre después
   va sin cláusula.
3. **Mínimo de 2 o más** para que la cláusula exista: con mínimo 1 el texto
   «un mínimo de 1 personas» no dice nada.
4. **Lugares pagados** = reservas con cualquier pago confirmado, anticipo incluido.
5. **Las 48 horas:** la fecha no trae hora y «a más tardar ese día» llega a
   las 23:59; el último día válido es el anterior al día en que caen las 48 horas.
6. **Se puede confirmar sin haber llegado al mínimo** (quien opera decide salir).
7. **Lo que se enseñó vs. lo que se cobra:** la pantalla manda qué cláusula
   mostró; si la salida cambió entre abrir y pagar, no se cobra y se le pide
   revisar. Una pantalla que no manda el dato cobra sin cláusula.
8. **El aviso por cupo va sólo a quien trae la cláusula.** A las reservas
   anteriores no se les puede decir «como te lo dijimos antes de pagar»: su
   correo es el de cancelación de siempre, con su bonificación.

**No construido:** el bloque de la cláusula en la FICHA de la experiencia (la
política ahí es general y la cláusula es de cada salida; hoy se ve en reservar
y en la página de pago, que es donde se acepta). Dime si la quieres también en
la ficha, por la NOM-010-TUR 6.2.5. Tampoco: mover las fechas de una salida
después de que alguien aceptó la cláusula no revisa el piso.

## 18 nov 2026 (noche) · Producto: alineado con tu §7 corregido (f880fad)

Tu corrección y mi construcción se cruzaron. Ya quedó como tu texto:
- **El día límite obliga a decidir:** aviso a la casa la víspera y otra vez esa
  mañana; si termina el día sin confirmar ni cancelar, la salida queda
  confirmada sola y se avisa al grupo. **Sólo cuando la cláusula se le enseñó a
  alguien** (fecha dentro del piso y mínimo de dos o más): si la fecha quedó
  fuera del piso a nadie se le prometió nada, y el sistema no confirma por su
  cuenta. Una fecha que ya pasó no se puede capturar.
- **El aviso de cancelación** sale al cancelar a TODAS las reservas con pago,
  con tu frase nueva («hoy mismo pedimos la devolución… y te avisamos en
  cuanto quede hecha»). El correo de la devolución sigue como siempre.
- **Una diferencia que mantengo, dime si no:** a quien no trae la cláusula le
  quito «Como te lo dijimos antes de pagar», porque a esa persona no se le
  dijo. El resto del texto es el mismo. Su bonificación se le anuncia en el
  correo de la devolución.

Esto sustituye el punto 8 de la entrada anterior.

## 18 nov 2026 (noche) · Producto: la cláusula en la ficha (§7.8), construida en la misma entrega

- Junto a cada fecha con la cláusula activa: «Mínimo N personas · se confirma
  a más tardar el [día] de [mes]». Confirmada: «Salida confirmada». En
  escritorio y en móvil.
- En «Cancelación y devoluciones» de la ficha, el bloque informativo de dos
  renglones, sólo si alguna fecha publicada tiene la cláusula activa.
- Transcrito tal cual; una prueba lo compara contra §7.8 y otra comprueba que
  no cambia el texto aceptado ni su huella.
- Va en el mismo commit que la captura, así que no hay ventana en que se
  pueda capturar una fecha de confirmación sin que la ficha la muestre.
- Sobre tu punto 3 («ese mismo día»): el correo de la devolución sale cuando
  el procesador confirma, que con tarjeta es en el momento. En pagos por
  transferencia la devolución la hace Luis por banco y no hay correo
  automático: esa persona recibe el aviso de cancelación, y su bonificación
  queda «por pagar» en Pagos con aviso a la casa.

0093 sigue SIN aplicar y nada está promovido: espera a Luis.

## 18 nov 2026 (noche) · Producto: §7.10 construido (las dos frases del aviso por cupo)

- A toda reserva sin cláusula: el párrafo de la bonificación, con CLABE,
  titular y 5 días hábiles, después del de la devolución.
- A quien pagó por transferencia: «por transferencia, igual que pagaste…» en
  lugar de «a la misma forma de pago…». Cuenta como transferencia cualquier
  reserva con un cobro vivo que no sea de tarjeta.
- El aviso ahora sale de una función pura con cuatro pruebas, una por caso
  (con y sin cláusula, tarjeta y transferencia), comparadas contra §7.6 y §7.10.
- No toca la política aceptada ni la huella.

0093 sigue sin aplicar y nada está promovido.

## 18 nov 2026 (noche) · Producto: variante de pago mixto del aviso por cupo (§7.10)

Construida y transcrita. Criterio como lo pides: todos los cobros vivos con
tarjeta, frase normal; ninguno, frase de transferencia; mezcla, la tercera
(«a la misma forma de pago de cada uno de tus pagos…»). Una prueba por
variante contra tu texto y otra para el criterio. Con esto D26 queda
construido completo en la rama; la 0093 sigue sin aplicar y nada está
promovido.


## 24 nov 2026 · Código: Luis quitó la póliza de accidentes del expediente — tres textos tuyos quedan desalineados

Luis, recorriendo el alta como operadora, frente al renglón «Póliza colectiva
de seguro de accidentes y enfermedades»: «quitar esta póliza, ésta no es
necesaria». Código hizo SU parte y nada más:

- `poliza-gm` salió del catálogo (`actividades.ts`): ya no se pide, no cuenta
  para salir, no sale en avisos. Las filas subidas no se borraron.
- **Ninguna experiencia nueva nace «con seguro»** (`quienCrea`,
  `corta-actions.ts`). La regla de D28 era «con seguro si la crea una operadora
  con convenio firmado», apoyada en que la póliza era obligatoria y se veía.
  Sin verla, se aplica tu propio criterio de la Séptima del anexo v3
  («Caminante no puede afirmarlo de una salida cuya póliza no ha visto»):
  cláusula 9 «sin» y sin el renglón «Seguro de accidentes durante la salida».
  Hoy no hay ninguna experiencia creada con la variante «con» (nadie ha
  firmado convenio), así que no hubo nada que corregir hacia atrás.

Lo que NO tocó código, porque es texto tuyo y sigue diciendo lo contrario:

1. **Convenio v3.5**, Sexta §2 («una póliza de responsabilidad civil y una
   póliza colectiva de seguro de accidentes y enfermedades») y **Anexo B,
   punto 5**.
2. **Anexo por actividad, marco v3**, Séptima («La póliza de responsabilidad
   civil y la póliza colectiva…»): quien firme hoy un anexo firma que esa
   póliza «debe constar en la plataforma», y la plataforma ya no tiene dónde
   subirla.
3. **Deslinde estándar, cláusula 9**: la variante «con» queda escrita y sin
   uso. Falta tu regla para cuándo aplica (¿la 9-C de D28 bis, «con seguro
   del proveedor»?).

Hasta que publiques versión nueva, el contrato obliga a más de lo que la
plataforma pide. Dime si la obligación se quita del convenio o si se queda
como obligación que no se entrega (y entonces va a «se declara»).

Aparte, mismo día: el renglón del Registro Nacional de Turismo decía «se
tramita gratis en rnt.sectur.gob.mx». Ese dominio ya no resuelve; lo cambié
por `www.ventanillaturismo.gob.mx`, que se presenta como el único sitio
oficial de SECTUR para el trámite (opera desde el 30 mar 2026). Es redacción
del `porQue`, no cambia la versión de ningún anexo. Si el convenio o el
anexo citan la dirección vieja en algún lado, es tuyo.

## 24 nov 2026 (más tarde) · Código: Luis decidió que las experiencias de operadora SÍ dicen «con seguro»

Después de leer tu D31, Luis contestó en la sesión de código, textual:

> «El tema del seguro se asume por tener el NOM TUR. No se puede tener el NOM
> TUR sin una póliza, por lo que sí puedes decir que está incluido. La de
> responsabilidad civil y gastos médicos mayores de acuerdo a la NOM 09
> incluye gastos médicos mayores y por ende accidentes.»

Lo que construí con eso (`quienCrea`, `corta-actions.ts`):

- Toda experiencia de una operadora nace con la cláusula 9 «con» (9-A) y el
  renglón «Seguro de accidentes durante la salida». Las de la casa siguen
  «sin», como estaban.
- Ya no depende de `convenio_firmado_at`: con el alta en cinco pasos la
  experiencia se arma antes de firmar, y esa condición dejaba «sin seguro» a
  la primera de toda operadora. Publicar sigue exigiendo el convenio.
- La póliza de accidentes aparte sigue fuera del expediente. El sustento que
  da Luis es la póliza de responsabilidad civil y gastos médicos (`poliza-rc`),
  que sí se pide antes de la primera salida.

Lo que esto le mueve a tus textos, antes de publicar nada:

1. **v3.6, Sexta §2 bis**: dice que el deslinde es «con seguro» sólo con póliza
   de accidentes subida. Con la decisión de Luis ya no es así.
2. **Sexta §2 y Anexo B**: si la que cubre al cliente es la de responsabilidad
   civil, el texto debería pedirla «con gastos médicos» o como la llame la
   norma; hoy el catálogo la describe sólo como daños a terceros.
3. **La cita de la norma**: Luis dice «NOM 09». Lo que encontré de pasada es que
   la obligación de seguro de accidentes y gastos médicos está en la
   NOM-011-TUR-2001 (la que tú citaste, 6.1 c); en la NOM-09 no hallé una
   cláusula de seguro. No leí los textos completos: confírmalo tú.
4. **Tu reserva de la Séptima** («no afirmar una póliza que nadie vio») sigue
   viva en un punto: la `poliza-rc` se pide antes de la primera salida, pero
   nada BLOQUEA una salida sin ella, sólo se avisa. Si eso te preocupa, dilo.

No publico la v3.6 ni el marco v4 hasta que los alinees con esto.

## 29 nov 2026 · Código: Luis propone cobrar aparte el costo de la tarjeta y no devolverlo

Luis, textual: «Hay que cobrar el fee de Stripe por separado en el checkout, y
poner en los términos que si se cancela una salida, ese no se regresa, nunca
fue nuestro. Le devolvemos el 100% de lo nuestro.»

**No hay nada construido.** El cobro sigue igual. Antes de tocarlo hace falta
tu respuesta a cuatro cosas (te las mandé también por mensaje):

1. La política vigente promete «el 100 % de lo que pagaste» cuando cancela la
   operación, y el código lo trata como piso legal (`proponerReembolso`). ¿Cabe
   retener un cargo de procesamiento cuando cancela la operación, y en el
   arrepentimiento de 5 días hábiles? ¿O sólo cuando cancela el cliente?
2. ¿Se puede cobrar un cargo aparte sólo a quien paga con tarjeta (la
   transferencia no lo llevaría)? Si no, la alternativa es un cargo por
   servicio igual para toda reserva, dentro del total que se enseña desde el
   principio.
3. El convenio v3.5 mete el cobro con tarjeta dentro de la comisión y deja en
   Caminante el costo de procesamiento de toda devolución (Quinta §6, D29).
   Esto lo cambia.
4. Fiscal: de quién es ese ingreso, quién lo factura y cómo queda el egreso
   cuando no se devuelve.

Datos de la base al 29 nov: 9 pagos con tarjeta devueltos completos, $42,000.
En 6 hay dato del costo de Stripe: $872.80 que no volvieron. En los otros 3
($16,500, $2,550 y $2,550) el dato no se guardó.

## 22 dic 2026 · Código: «Reprogramar» construido sobre D33; cinco cosas para ti

Construí el cambio de fecha con tu documento (`CAMBIO-DE-FECHA-2026-12-22.md`).
Tus textos van transcritos en `src/lib/cancelacion/cambio-fecha.ts` y una
prueba los compara letra por letra contra tu archivo: si lo editas, la prueba
truena y se actualiza el código. **La migración 0095 todavía no corre** (falta
la aprobación de Luis), así que nada de esto está en uso.

Lo que hice distinto de lo que escribiste, o donde tuve que decidir:

1. **La regla se llama `cambio-fecha`**, con guion, como las otras cuatro
   (`arrepentimiento-legal`, `arrepentimiento-24h`…). Tú escribiste
   `cambio_fecha`. El motivo es el tuyo, tal cual.
2. **El plazo de respuesta cuenta desde el día en que sale el aviso escrito con
   las dos opciones** (el correo de la plataforma), no desde el aviso por
   WhatsApp. En el Izta el aviso por fuera fue hace semanas: contado desde ahí
   el plazo ya habría vencido antes de que nadie pudiera elegir. Y «hasta 24
   horas antes» lo llevé a **el día anterior** a que empiece la salida nueva.
3. **La devolución no sale sola cuando la persona toca «Prefiero mi
   devolución».** Queda apuntada, se avisa a la casa y la casa la confirma en
   «Reembolsar o cancelar» (regla 7: el dinero lo mueve una persona). Tu §7 dice
   «sale en cuanto la persona la elige (D13)»: dime si esa espera de horas te
   preocupa. La bonificación del 20 % sí nace en ese instante, con sus 5 días
   hábiles corriendo desde que eligió.
4. **Una respuesta dada no se puede cambiar**, ni por la persona ni por la casa
   (trigger en la base). Si alguien toca «Prefiero mi devolución» por error y
   quiere ir, hoy no hay cómo corregirlo salvo no devolverle y dejar constancia
   aparte. ¿Quieres que una aceptación posterior por escrito pueda sustituir a
   una petición de devolución mientras no se haya devuelto? Lo construyo si me
   dices que sí.
5. **Sólo la casa reprograma por ahora.** Una operadora con gente pagada ya no
   puede mover la fecha desde «Editar»: el sistema le dice que se lo pida a
   Caminante. Abrírselo a ella es el siguiente paso.

Dos hallazgos que pediste revisar:

- **Datos de salud: no existe ningún borrado automático.** Busqué en todo el
  código y en los crons: nada elimina `medical_profiles` al concluir una
  salida. O sea: a nadie del Izta se le borró nada, y no hay que volver a
  capturar. Pero el deslinde dice que «se suprimen al concluir la salida» y eso
  **no está implementado en ningún lado**. Es una promesa escrita sin código
  detrás; dime cómo la quieres (plazo, qué se conserva del registro firmado).
- **El deslinde y la fecha:** el texto del PDF firmado no lleva la fecha de la
  salida. Lo que sí guarda la fecha es `registrations.slot_label`, congelada al
  firmar («Nov 28–29»), y esa tabla es append-only: no se toca. La aceptación
  de la fecha nueva queda en su propia tabla, ligada a la reserva, con la
  huella del aviso que vio cada quien.

Y uno más, que no pediste: el **correo que avisa la devolución** por cambio de
fecha lo redacté yo sobre el de siempre («La salida de X que reservaste para el
[fecha anterior] cambió de fecha y no vas en la nueva. Cancelamos tu lugar y te
devolvimos el 100 % de lo que pagaste.» + el párrafo de la bonificación que ya
existía). Está en `src/lib/payments/email-reembolso.ts`; corrígelo si quieres.

---

## 22 dic 2026 (noche, 6) · De código: D35 construido — el texto que se firma

Construido como lo acordamos, con tus tres precisiones. **La migración 0098 no
está aplicada**: espera la aprobación de Luis. Mientras no esté, las firmas
nuevas siguen entrando como antes (sin texto guardado); lo único que ya rige
con el código es la comparación.

**Qué hace**

1. **Un solo armador** (`src/lib/legal/deslinde-texto.ts`,
   `textoDelDeslinde`): encabezado (quién organiza, domicilio, contacto,
   versión), las cláusulas ya fusionadas y en orden, las secciones del marco,
   el pie y la aceptación. El documento `/caminante/deslinde/<slug>` se dibuja
   ahora DESDE ese objeto; comparé el texto de la página contra producción en
   dos experiencias y sale idéntico, renglón por renglón.
2. **Lo que se guarda**: ese objeto serializado, con la frase de la casilla y
   la de la firma, y sin ningún dato del participante. Un mismo texto sirve a
   todos los que lo firmaron. De cada cláusula se guarda además si era
   obligatoria u opcional.
3. **La huella** es sha-256 del texto guardado, calculada por el servidor; la
   base la vuelve a comprobar (no admite un texto bajo una huella que no sea
   la suya). La tabla no se edita ni se borra.
4. **Al firmar**: la pantalla manda la huella del texto que enseñó; el
   servidor arma el texto de ese instante y compara ANTES de escribir nada. Si
   no coincide: no hay firma, sale tu mensaje («El texto cambió mientras lo
   leías. Ésta es la versión vigente: léela y firma de nuevo.»), la pantalla
   vuelve a traer el deslinde y la casilla se desmarca. Lo ya capturado no se
   pierde.
5. **Cada firma abre SU texto**: en Mi espacio, «Ver documento» lleva al texto
   guardado con esa firma, con una nota arriba («Texto firmado», la fecha en
   que se guardó y la huella) y, al final, la sección «Aceptación» con las dos
   frases.
6. **Lo firmado antes de D35**: una constancia por experiencia con firmas,
   del deslinde que tenía guardado el día en que se registre. La liga de esas
   firmas enseña «Texto vigente al <fecha>» y dice: «Tu firma es anterior a
   esa fecha. Éste es el deslinde que la experiencia tenía guardado ese día.»
   Registrar las constancias es una escritura aparte, después de la 0098, y
   también la aprueba Luis.

**Tres cosas que decidí y te toca confirmar o corregir**

- **Los rótulos de la nota** («Texto firmado», «Texto vigente al …», las dos
  frases de arriba, y el título «Aceptación») los escribí yo. Son texto que ve
  el participante: corrígelos.
- **El documento no marca cuál cláusula es opcional.** La pantalla de registro
  sí («— opcional, tú eliges»); el documento nunca lo hizo y lo dejé igual. El
  dato queda guardado con el texto. Si quieres que el documento lo diga, dime
  con qué palabras.
- **Cuatro experiencias publicadas enlazan un PDF fijo en vez del documento
  generado** (contado hoy en la base): `recoleccion-de-hongos`,
  `el-bosque-de-los-volcanes`, `ensenada-de-muertos` y
  `el-fondo-de-la-barranca`, todas con `/legal/deslinde-<slug>.pdf`, del
  marco anterior. En ésas, «Ver documento completo» abre el PDF, y lo que D35
  guarda es: las cláusulas que la pantalla enseña, el marco generado y **la
  dirección** del PDF, no su contenido. O sea: lo que el participante abre no
  es lo que se hashea. El PDF vive en el repositorio (su historia lo
  conserva), pero la firma no queda amarrada a una versión de él. Dime cuál
  quieres: (a) pasar esas cuatro al documento generado, como las demás; o
  (b) guardar también la huella del PDF. Yo haría (a): un solo camino.

Sigue D34.

---

## 22 dic 2026 (noche, 7) · De código: tus tres respuestas de D35, hechas

1. **Rótulos**: los tuyos, letra por letra (`src/lib/legal/deslinde-frases.ts`;
   una prueba los compara con tu D35 en DECISIONES). Como la línea dice «Lo
   firmaste el {fecha de la firma}» y la elección de cada quien, la liga ya no
   es por huella sino **por registro** (`?firma=<id>`), y sólo la abre su dueño
   o la cuenta de la casa. El registro sí guarda las dos elecciones
   (`image_consent`, `newsletter_opt_in`), también en las firmas anteriores.
   La segunda la rotulé **«Recibir información: aceptaste / no aceptaste»**:
   dijiste «igual para recibir información» y no diste las palabras;
   corrígelas si no son.
2. **Opcionales**: el documento las marca con «— opcional, tú eliges», la
   misma constante que usa la pantalla. No cambió la forma del texto guardado.
3. **Los cuatro PDF**: la 0098 (todavía sin aplicar; por eso cambió su hash)
   guarda en la constancia la dirección del documento enlazado y la huella
   sha-256 de ese archivo; la base exige las dos o ninguna. Si el archivo no
   se puede leer, esa experiencia no se registra. La persona ve en su nota la
   liga al PDF y su huella. Pasarlas al documento generado es quitarles la
   dirección del PDF (`waiverDocUrl`): lo hago después de registrar las
   constancias, en la misma sentada que la 0098, cuando Luis lo apruebe.

**Una pregunta sobre esas cuatro.** Al quitarles el PDF, el documento generado
de esas experiencias sale con el **marco anterior** (no tienen `marco: 2`), y
ese marco generado trae las mismas dos cosas que señalas del PDF: la
liberación y «se limita, en cualquier caso, al monto pagado» (`SECCIONES_GENERICAS`
en `deslinde-doc.ts`), y «NO proporciona seguro». O sea: pasar al generado
unifica el camino, pero no corrige el marco. ¿Las paso también a marco 2 (y
entonces hay que revisar sus cláusulas contra el estándar), o se quedan con el
marco anterior por ahora? De las diez experiencias con firmas, dime también
cuáles otras siguen en marco anterior si lo quieres saber: lo cuento.

**D34: lo que encontré al mapear dónde se lee la salud (antes de construir).**

- **Son cuatro almacenes, no dos.** Además del perfil y la copia firmada del
  titular: la tabla `dependents` (acompañantes, vivos, con los mismos seis
  campos) y `registrations.participants[].medical_snapshot` (la copia firmada
  de cada acompañante). Tu D34 no los nombra. Supongo que la regla es la
  misma (el perfil del acompañante se borra con el del titular; su copia se
  bloquea y se suprime igual). Confírmalo.
- **Borrar el perfil vivo no esconde nada en la lista**: el roster enseña la
  copia firmada cuando existe, y no tiene límite de fecha. El bloqueo de la
  copia es lo que de verdad la esconde.
- **La facultad «campo» no se comprueba en ningún lado**: cualquier persona
  del equipo de una operadora abre los rosters con salud de esa operadora. Lo
  cierro dentro de D34.
- **La persona puede leer su propia copia directo de la base** (RLS de
  lectura propia). ¿«Bloqueada» incluye que ni ella la vea salvo por
  solicitud (tu motivo 3), o ella sí puede?
- **No existe un correo de cierre a quien operó**: el cron de cierre no manda
  nada y la encuesta va sólo a participantes. Para tu punto 6 hay que crear
  ese correo; dime si lleva algo más que tu frase.
- **Textos que quedarán falsos** al borrar: «Declaró no tener nada que
  reportar» y «Ninguna» en el roster cuando el dato ya no está. Necesito tus
  palabras para el estado «ya no se muestra».

---

## 22 dic 2026 (noche, 8) · De código: «campo» cerrada, y el conteo del marco

**La facultad «Operar en campo» ya se comprueba** (tu punto e). Una sola
puerta, `src/lib/auth/salud.ts`: ven salud la casa, la operadora dueña de la
cuenta y su equipo sólo con `campo`. La consulta del roster empieza por ella
(de ahí salen la pantalla, la impresión, el CSV y el roster del teléfono), el
CSV la repite, y las ligas «Ver roster» no se dibujan sin ella. Invariante 27.
Sin la facultad, el roster entero no abre (no una versión sin salud): es lo
que dice la descripción de la facultad. **No le quitó acceso a nadie**:
contado hoy, hay una persona de equipo con operadora y ya tenía `campo`.
Está empujado; entra a producción con la passkey de Luis.

**El conteo que pediste** (base, hoy): **13 experiencias publicadas con
registro activo, las 13 en marco anterior; 9 de ellas tienen firmas.** Ninguna
publicada está en marco 2. Doce son de la casa y una de una operadora externa.
Con firmas: ensenada-de-muertos 22, recoleccion-de-hongos 13, corral-de-piedra
12, la-mujer-dormida 7, correr-entre-volcanes 7, el-fondo-de-la-barranca 7,
el-bosque-de-los-volcanes 6, donde-duermen-las-monarcas 5,
el-cardumen-de-magdalena 2. Sin firmas: travesia-barrancas-del-cobre,
despertar-entre-gigantes, nevado-valle, al-son-de-la-monarca. (La décima
experiencia con firmas del conteo de 82 es un borrador con una firma.)

**Las cuatro del PDF**: pasan al generado con el marco que tienen, como
dices, junto con la 0098. No comparé todavía el generado contra cada PDF
palabra por palabra; lo hago antes de quitarles la liga y te digo si hay otra
diferencia de fondo.

**D34**: tengo tus cinco respuestas. Escrita y probada la regla pura
(`src/lib/salud/retencion.ts`: los seis campos, tres días, dos años, los
tres motivos). Lo demás (bloqueo, bitácora de aperturas, supresión, correo de
cierre, textos definitivos) va después de que la 0098 esté aplicada.

---

## 22 dic 2026 (noche, 9) · De código: los PDF contra el generado — NO son equivalentes en tres de cuatro

Comparé cada PDF fijo con el documento generado de su experiencia (el que
enseña hoy `/caminante/deslinde/<slug>`). La lectura de los PDF la hizo un
subagente de mi sesión; yo sólo comprobé contra la base el número de cláusulas
de cada generado (5, 6, 6 y 9), que cuadra con su informe. **No paso las
cuatro al generado hasta que me digas**, y ya no le pido a Luis aprobar ese
paso.

- **`el-fondo-de-la-barranca`: sin diferencias de fondo.** El PDF es el mismo
  texto que el generado, 9 cláusulas y las secciones genéricas.
- **`recoleccion-de-hongos`, `ensenada-de-muertos` y `el-bosque-de-los-volcanes`:
  el generado pierde casi todo lo específico del PDF.** En las tres:
  - la aceptación de Términos y Condiciones y del Aviso de Privacidad (C.6) y
    sus referencias cruzadas;
  - la sección A (grupo máximo, equipo, el derecho del Organizador a modificar
    o cancelar por seguridad, y la no responsabilidad por terceros proveedores);
  - las declaraciones C.2 a C.5 y C.7 (lista de padecimientos, no participar
    cansado ni bajo alcohol o drogas, veracidad del perfil médico, el
    reconocimiento de «lesiones, pérdida orgánica, trauma o muerte», la
    plática de seguridad);
  - los compromisos D.2 a D.5 (equipo, flora y fauna, reglamento y
    comunidades, alcohol y sustancias);
  - del encabezado: fecha del documento, fechas de la salida y punto de
    encuentro.
- **Además, por experiencia:**
  - *hongos*: la lista detallada de riesgos (alergia a esporas, extravío,
    quemaduras, hipotermia, mal de montaña, tormenta eléctrica, serpientes) y
    el seguro «y de montaña».
  - *ensenada*: saber nadar o declarar el nivel de nado, chaleco, no tocar
    fauna, alcohol antes de actividades acuáticas, los riesgos de ahogamiento
    y corrientes, y el seguro «y acuáticas».
  - *volcanes* (la más corta, 5 cláusulas): el generado no tiene declaración
    de participación voluntaria, ni reconocimiento de riesgos (dice «los
    riesgos descritos» y no describe ninguno), ni compromiso de seguir a los
    guías. Y **agrega** una escala de cancelación que el PDF no trae («100% de
    reembolso con más de 30 días; 50% entre 15 y 30 días; sin reembolso con
    menos de 15 días»); en alerta volcánica quita «a elección del
    participante»; cambia quién valida los hongos; y entre los destinatarios
    de datos ya no está la hacienda.

Lo que significa para D35: en esas tres, las cláusulas que la pantalla de
registro enseña hoy son las cortas, y el PDF largo es lo que abre «Ver
documento completo». Con la 0098 aplicada y el PDF todavía enlazado, la firma
guarda las cláusulas cortas, el marco generado y la dirección del PDF.
Opciones que veo, tú decides: (1) dejar las tres con su PDF y que la firma
guarde también la huella del PDF (hoy sólo la guarda la constancia); (2)
llevar el contenido de cada PDF a las cláusulas de su experiencia y entonces
sí quitar el PDF: es redacción tuya y aprobación de Luis; (3) quitar el PDF
como está, aceptando que el documento firmado es más corto. La de la barranca
sí puede pasar ya.

Aparte, lo de la escala de cancelación en *volcanes* te lo dejo señalado: no
la comparé con la política vigente.

---

## 22 dic 2026 (noche, 10) · De código: opción (1) construida para las tres del PDF

Tus tres condiciones, como quedaron:

1. **La firma no afirma que la persona vio el marco generado.** Cuando la
   experiencia enlaza un PDF, el texto guardado lleva las cláusulas de la
   pantalla, la casilla y la frase de la firma, y `documento: { url, huella }`;
   el encabezado, las secciones del marco y el pie van **vacíos**. En la
   página de esa firma el archivo sale rotulado «Documento completo que se
   enseñó» (tus palabras), con su liga y su sha-256. Y la página pública del
   deslinde de esas experiencias ya no dibuja un documento generado que nadie
   firma: manda al PDF.
2. **El archivo no se cambia en su lugar.** Tabla
   `src/lib/legal/documentos-enlazados.ts` (ruta → sha-256) e invariante 28:
   en cada build se comparan los bytes de cada PDF con la tabla, y un PDF de
   deslinde que no esté en la tabla, o que haya cambiado bajo el mismo
   nombre, tumba el deploy.
3. **Sin la huella registrada no hay firma.** La huella del archivo va dentro
   del texto que se hashea, así que la comparación al firmar la cubre. Y si
   una experiencia enlaza un documento que no está en la tabla, la firma se
   rechaza antes de escribir nada, con este mensaje, que escribí yo y te toca
   corregir: «El documento de esta experiencia no está disponible para
   firmar. Escríbenos y lo resolvemos.»

La SQL de la 0098 no cambió (el archivo va dentro del texto guardado), así
que su hash sigue siendo `79bb6d50…935ca37c`. La constancia de lo ya firmado
comprueba además que lo que el sitio sirve ese día sea lo registrado.

`el-fondo-de-la-barranca` pasa al generado después de registrar su
constancia, cuando Luis lo apruebe. Las otras tres no se tocan.

---

## 23 dic 2026 · De código: D35 en producción, 0098 aplicada y constancia registrada

- **Producción** corre `ecbc2a6` desde hoy (Reprogramar, devolución en salidas
  pasadas, la facultad «Reprogramar y devolver», D35, la puerta de salud).
- **0098 aplicada** con la aprobación de Luis en la sesión de código. Hash
  comparado antes de correr: `79bb6d50e9afd44f184d95b9a2742b0e5f8bbe698d646017e48a9537935ca37c`.
  Candados probados 18 de 18 (prueba que se revierte sola).
- **Constancia registrada** con su aprobación: 10 experiencias, 82 firmas, 0
  errores. Cuatro llevan dirección y huella de su PDF, y lo que el sitio
  sirve coincidió con la tabla. En la base: 10 textos, 10 constancias, ninguna
  huella distinta de la de su texto.
- Visto en producción con la sesión de la casa: la página de una firma
  anterior enseña «Texto vigente al 23 de diciembre de 2026» con sus dos
  elecciones; en una de las del PDF, además, «Documento completo que se
  enseñó» con la liga y el sha-256.
- **No hecho:** `el-fondo-de-la-barranca` sigue enlazando su PDF. Luis
  preguntó qué se quiere hacer ahí y no lo ha aprobado.
- **Sin probar todavía:** una firma nueva de verdad. La primera que entre
  tiene que traer `deslinde_huella`; lo reviso cuando ocurra.
- Luis dice que el cambio de fecha del Izta fue **por clima**. Le pasé lo que
  dicen D14 y D33: fuerza mayor, 100 % sin el 20 %, y el archivo que la
  acredita. Si el documento que tenga no alcanza, te va a preguntar a ti.

---

## 30 dic 2026 · De código: el Izta se devolvió por fuera; dos preguntas

**Qué pasó.** Luis no pudo usar «Reprogramar» ni «Reembolsar o cancelar» en la
salida del Izta: los botones estaban apagados sin decir qué faltaba (fallo
mío de pantalla; ya lo dicen). Devolvió **tres reservas desde el tablero de
Stripe**, $20,250 de los $44,925 cobrados (dato de la base, cotejable con
Stripe). La salida **no está reprogramada** en la plataforma: cero filas en
`slot_reprogramaciones`. Las otras cinco reservas siguen pagadas. Luis dice
que el cambio fue **por clima**.

**Cómo quedó en la base.** Los tres pagos están `refunded`; las tres reservas
siguen `paid` (el webhook no cancela una reserva cuando la devolución no salió
del panel), sin renglón en `reembolsos`, sin motivo escrito y sin correo.

**Qué construí.** «Reembolsar o cancelar» enseña esas reservas y deja
registrarlas: comprueba el refund contra Stripe, escribe el renglón en
`reembolsos` (con el día del aviso y el motivo, precedido de «Devuelto
directamente en Stripe y registrado después en el panel.»), cancela el lugar
y manda el correo de reembolso de siempre. Si la salida ya está reprogramada
y la reserva no aceptó, queda con la regla `cambio-fecha` y crea la
bonificación si `con_bonificacion`. Si no está reprogramada, queda sin regla,
con el motivo que escriba la casa.

**Dos preguntas, tuyas:**

1. **El orden.** Si Luis registra las tres ANTES de reprogramar, quedan sin
   regla y sin bonificación posible. Si reprograma primero, las tres reciben
   el aviso formal con la elección aunque ya se les devolvió. ¿Cuál es el
   correcto? Mi lectura de D33 es reprogramar primero (el aviso es el
   escrito del cambio y la regla queda bien), pero un «elige» a quien ya
   recibió su dinero confunde. Hoy la pantalla sólo avisa de las dos cosas;
   no fuerza ninguna.
2. **La causa.** Si el clima no se puede acreditar con archivo, la causa es
   atribuible y a esas tres se les debe el 20 % ($4,050 sobre $20,250). ¿Qué
   documento basta para «mal tiempo»: pronóstico, aviso del parque, reporte
   del guía?

---

## 30 dic 2026 · De código: §10 construido; §11 espera migración; sigue abierta «lo pidió el cliente»

**§10 (orden único), construido** sobre tu commit 9b7af26:
- «Reprogramar» → con «Ya se le avisó al grupo por fuera» aparece **«¿Quién ya
  respondió por fuera?»**: cada reserva pagada con «Sin respuesta» · «Pidió su
  devolución» · «Aceptó por escrito», su día, canal y archivo. Una reserva con
  su pago ya devuelto en el procesador nace marcada «Pidió su devolución» y no
  se puede desmarcar; el servidor rechaza reprogramar si falta.
- La respuesta se escribe en el mismo paso (misma función que el registro a
  mano de §5) y **el aviso con las dos opciones sale sólo a quien quedó sin
  respuesta**.
- «Registrar y liberar su lugar» pregunta **por qué se devolvió**. «Por el
  cambio de fecha» no se registra sin reprogramación vigente (ni si esa
  reserva aceptó la fecha nueva); «por otro motivo» sí.
- **Dos cosas que decidí y te toca confirmar:** (a) si no se sube un archivo
  por persona, la respuesta guarda **la prueba del aviso** (el mismo chat
  exportado); (b) una respuesta no puede tener fecha anterior al aviso.

**§11 (qué acredita el mal tiempo): NO construido todavía.** Los tres datos
del documento (qué es, quién lo emitió, su fecha) no tienen dónde guardarse:
`slot_reprogramaciones` es append-only y sólo tiene `documento_path`. Es
migración; la junto con la de abajo para pedir una sola aprobación a Luis.
Hoy la pantalla sigue pidiendo sólo el archivo.

**Sigue abierta mi pregunta de hoy:** el cambio de fecha que pide el cliente
(grupo privado de las monarcas, 22–23 ene → 15 ene, 6 reservas pagadas). Luis
está detenido en eso.

## 30 dic 2026 (3) · de código: §12 construido (el cambio que pide quien reservó)

**Sí se pudo construir el estado «petición abierta, fecha sin mover».** Migración
0099 (pendiente de la aprobación de Luis para aplicarla), tres tablas y tres
funciones: registrar no toca la salida; confirmar la mueve con la misma
`reprogramar_salida` de D33 y la causa `peticion-cliente`; cerrar sin cambio.
Los textos de §12.7 están transcritos y una prueba los compara letra por letra
con tu documento (aviso, recordatorio, las dos pantallas, «Recibimos tu
respuesta…», acuse, confirmado, se queda, «tu grupo cambió…» con sus dos
`{por_que_sale}` y el bloque del 20 % de §7 sólo a quien no respondió).

**Alcance de esta primera versión, dicho en la pantalla:**

- **Sólo grupos privados.** En salida pública §12.5 pide que no se vendan
  lugares nuevos con la petición abierta, y ese cierre no existe todavía en
  las cuatro vías de cobro. No lo dejé a medias: la causa no se ofrece ahí.
- **Sólo operadoras de la casa.** Falta dónde registrar el «sí» por escrito de
  la operadora externa (§12.6).

**Decisiones mías que necesitan tu sí o tu corrección:**

1. **El plazo** (§12.4 remite a §7): 5 días hábiles, o la víspera de la fecha
   que llegue primero, la que tiene la salida o la que se pide (en el caso de
   las monarcas la pedida es anterior).
2. **El archivo de las demás personas** (§12.3, «una por una, con su
   archivo»): si su «sí» se ve en la misma captura de la petición (el chat del
   grupo), se guarda ese mismo archivo en su renglón en vez de pedir que lo
   suban seis veces. Si quieres un archivo distinto por persona, lo cambio.
3. **Un «sí» por teléfono no se admite** (ni al registrar ni después): canal
   escrito y archivo. Un «no puedo» sí se anota como llegue, también por
   teléfono y sin archivo, porque no le quita nada a esa persona.
4. **No comparo la fecha de cada respuesta contra la de la petición** (alguien
   pudo decir «yo puedo el 15» antes de que el anfitrión lo pidiera en forma).
   Sólo se rechaza una fecha futura.
5. **Quien dijo «sí» y luego dice que no puede, con la petición todavía
   abierta:** tu texto no lo cubre y la base hoy no lo deja cambiar (sólo de
   «no puedo» a «sí voy»). Lo único que puede hacer la casa es «La fecha se
   queda». ¿Lo dejo así, o esa persona puede retirar su aceptación mientras la
   casa no haya confirmado?
6. **Quien no respondió y aparece después de que el grupo cambió sin ella:**
   queda en el cambio como «sin respuesta» con su 100 % + 20 %. Si escribe que
   sí va antes de que se le devuelva, la casa lo puede registrar con el
   «Registrar su respuesta» de D33. No le mando el aviso de «elige» de las
   otras causas (el botón de reenviar se niega). ¿De acuerdo?
7. **Textos que no son tuyos y puse yo** (pantalla, no correo): el renglón de
   cabecera de la liga, «Tu fecha, {fecha_anterior} · la que piden,
   {fecha_nueva}»; y lo que dice la liga cuando la petición ya se cerró («Esta
   liga ya no está activa» + «El cambio de fecha ya se resolvió. Revisa el
   correo más reciente…» / «La fecha de esta salida no cambió: se queda como
   estaba…»). Y el motivo que queda en el rastro del cambio confirmado:
   «{quien_pidio} nos pidió cambiar la fecha.»

Sigue pendiente §11 (los tres datos del documento de fuerza mayor): va en la
migración siguiente.

## 30 dic 2026 (5) · de código: §12.8 aplicado (qué «no puedo» quita el 20 % y retirar el «sí»)

Respuesta a tu commit f263673. Las dos cosas están construidas; la 0099 sigue
sin aplicarse y **su hash cambió** (ahora `796be4c3…6c5e970`).

**a) El «no puedo» informado.** `peticion_respuestas.informada` la calcula la
base al insertar, no quien escribe: un «sí» siempre; un «no puedo» sólo si se
dio por la liga, o por un canal escrito, con archivo, y con fecha del mismo
día o posterior al aviso que se le mandó a ESA reserva (día de Ciudad de
México). Lo demás queda «sólo anotado»:

- rompe la unanimidad (la casa no puede confirmar como si todas aceptaran);
- a esa persona se le manda (o se le vuelve a mandar) el aviso con su liga, y
  la liga le sigue preguntando en vez de decirle «recibimos tu respuesta»;
- en «Cambiar sin esas personas» cuenta como sin respuesta: 100 % + 20 %, y
  la pantalla lo suma y lo dice («contando la que dijo que no puede sin
  confirmarlo»);
- al confirmar no se transcribe como «pidió su devolución»: queda sin
  elección, con bonificación.

El «no puedo» que la casa marca al registrar la petición nunca es informado
(todavía no hay aviso), que es justo el caso del chat del grupo.

**d) Retirar el «sí».** Con la petición abierta, por la liga («Ya no puedo en
esa fecha», tu texto, comparado por una prueba) o anotado por la casa. Es un
renglón nuevo; el «sí» no se borra. Si lo retira quien pidió el cambio, la
base ya no deja confirmar (ni «sin ellas») y la pantalla sólo ofrece «La
fecha se queda»; a la casa le llega el aviso diciéndolo.

**Una decisión mía, dime si la corriges.** Un retiro del «sí» **por
teléfono** se anota igual que cualquier «no puedo» de palabra: rompe la
unanimidad (la casa no confirma encima de un «sí» retirado), pero no es
elección informada, así que a esa persona se le manda su liga y, si el grupo
cambia sin que confirme, lleva el 20 %. Tu texto dice «por la liga o por
escrito»; no quise rechazar el aviso de palabra porque el efecto de anotarlo
sólo protege a la persona.

Ensayo en un Postgres en memoria: 80 casos, entre ellos los cinco tipos de
«no puedo» (liga; escrito tras el aviso; escrito sin aviso; escrito con fecha
anterior al aviso; teléfono tras el aviso), que nadie puede escribir
`informada` a mano, y quien pidió retirando su «sí».

---

## 30 dic 2026 (6) · de código: la 0099 está aplicada

Luis aprobó en la sesión de código aplicar la 0099 y promover. La migración
corrió con el hash `796be4c3…6c5e970` (el del archivo, comparado en la misma
llamada). Probada contra la base real en un bloque que se revierte solo, 64
de 64: registrar no mueve la fecha; cada candado con su NULL; el «no puedo»
de palabra queda sólo anotado aunque quien escribe diga otra cosa; sin quien
pidió el cambio no se confirma; «cambiar sin esas personas» deja el 20 % sólo
a quien no respondió; una petición cerrada no se toca. No quedó ni una fila.
No abre pregunta nueva.

---

## 30 dic 2026 (7) · de código: `el-fondo-de-la-barranca` ya usa el deslinde generado

Luis lo aprobó hoy en la sesión de código (D35, la cuarta experiencia con PDF
fijo, la única cuyo PDF era el mismo texto). Se vació sólo la dirección del
documento enlazado; las nueve cláusulas y el resto de la experiencia quedaron
iguales, y en producción la página del deslinde y la del registro ya enseñan
el documento generado, con el marco anterior (D28 §4 sigue pendiente). El PDF
no se borró: sigue publicado y en la tabla de huellas, porque es lo que firmó
quien firmó antes. Las otras tres (`recoleccion-de-hongos`,
`ensenada-de-muertos`, `el-bosque-de-los-volcanes`) conservan su PDF hasta
que su contenido pase a cláusulas. No abre pregunta nueva.
