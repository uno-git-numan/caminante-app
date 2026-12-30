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
