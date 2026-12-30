# Cambio de fecha de una salida con reservas pagadas (D33)

**22 dic 2026 · Sesión legal y fiscal, para código.** Reglas y textos de
«Reprogramar». El fundamento está en D33 de
`DECISIONES-LEGAL-FISCAL-2026-11-11.md`. Los textos se transcriben tal cual.

## 1 · La regla en una línea

Quien opera **propone** la fecha nueva; cada persona que pagó **elige** entre
ir en la fecha nueva o recibir el 100 %. Sin su aceptación por escrito, su
reserva sigue amarrada a la fecha original y su derecho a la devolución sigue
en pie (LFPC 7, 42 y 90 fracción I).

## 2 · Qué pide «Reprogramar»

| Dato | Para qué |
|---|---|
| Fecha anterior y fecha nueva | Van en el aviso y en la aceptación |
| **Causa**: atribuible a quien opera · fuerza mayor · cupo mínimo | Decide la bonificación (§4) |
| Documento, si es fuerza mayor | Igual que al cancelar (D14): reporte, aviso de la autoridad o parte médico |
| Motivo en una frase, para el cliente | Va en el aviso. Tiene que ser verdad (LFPC 32) |
| Fecha y canal del aviso | Si ya se avisó por fuera (WhatsApp), se captura **la fecha real de ese aviso**, no la de hoy |

«Cupo mínimo» sólo se ofrece como causa si la cláusula estaba activa en la
salida, se le mostró a esa reserva antes de pagar y el cambio se avisa a más
tardar en la fecha límite de confirmación (las mismas tres condiciones de
D26). Si falta una, la causa es «atribuible».

## 3 · El reembolso de quien no acepta

- **100 % de todo lo que pagó, complementos incluidos. Sin ventanas, sin
  retención y sin cargo.** Mismo importe que la regla 1 de la calculadora
  («cancela la operación»).
- **Regla propia, `cambio-fecha`**, con su motivo: «La fecha cambió y la
  persona no aceptó la nueva». No uses `operacion`: la salida no se canceló,
  los demás van, y los conteos de salidas canceladas y la penalización del
  convenio se leen de ese motivo.
- Va **junto a la regla 1** en el orden: gana sobre las ventanas.
- Aplica a toda reserva de una salida reprogramada **mientras no haya
  aceptado** la fecha nueva, la pida cuando la pida. No caduca con el plazo
  de respuesta.
- Quien **sí aceptó** y después cancela sigue las reglas normales, con los
  días contados hacia la **fecha nueva**.
- Un segundo cambio de fecha abre la elección otra vez para todos.

## 4 · La bonificación del 20 %

Depende de la causa, igual que al cancelar (LFPC 92 Bis: «causas imputables
al proveedor»):

| Causa | Quien pide su devolución | Quien acepta la fecha nueva |
|---|---|---|
| Atribuible a quien opera | 100 % **+ 20 %** | Nada: aceptó el cambio por escrito y el servicio se le presta |
| Fuerza mayor documentada | 100 % | Nada |
| Cupo mínimo (con las tres condiciones) | 100 % | Nada |

La bonificación se crea **por reserva, cuando la persona elige la
devolución**, no al reprogramar. Se paga como dice la política (§5 de
`POLITICA-CANCELACION-CLIENTE-2026-11.md`): transferencia, 5 días hábiles,
la transfiere Luis, la cuenta del cliente no se guarda.

## 5 · La aceptación

- **Por escrito y de cada titular de reserva.** Vale un botón en su espacio o
  en el correo (con su token), una respuesta al correo o un mensaje de
  WhatsApp. El silencio **no** es aceptación, y presentarse tampoco se da por
  hecho de antemano.
- **Se guarda:** reserva, quién, fecha y hora, fecha anterior, fecha nueva,
  causa y la huella (sha-256) del aviso que vio.
- **Aceptación por fuera de la plataforma:** la casa la registra a mano en el
  panel con la fecha real, el canal y el archivo (captura o correo). Se
  adjunta a la salida en el almacenamiento privado; no sale a herramientas
  externas.
- **Sin respuesta al vencer el plazo:** la reserva queda «sin respuesta» en
  Salidas, sale un recordatorio y la casa la busca. No cuenta como lugar
  confirmado en la fecha nueva. El sistema no devuelve solo: lo confirma una
  persona. **Antes de que empiece la salida nueva, toda reserva sin
  aceptación se devuelve al 100 %** (con el 20 % si la causa es atribuible).
- **No se aprovecha el cambio para sumar condiciones.** A una reserva que no
  aceptó la política de cancelación al pagar (las anteriores a que se
  mostrara) no se le pide aceptarla aquí.

### Texto de la pantalla de aceptación

> **Voy en la nueva fecha**
>
> Confirmo que voy a **{experiencia}** el **{fecha_nueva}** (antes,
> {fecha_anterior}). Lo que declaré en mi registro sigue siendo cierto; si
> algo cambia, lo actualizo antes de la salida.
>
> [Confirmo]

Si la reserva tiene política de cancelación aceptada, se añade:

> Los plazos para cancelar se cuentan hacia la nueva fecha.

### Lo que ve la persona después de elegir

> **Recibimos tu respuesta: vas en la nueva fecha.** Te esperamos el
> {fecha_nueva}.

> **Recibimos tu respuesta: prefieres tu devolución.** Sale a más tardar el
> siguiente día hábil, a la misma forma de pago que usaste. El tiempo en que
> la veas reflejada depende de tu banco.

### Cambiar una respuesta

- **De «prefiero mi devolución» a «sí voy»: se puede**, mientras no se haya
  devuelto el dinero ni pagado la bonificación (hasta entonces conserva su
  lugar). Hace
  falta su mensaje por escrito. No se edita la respuesta original: se añade
  un renglón nuevo que la sustituye, con fecha, canal y archivo. La
  bonificación que había nacido se cancela con esa nota.
- **De «sí voy» a «quiero mi devolución»: no es una corrección.** Es una
  cancelación de la persona y sigue las reglas normales, contadas hacia la
  fecha nueva. La casa puede devolver más de lo que propone la calculadora
  escribiendo el motivo, como siempre.

## 6 · El deslinde firmado

**Sigue valiendo; no se firma otra vez**, si la experiencia, la actividad, el
nivel y quien opera son los mismos. El deslinde acepta riesgos y declara la
salud para la experiencia, no para un día; su fecha es la de la firma. La
frase «lo que declaré en mi registro sigue siendo cierto» de la aceptación
renueva la declaración de salud (cláusulas 1 y 2).

**Se firma de nuevo** si con la fecha cambia algo de lo que el deslinde
informa: la actividad, el recorrido o el nivel de exigencia; quien opera o
quien responde en campo; o la cláusula de seguro (de 9-A/9-C a 9-B o al
revés).

El PDF firmado **no se regenera**: es la prueba de lo que se firmó. La
aceptación de la fecha nueva es un registro aparte, ligado a la reserva.
Quien aún no ha firmado, firma antes de salir, como siempre.

## 7 · El aviso (correo)

**Cuándo sale:** el mismo día en que se registra el cambio. La ley no fija
una anticipación mínima para avisar un cambio de fecha (no la encontré en la
LFPC ni en las NOM-010 y NOM-011-TUR); lo que fija es que la fecha ofrecida
se respeta, así que cada día de retraso corre contra quien opera.

**Plazo para responder (criterio de legal; no es un número de ley):** 5 días
hábiles desde el aviso. Si la fecha nueva está más cerca que eso, hasta 24
horas antes de que empiece (en el sistema: el día anterior al inicio). **El
plazo corre desde el aviso escrito que trae las dos opciones**, no desde un
aviso anterior por otro canal. La devolución la confirma una persona de la
casa **a más tardar el día hábil siguiente** a que la persona la elige (D13),
a la misma forma de pago (LFPC 92). El aviso diario a la casa lista las
devoluciones elegidas y sin confirmar.

Voz: segunda persona, sin la palabra «operadora» ni el nombre del procesador.

> **Asunto:** {experiencia}: cambió la fecha de tu salida
>
> Hola, {nombre}:
>
> La salida de **{experiencia}** que reservaste para el {fecha_anterior}
> cambió de fecha. La nueva fecha es el **{fecha_nueva}**. Lo demás no
> cambia: el lugar, el recorrido, lo que incluye y el precio son los mismos.
>
> **Por qué cambió.** {motivo}
>
> **Tú decides.** Tienes dos opciones:
>
> - **Ir en la nueva fecha.** Tu lugar y tu pago se quedan como están. No
>   pagas nada más.
> - **Pedir tu devolución.** Te devolvemos el **100 %** de lo que pagaste, a
>   la misma forma de pago que usaste.
>
> Dinos cuál eliges a más tardar el **{fecha_limite}**:
>
> [Voy en la nueva fecha] · [Prefiero mi devolución]
>
> También puedes contestar este correo. Mientras no nos digas que vas, tu
> lugar en la nueva fecha no está confirmado y tu derecho a la devolución
> sigue en pie.

Bloques que se añaden según el caso:

- **Causa atribuible**, al final de «Pedir tu devolución»: «Además recibes
  una **bonificación del 20 %** de lo que pagaste, por transferencia, a más
  tardar en 5 días hábiles (artículos 92 Bis y 92 Ter de la Ley Federal de
  Protección al Consumidor).»
- **Si el sistema ya había mandado la encuesta de esa salida:** «Si te llegó
  un correo preguntando cómo te fue en esta salida, ignóralo: se envió por
  error.»
- **Si ya se había avisado por fuera:** la primera frase cambia a «Como te
  avisamos el {fecha_aviso}, la salida de **{experiencia}** que reservaste
  para el {fecha_anterior} cambió de fecha.»

**Recordatorio** (un día hábil antes del plazo, sólo a quien no ha
respondido): mismo correo con el asunto «{experiencia}: nos falta tu
respuesta sobre la nueva fecha».

## 8 · Qué más deshace o revisa «Reprogramar»

- La encuesta, los correos de «documentos de salida» y cualquier cierre
  automático se recalculan con la fecha nueva.
- **Datos de salud:** el deslinde dice que «se suprimen al concluir la
  salida». Si el cierre automático por fecha dispara ese borrado, una salida
  reprogramada no debe borrarlos; y si ya se borraron, esas personas
  capturan su perfil médico otra vez antes de salir.
- **Seguro:** la póliza que respalda la cláusula 9 tiene que estar vigente
  en la fecha nueva. La marca de 3 días de D31 se recalcula.
- La cláusula de cupo mínimo, si existe, conserva su fecha límite original
  para quien ya pagó: reprogramar no la reabre.

## 9 · Ventas de operadoras

**Sólo la casa reprograma** mientras el convenio no nombre el cambio de
fecha. A la operadora se le abre cuando el punto «3 ter» esté en el convenio
que firmó. Hasta entonces lo pide a la casa, que captura la causa que la
operadora da y su documento.

El convenio publicado (v3.5) y el preparado (v3.6) no dicen nada del cambio
de fecha. Mientras no lo digan:

- La reserva que no acepta se trata como **cancelada por el Operador**
  (Quinta §3): Caminante devuelve el 100 % y lo recupera, con la bonificación
  si la causa le es imputable (Quinta §5 y §9).
- **La penalización no se cobra.** Es una pena convencional y no se extiende
  a un caso que el texto no nombra.

Texto listo para entrar en la Quinta si Luis lo aprueba (versión mayor; puede
ir en la misma publicación que la v3.6, que sigue sin publicarse):

> **3 ter · Cambio de fecha.** El Operador puede proponer una fecha nueva
> para una salida con reservas pagadas; no puede imponerla. Caminante avisa a
> cada cliente, que elige entre ir en la fecha nueva o recibir el **100 %**.
> La reserva de quien no acepte por escrito se trata como cancelada por el
> Operador conforme al punto 3, con la misma bonificación, la misma
> penalización, calculada sobre el valor de esas reservas y según la
> anticipación del aviso respecto de la fecha original, y las mismas
> exenciones por fuerza mayor documentada y por cupo mínimo. Las reservas de
> quienes acepten siguen vigentes y sus plazos se cuentan hacia la fecha
> nueva.

No toqué `CONVENIO-v3-FIRMABLE.md`: la huella de la v3.6 sigue siendo
`fc0ad034…32ee`.

## 10 · Cuando ya se avisó y se devolvió por fuera (30 dic 2026)

Caso del Izta: el aviso salió por WhatsApp y tres reservas se devolvieron
directo en el procesador antes de que la salida estuviera reprogramada aquí.

**El orden es uno solo:**

1. **Primero se reprograma**, con la fecha real del aviso, el canal, la
   prueba, la causa y su documento. Sin eso la devolución no tiene regla ni
   se sabe si lleva bonificación.
2. **En ese mismo paso la casa marca quién ya respondió por fuera**, reserva
   por reserva: «pidió su devolución el {fecha}», «aceptó por escrito el
   {fecha}» o «sin respuesta», con su archivo. Una reserva cuyo pago ya
   consta devuelto en el procesador aparece marcada como «pidió su
   devolución».
3. **El aviso con las dos opciones sale sólo a quien quedó «sin respuesta».**
   A quien ya se le devolvió no se le pregunta nada.
4. **Después se registra cada devolución hecha por fuera**: regla
   `cambio-fecha`, 100 %, y la bonificación si la causa es atribuible.

**La pantalla lo fuerza:** una devolución por fuera cuyo motivo es el cambio
de fecha no se registra mientras la salida no esté reprogramada. Las que
tienen otro motivo (un ajuste, un cobro duplicado) se registran sin eso.

**Si todavía no hay fecha nueva, no es una reprogramación.** Es una salida
que no se prestó: se cancela con su causa y todos tienen derecho al 100 %.
Quien prefiera esperar una fecha lo dice por escrito y conserva ese derecho
hasta que acepte una.

## 11 · Qué acredita el mal tiempo como fuerza mayor (30 dic 2026)

Quien invoca la fuerza mayor la prueba (LFPC 92 Bis: la bonificación se debe
cuando el servicio no se presta «por causas imputables al proveedor»). Se
pide un archivo y tres datos: qué documento es, quién lo emitió y su fecha.

| Basta | No basta |
|---|---|
| **Aviso o cierre de la autoridad** para ese lugar y esas fechas: el parque o el área natural, Protección Civil, la capitanía de puerto | El dicho del guía o de quien opera, solo |
| **Aviso o pronóstico del Servicio Meteorológico Nacional** para la zona y las fechas, emitido antes de decidir, **junto con** una nota escrita de quien opera que diga qué criterio de su protocolo no se cumplía (nieve, viento, tormenta eléctrica, visibilidad) | Una captura de una aplicación del clima sin fuente ni fecha |
| | Un documento hecho después, sin una fuente de esos días que lo respalde |

**La fecha manda.** El documento tiene que ser anterior o del mismo día en
que se decidió el cambio. La excepción es el cierre de la autoridad: si se
decidió por el pronóstico y después la autoridad cerró el lugar en esas
fechas, el cierre lo confirma. Un cambio decidido antes de que existiera
cualquier aviso es una decisión de quien opera, y la causa es atribuible.

La pantalla compara la fecha del documento con la del aviso al cliente y
avisa si el documento es posterior y no es un cierre de autoridad.

## 12 · Cuando el cambio lo pide quien reservó (30 dic 2026)

Cuarta causa: **«a petición de quien reservó»** (propongo `peticion-cliente`).
Caso: grupo privado de «donde-duermen-las-monarcas», 22–23 ene 2027, seis
reservas pagadas; el anfitrión pide pasarla al 15 de enero.

### 12.1 · Cuándo es esta causa

- La petición viene **por escrito** de una persona con reserva pagada en esa
  salida. Si la idea fue de la casa y el cliente sólo dijo que sí, la causa
  es «atribuible» y rige lo de siempre.
- La casa no está obligada a aceptar la petición.

### 12.2 · La diferencia con las otras causas: aquí se pregunta ANTES

En las otras tres causas quien opera ya decidió y cada persona elige. Aquí
la casa no ha decidido nada: **la fecha no se mueve al registrar la
petición.** La reserva de cada persona sigue en la fecha original hasta que
la casa confirma el cambio, y sólo lo confirma con las respuestas a la vista.

**La petición de una persona no vale por las demás.** Cada reserva pagada es
un contrato con su titular, y el cambio necesita el consentimiento escrito
«del consumidor» (LFPC 42): el de cada uno. El anfitrión de un grupo privado
decide por su reserva, no por las otras cinco.

### 12.3 · Qué pide «Reprogramar» con esta causa

| Dato | Regla |
|---|---|
| Quién lo pidió | Se elige de la lista de reservas pagadas de esa salida |
| Prueba de la petición | Archivo: la captura o el correo donde se lee quién lo pide y cuándo |
| Día y canal de la petición | Los reales |
| Fecha nueva | La que pidió |

- Una petición de palabra no se registra: se le pide a la persona que la
  mande por escrito.
- No hay «motivo para el cliente» de texto libre: el motivo es que lo pidió
  esa persona, y el aviso lo dice.
- El archivo va al almacenamiento privado, como el del «ya se avisó por
  fuera». No sale a herramientas externas.
- **Quien lo pidió queda como «aceptó por escrito el {fecha}»**, con su
  archivo. No se le pregunta: recibe un acuse.
- Si otras personas ya dijeron que sí por fuera (por ejemplo, en el grupo de
  WhatsApp), la casa las registra igual, una por una, con su archivo (§5).

### 12.4 · Qué pasa según las respuestas

Plazo para responder: el de §7.

| Respuestas | Qué hace la casa | Dinero |
|---|---|---|
| **Todas las reservas pagadas aceptaron** | Confirma. Ahí se mueve la fecha | Nada: ni devolución ni bonificación |
| Alguien dijo «no puedo» o no respondió | **Elige:** la fecha se queda, o el grupo cambia sin esas personas (sólo en grupo privado) | Ver abajo |

**Si la fecha se queda:** se cierra la petición, se avisa a todos y las
aceptaciones quedan sin efecto. Nadie debe nada.

**Si el grupo cambia sin esas personas** (decisión de la casa, hablada con
quien lo pidió):

| Reserva | Recibe | Por qué |
|---|---|---|
| Dijo «no puedo en esa fecha» | **100 %**, regla `cambio-fecha`, sin bonificación | Eligió por escrito esa salida del grupo antes de que la fecha cambiara |
| No respondió | **100 % + 20 %** | Con ella no hubo acuerdo: frente a esa reserva la fecha la movió la casa (LFPC 92 Bis y 92 Ter) |

- **Nunca se aplican las ventanas de cancelación** a quien no aceptó: esa
  persona no está cancelando, le están cambiando la fecha que contrató.
- La pantalla dice cuánto cuesta «cambiar sin esas personas» antes de
  confirmar: lo que se devuelve y la bonificación de cada reserva sin
  respuesta.
- Antes de confirmar un cambio con reservas sin respuesta, la casa las busca
  por otro canal. Si responden, cuenta su respuesta.
- Quien aceptó y después cancela sigue las reglas normales, contadas hacia
  la fecha nueva si el cambio ya se confirmó (§3).
- De «no puedo» a «sí voy» se puede mientras no se le haya devuelto (§5).
- Quien paga mientras la petición está abierta paga la fecha original y
  entra a la lista de quienes tienen que responder.

### 12.5 · Salidas públicas

La misma causa y el mismo mecanismo, **sin** la opción de cambiar sin
alguien: en una salida pública las demás personas compraron una fecha
publicada y no son un grupo. La fecha sólo se mueve si **todas** las
reservas pagadas aceptan por escrito. Con un «no puedo» o un silencio al
vencer el plazo, la fecha se queda. Mientras la petición está abierta, esa
salida no vende lugares nuevos. Si la casa quiere mover la fecha de todos
modos, ya no es esta causa: es «atribuible».

### 12.6 · Lo demás

- **Deslinde:** §6 sin cambios.
- **Operadoras externas:** §9 sin cambios (sólo la casa lo registra), y el
  cambio necesita además el sí por escrito de la operadora, que es quien
  presta el servicio.
- **Bonificación (§4), renglón nuevo:** a petición de quien reservó · quien
  acepta, nada · quien dijo «no puedo» y el grupo cambió, 100 % · quien no
  respondió y el grupo cambió, 100 % + 20 %.

### 12.7 · Textos

Voz y variables como en §7. `{quien_pidio}` es: en grupo privado, si lo
pidió el anfitrión, «**{anfitrion}**, quien organiza tu grupo,»; en grupo
privado, si fue otra persona, «Una persona de tu grupo»; en salida pública,
«Una persona que reservó esta salida» (sin nombre).

**Aviso a cada persona que pagó y no ha respondido:**

> **Asunto:** {experiencia}: nos pidieron cambiar la fecha de tu salida
>
> Hola, {nombre}:
>
> {quien_pidio} nos pidió cambiar la fecha de la salida de
> **{experiencia}** que reservaste para el {fecha_anterior}. La fecha que
> propone es el **{fecha_nueva}**. Lo demás no cambia: el lugar, el
> recorrido, lo que incluye y el precio son los mismos.
>
> **Todavía no cambia nada.** Tu reserva sigue en el {fecha_anterior} hasta
> que te confirmemos el cambio por escrito. Para hacerlo necesitamos la
> respuesta de cada persona que pagó.
>
> Dinos si puedes a más tardar el **{fecha_limite}**:
>
> [Voy en la nueva fecha] · [No puedo en esa fecha]
>
> - **Si todas las personas pueden,** la salida se mueve al {fecha_nueva} y
>   te avisamos. No pagas nada más.
> - **Si alguien no puede,** {si_alguien_no_puede}
>
> También puedes contestar este correo.

`{si_alguien_no_puede}`:

- Grupo privado: «tu grupo decide con nosotros si la fecha se queda como
  estaba o si cambia. Si cambia y tú no puedes ir, te devolvemos el
  **100 %** de lo que pagaste, a la misma forma de pago que usaste.»
- Salida pública: «la fecha se queda como estaba.»

**Recordatorio:** el mismo correo con el asunto «{experiencia}: nos falta tu
respuesta sobre el cambio de fecha».

**Pantalla, «Voy en la nueva fecha»:**

> **Voy en la nueva fecha**
>
> Estoy de acuerdo en cambiar mi salida de **{experiencia}** del
> {fecha_anterior} al **{fecha_nueva}**. El cambio vale cuando me lo
> confirmen por escrito. Lo que declaré en mi registro sigue siendo cierto;
> si algo cambia, lo actualizo antes de la salida.
>
> [Confirmo]

Si la reserva tiene política de cancelación aceptada, se añade: «Si la fecha
cambia, los plazos para cancelar se cuentan hacia la nueva fecha.»

**Pantalla, «No puedo en esa fecha», grupo privado:**

> **No puedo en esa fecha**
>
> No puedo ir a **{experiencia}** el {fecha_nueva}. Si mi grupo cambia a esa
> fecha, salgo del grupo y recibo la devolución del **100 %** de lo que
> pagué, a la misma forma de pago que usé. Si la fecha se queda en el
> {fecha_anterior}, mi reserva sigue igual.
>
> [Confirmo]

**Pantalla, «No puedo en esa fecha», salida pública:**

> **No puedo en esa fecha**
>
> No puedo ir a **{experiencia}** el {fecha_nueva}. Mi reserva sigue en el
> {fecha_anterior}.
>
> [Confirmo]

**Después de responder:**

> **Recibimos tu respuesta: puedes en la nueva fecha.** Tu reserva sigue en
> el {fecha_anterior} hasta que te confirmemos el cambio.

> **Recibimos tu respuesta: no puedes en esa fecha.** Tu reserva sigue en el
> {fecha_anterior}. Te avisamos qué se decide.

**Acuse a quien lo pidió** (al registrar la petición):

> **Asunto:** {experiencia}: recibimos tu petición de cambio de fecha
>
> Hola, {nombre}:
>
> Recibimos tu petición de cambiar la salida de **{experiencia}** del
> {fecha_anterior} al **{fecha_nueva}**. Ya les escribimos a las demás
> personas que pagaron: el cambio necesita la respuesta de cada una. Te
> avisamos en cuanto respondan. Mientras tanto, la salida sigue en el
> {fecha_anterior}.

**Cuando el cambio se confirma** (a quienes van):

> **Asunto:** {experiencia}: tu salida cambió al {fecha_nueva}
>
> Hola, {nombre}:
>
> Quedó confirmado: la salida de **{experiencia}** se mueve del
> {fecha_anterior} al **{fecha_nueva}**. Tu lugar y tu pago se quedan como
> están; no pagas nada más.

**Cuando la fecha se queda** (a todos):

> **Asunto:** {experiencia}: la fecha de tu salida no cambia
>
> Hola, {nombre}:
>
> La salida de **{experiencia}** se queda el **{fecha_anterior}**. El cambio
> que nos pidieron no se hizo porque no todas las personas pueden en la otra
> fecha. Tu reserva sigue igual.

**Cuando el grupo cambia sin esa persona:**

> **Asunto:** {experiencia}: tu grupo cambió de fecha y va tu devolución
>
> Hola, {nombre}:
>
> Tu grupo cambió la salida de **{experiencia}** al {fecha_nueva}.
> {por_que_sale} te devolvemos el **100 %** de lo que pagaste, a la misma
> forma de pago que usaste. Sale a más tardar el siguiente día hábil; el
> tiempo en que la veas reflejada depende de tu banco.

`{por_que_sale}`: «Como nos dijiste que no puedes en esa fecha,» o «Como no
recibimos tu respuesta,». En el segundo caso se añade al final el bloque de
la bonificación del 20 % de §7.

### 12.8 · Precisiones tras la construcción (30 dic 2026)

Respuestas a lo que código decidió al construir. Donde contradicen a §12.4,
manda esto.

**a) Qué «no puedo» quita el 20 % (corrige a §12.4).** Sólo el que es una
elección informada: el que la persona da **por la liga** (ahí lee qué pasa
si el grupo cambia), o por escrito, con archivo, **el mismo día o después
del aviso** que se le mandó. Cualquier otro «no puedo» (por teléfono, o
escrito antes del aviso, por ejemplo en el chat del grupo) se anota y basta
para que no haya unanimidad, pero:

- a esa persona **sí se le manda el aviso** con su liga, para que confirme;
- si el grupo cambia sin ella y no confirmó, cuenta como **sin respuesta**:
  100 % + 20 %. La pantalla lo suma en el costo antes de confirmar.

Un «no puedo» de palabra sí le quita algo a la persona si se le trata como
elección: el 20 %. Por eso no vale igual que el escrito.

**b) El «sí» sólo por escrito y con archivo.** De acuerdo. Un mismo archivo
vale para varias personas si en él se lee el mensaje de cada una (el chat
del grupo). La casa marca a quién se le lee el «sí»; a quien no se le lee,
no se le marca.

**c) La fecha de un «sí» puede ser anterior a la petición formal,** siempre
que el mensaje hable de ese cambio (esa salida, esa fecha nueva). Sólo se
rechaza una fecha futura.

**d) Retirar el «sí» con la petición abierta: se puede.** Mientras la casa
no confirme, nada ha cambiado, y la propia pantalla dice que el cambio vale
cuando se confirme por escrito. La persona lo retira por la liga o por
escrito; se añade un renglón que sustituye al anterior (no se edita). Si lo
hace por la liga, queda como «no puedo» con elección informada. Si quien
retira es quien lo pidió, la casa cierra con «La fecha se queda». **Después
de confirmado ya no es retirar:** es una cancelación de la persona, con las
reglas normales contadas hacia la fecha nueva (§5).

Texto que se añade bajo «Recibimos tu respuesta: puedes en la nueva fecha»
mientras la petición siga abierta:

> Si ya no puedes, dínoslo antes de que te confirmemos el cambio:
> [Ya no puedo en esa fecha]

El botón lleva a la pantalla «No puedo en esa fecha».

**e) Quien no respondió y aparece después de que el grupo cambió sin ella.**
De acuerdo: queda con su 100 % + 20 %. Si escribe que sí va antes de que se
le devuelva, la casa lo registra, va en la fecha nueva y la bonificación se
cancela con esa nota (§5). Lo mismo quien había dicho «no puedo». No se le
manda el aviso de «elige» de las otras causas.

**f) Plazo.** De acuerdo: 5 días hábiles, o la víspera de la fecha que
llegue primero entre la que tiene la salida y la que se pide.

**g) Textos de pantalla que escribió código: aprobados como están.** «Tu
fecha, {fecha_anterior} · la que piden, {fecha_nueva}»; «Esta liga ya no
está activa» con «El cambio de fecha ya se resolvió. Revisa el correo más
reciente, o escríbenos y lo vemos.» o «La fecha de esta salida no cambió: se
queda como estaba. Si tienes dudas, escríbenos.»; y el motivo del rastro,
«{quien_pidio} nos pidió cambiar la fecha.»

**h) Alcance de la primera versión:** sólo grupos privados de operadoras de
la casa. Sin objeción. La salida pública espera el cierre de venta de §12.5
y la operadora externa, dónde guardar su «sí» de §12.6.

**i) De §10, lo que código decidió:** si no hay archivo por persona, la
respuesta guarda la prueba del aviso, con la misma condición de (b): que
ahí se lea su mensaje. Y una respuesta no lleva fecha anterior al aviso.
De acuerdo con las dos.

**j) Un retiro del «sí» por teléfono** se anota como cualquier «no puedo» de
palabra: rompe la unanimidad, no es elección informada, a la persona se le
manda su liga y, si el grupo cambia sin que confirme, lleva el 20 %. De
acuerdo con lo que decidió código: anotarlo sólo protege a la persona. Lo
que no se admite de palabra es lo que le quita algo, el «sí».
