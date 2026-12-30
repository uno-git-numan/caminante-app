"use client";

// «REPROGRAMAR» y el bloque «Cambio de fecha» de una salida (D33 de legal;
// reglas y textos en design/legal/CAMBIO-DE-FECHA-2026-12-22.md).
//
// Nace del Izta del 28–29 nov 2026: la fecha se movió por fuera de la
// plataforma, aquí la salida pasó como «hecha» y no había desde dónde decir
// «cambió», ni saber quién iba en la nueva y a quién había que devolverle.
//
// Aquí no se mueve dinero. Quien elige su devolución queda apuntado y se le
// devuelve desde «Reembolsar o cancelar», que para esas reservas ya propone el
// 100 % sin pedir motivo. Se viste con las clases del panel (`card pad`,
// `mini-form`, `act-row`…): no se rediseña.

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Salida } from "@/lib/admin/salidas";
import { iniciales } from "@/lib/admin/formato";
import { FUERZA_MAYOR, type ClaseFuerzaMayor } from "@/lib/cancelacion/politica";
import { pideDocumento } from "@/lib/cancelacion/documento";
import { faltaParaReprogramar, fraseParaReprogramar } from "@/lib/cancelacion/que-falta";
import { porQueNoSeMarcan, RESPONDIO, type RespuestaPorFuera } from "@/lib/cancelacion/respuestas-por-fuera";
import {
  ASUNTO_AVISO,
  BOTON_DEVOLUCION,
  BOTON_VOY,
  CANALES_A_MANO,
  CANALES_AVISO,
  CANALES_ESCRITOS,
  CAUSAS_CAMBIO,
  diaConAnio,
  etiquetaCorta,
  fechaDeSalida,
  plazoDeRespuesta,
  renglonesDelAviso,
  type CanalAMano,
  type CanalAviso,
  type CanalEscrito,
  type CausaCambio,
  type Eleccion,
} from "@/lib/cancelacion/cambio-fecha";
import { reenviarAvisoDeCambio, registrarRespuestaAMano, reprogramarSalida, sustituirPorAceptacion } from "@/lib/cancelacion/cambio-fecha-actions";
import { PedirCambio } from "./Peticion";

const ACEPTA = "image/jpeg,image/png,image/webp,image/heic,application/pdf,text/plain,application/zip,.zip,.txt";
const hoyCdmx = () => new Date(Date.now() - 6 * 3600_000).toISOString().slice(0, 10);

async function subir(file: File): Promise<{ path: string } | { error: string }> {
  try {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/caminante/api/admin/cambio-de-fecha", { method: "POST", body: fd });
    const j = (await res.json().catch(() => ({}))) as { path?: string; error?: string };
    return res.ok && j.path ? { path: j.path } : { error: j.error || "No se pudo subir el archivo." };
  } catch {
    return { error: "No se pudo subir el archivo." };
  }
}

/** Un archivo que se sube al bucket privado y deja su ruta. */
function Archivo({ valor, onCambio, deshabilitado }: { valor: { path: string; nombre: string } | null; onCambio: (v: { path: string; nombre: string } | null) => void; deshabilitado?: boolean }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  return (
    <span>
      <input
        type="file"
        accept={ACEPTA}
        disabled={subiendo || deshabilitado}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          setError("");
          onCambio(null);
          if (!file) return;
          setSubiendo(true);
          const r = await subir(file);
          setSubiendo(false);
          if ("error" in r) setError(r.error);
          else onCambio({ path: r.path, nombre: file.name });
        }}
      />
      <span className="mut" style={{ fontSize: 12.5, marginLeft: 8, color: error ? "#b33517" : undefined }}>
        {subiendo ? "Subiendo…" : error ? error : valor ? `Subido: ${valor.nombre}` : "Sin archivo todavía."}
      </span>
    </span>
  );
}

const negritas = (t: string) => t.split("**").map((x, i) => (i % 2 ? <b key={i}>{x}</b> : <span key={i}>{x}</span>));

export function Reprogramar({ s, onListo }: { s: Salida; onListo: () => void }) {
  const router = useRouter();
  const [ini, setIni] = useState("");
  const [fin, setFin] = useState("");
  // La etiqueta se propone sola con las fechas («Ene 23–24») hasta que alguien la escribe.
  const [etiquetaAMano, setEtiquetaAMano] = useState<string | null>(null);
  const [causa, setCausa] = useState<"" | CausaCambio>("");
  const [clase, setClase] = useState<ClaseFuerzaMayor | "">("");
  const [documento, setDocumento] = useState<{ path: string; nombre: string } | null>(null);
  const [motivo, setMotivo] = useState("");
  const [porFuera, setPorFuera] = useState(false);
  const [avisoEl, setAvisoEl] = useState("");
  const [canal, setCanal] = useState<CanalAviso>("whatsapp");
  const [prueba, setPrueba] = useState<{ path: string; nombre: string } | null>(null);
  const [reabrir, setReabrir] = useState(s.estado === "closed");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  // Quién ya respondió por fuera (D33 §10). Una reserva con su pago ya devuelto
  // en Stripe nace marcada como «pidió su devolución»; las demás, sin respuesta.
  type Marca = { eleccion: "" | Eleccion; el: string; canal: CanalAMano | ""; prueba: { path: string; nombre: string } | null };
  const [marcas, setMarcas] = useState<Record<string, Marca>>({});
  const marcaDe = (r: { reservationId: string; devueltaPorFuera: boolean }): Marca =>
    marcas[r.reservationId] ?? { eleccion: r.devueltaPorFuera ? "devolucion" : "", el: "", canal: "", prueba: null };
  const marcar = (r: { reservationId: string; devueltaPorFuera: boolean }, m: Partial<Marca>) =>
    setMarcas((x) => ({ ...x, [r.reservationId]: { ...marcaDe(r), ...m } }));

  const etiqueta = etiquetaAMano ?? (ini ? etiquetaCorta(ini, fin || null) : "");
  const hoy = hoyCdmx();
  const finErr = !!fin && !!ini && fin < ini;
  const iniErr = !!ini && ini <= hoy;
  const faltaDocumento = causa === "fuerza-mayor" && clase !== "" && pideDocumento(clase) && !documento;
  // «A petición de quien reservó» no pasa por este botón: tiene su propio formulario (`PedirCambio`).
  const causaLista = causa === "imputable" || causa === "cupo-minimo" || (causa === "fuerza-mayor" && clase !== "" && !faltaDocumento);
  const pruebaObligada = porFuera && (canal === "whatsapp" || canal === "correo");
  const avisoListo = !porFuera || (!!avisoEl && avisoEl <= hoy && (!pruebaObligada || !!prueba));
  // Sin día propio, la respuesta lleva el del aviso; sin canal propio, el del aviso.
  const respondieron: RespuestaPorFuera[] = porFuera
    ? s.pagadasParaCambio
        .map((r) => ({ r, m: marcaDe(r) }))
        .filter((x): x is { r: (typeof s.pagadasParaCambio)[number]; m: Marca & { eleccion: Eleccion } } => x.m.eleccion !== "")
        .map(({ r, m }) => ({
          reservationId: r.reservationId,
          eleccion: m.eleccion,
          el: m.el || avisoEl,
          canal: m.canal || (canal as CanalAMano),
          prueba: m.prueba?.path ?? null,
        }))
    : [];
  const marcasMal = porQueNoSeMarcan({
    marcadas: respondieron,
    pagadas: s.pagadasParaCambio.map((r) => r.reservationId),
    devueltas: s.pagadasParaCambio.filter((r) => r.devueltaPorFuera).map((r) => r.reservationId),
    aviso: porFuera && avisoEl ? { el: avisoEl, prueba: prueba?.path ?? null } : null,
    hoy,
  });
  // La misma lista enciende el botón y dice qué falta (ver que-falta.ts).
  const paraFaltar = {
    inicio: ini,
    inicioPasado: iniErr,
    finAntes: finErr,
    etiqueta,
    causa,
    clase,
    faltaDocumento,
    motivo,
    porFuera,
    avisoEl,
    hoy,
    pruebaObligada,
    hayPrueba: !!prueba,
    respuestasPorFuera: marcasMal,
  };
  const faltan = faltaParaReprogramar(paraFaltar);
  const listo = faltan.length === 0 && causaLista && avisoListo && !marcasMal;

  // Lo que va a leer cada persona, armado con el mismo texto de legal que
  // manda el servidor. El plazo puede no calcularse (año sin días de descanso).
  let limite: string | null = null;
  try {
    limite = ini && !iniErr ? diaConAnio(plazoDeRespuesta(hoy, ini)) : null;
  } catch {
    limite = null;
  }
  const fechaAnterior = s.inicioInput ? fechaDeSalida(s.inicioInput, s.finInput || null) : s.label;
  const vista =
    ini && !iniErr && !finErr && motivo.trim() && limite
      ? renglonesDelAviso({
          experiencia: s.experiencia,
          fechaAnterior,
          fechaNueva: fechaDeSalida(ini, fin || null),
          motivo: motivo.trim(),
          fechaLimite: limite,
          conBonificacion: causa === "imputable",
          encuestaEnviada: s.invitadas > 0,
          avisadoEl: porFuera && avisoEl ? diaConAnio(avisoEl) : null,
        })
      : null;

  return (
    <div className="card pad" style={{ marginTop: 14 }}>
      <span className="subtitle">Reprogramar</span>
      <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 4 }}>
        Cambia la fecha de esta salida dejando escrito <b>de cuál a cuál y por qué</b>. A cada persona que pagó le llega un
        correo con dos opciones: <b>ir en la fecha nueva</b> o <b>recibir el 100 % de vuelta</b>. Mientras alguien no diga por
        escrito que va, su lugar no está confirmado y conserva su derecho a la devolución. Su deslinde firmado sigue valiendo.
      </p>

      <div className="mini-form" style={{ marginTop: 10 }}>
        <span className="mut" style={{ fontSize: 12.5 }}>
          Fecha anterior: <b>{fechaAnterior}</b>
        </span>
        <label className="mut" style={{ fontSize: 12.5 }}>
          Inicio nuevo <input type="date" value={ini} min={hoy} onChange={(e) => setIni(e.target.value)} />
        </label>
        <label className="mut" style={{ fontSize: 12.5 }}>
          Fin nuevo <input type="date" value={fin} min={ini || hoy} onChange={(e) => setFin(e.target.value)} />
        </label>
        <label className="mut" style={{ fontSize: 12.5 }}>
          Etiqueta nueva{" "}
          <input value={etiqueta} onChange={(e) => setEtiquetaAMano(e.target.value)} placeholder={s.label} style={{ width: 150 }} />
        </label>
      </div>
      {iniErr ? <p style={{ fontSize: 12.5, color: "var(--orange)", marginTop: 8 }}>La fecha nueva tiene que ser después de hoy.</p> : null}
      {finErr ? <p style={{ fontSize: 12.5, color: "var(--orange)", marginTop: 8 }}>El fin no puede ser antes del inicio.</p> : null}
      {s.estado === "closed" ? (
        <label className="mut" style={{ fontSize: 12.5, display: "block", marginTop: 8 }}>
          <input type="checkbox" checked={reabrir} onChange={(e) => setReabrir(e.target.checked)} /> Volver a abrir la venta en la fecha
          nueva (la salida se cerró sola cuando pasó su fecha)
        </label>
      ) : null}

      <div style={{ marginTop: 14 }}>
        <span className="mut" style={{ fontSize: 12.5 }}>
          <b>¿Por qué cambió?</b> Decide si a quien pida su devolución se le debe además el 20 %.
        </span>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 6 }}>
          <label className="mut" style={{ fontSize: 12.5 }}>
            <input type="radio" name={`rep-causa-${s.id}`} checked={causa === "imputable"} onChange={() => setCausa("imputable")} />{" "}
            {CAUSAS_CAMBIO.imputable} (100 % <b>+ 20 %</b> a quien pida devolución)
          </label>
          <label className="mut" style={{ fontSize: 12.5 }}>
            <input type="radio" name={`rep-causa-${s.id}`} checked={causa === "fuerza-mayor"} onChange={() => setCausa("fuerza-mayor")} />{" "}
            {CAUSAS_CAMBIO["fuerza-mayor"]} (100 %, sin bonificación; hay que probarla)
          </label>
          {s.grupoMinimo.minimo != null ? (
            <label className="mut" style={{ fontSize: 12.5 }}>
              <input type="radio" name={`rep-causa-${s.id}`} checked={causa === "cupo-minimo"} onChange={() => setCausa("cupo-minimo")} />{" "}
              {CAUSAS_CAMBIO["cupo-minimo"]} (sólo con la cláusula activa y avisando en plazo)
            </label>
          ) : null}
          {/* La cuarta causa (legal, D33 §12): lo pidió el cliente. Aquí se
              pregunta antes y la fecha no se mueve al registrar. */}
          {s.peticionDisponible && s.privada && !s.peticion && s.pagadasParaCambio.length ? (
            <label className="mut" style={{ fontSize: 12.5 }}>
              <input type="radio" name={`rep-causa-${s.id}`} checked={causa === "peticion-cliente"} onChange={() => setCausa("peticion-cliente")} />{" "}
              {CAUSAS_CAMBIO["peticion-cliente"]} (se le pregunta a cada quien; con todos en «sí», sin devoluciones)
            </label>
          ) : null}
        </div>
        {s.peticion ? (
          <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 6 }}>
            Esta salida ya tiene abierta una petición de cambio a petición de quien reservó: se resuelve abajo, en «Petición de cambio
            de fecha».
          </p>
        ) : s.peticionDisponible && !s.privada && s.pagadasParaCambio.length ? (
          <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 6 }}>
            Si el cambio lo pidió un cliente: por ahora «{CAUSAS_CAMBIO["peticion-cliente"]}» sólo está para grupos privados (en una
            salida pública hay que cerrar la venta mientras se pregunta, y eso todavía no está construido).
          </p>
        ) : null}
        {causa === "fuerza-mayor" ? (
          <div style={{ marginTop: 8 }}>
            <select value={clase} onChange={(e) => { setClase(e.target.value as ClaseFuerzaMayor | ""); setDocumento(null); }}>
              <option value="">¿Qué fuerza mayor?</option>
              {(Object.keys(FUERZA_MAYOR) as ClaseFuerzaMayor[]).map((k) => (
                <option key={k} value={k}>{FUERZA_MAYOR[k]}</option>
              ))}
            </select>
            {clase !== "" && pideDocumento(clase) ? (
              <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 6 }}>
                Sube el documento que la acredita (reporte, aviso o cierre de la autoridad):{" "}
                <Archivo valor={documento} onCambio={setDocumento} deshabilitado={ocupado} />
              </p>
            ) : null}
            {clase === "emergencia-guia" ? (
              <p className="mut" style={{ fontSize: 12.5, marginTop: 6 }}>
                Se acredita con lo que escribas en el motivo. No se guarda ningún parte médico: es dato de salud.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {causa === "peticion-cliente" ? (
        <PedirCambio s={s} ini={ini} fin={fin} etiqueta={etiqueta} onListo={onListo} />
      ) : (
      <>
      <label className="mut" style={{ fontSize: 12.5, display: "block", marginTop: 14 }}>
        <b>Por qué cambió, en una frase, para el cliente</b> (va tal cual en el aviso; tiene que ser verdad)
        <input
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          style={{ display: "block", width: "100%", marginTop: 4, fontFamily: "inherit", fontSize: 13, padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 9, background: "#fff" }}
        />
      </label>

      <div style={{ marginTop: 14 }}>
        <label className="mut" style={{ fontSize: 12.5 }}>
          <input type="checkbox" checked={porFuera} onChange={(e) => setPorFuera(e.target.checked)} /> Ya se le avisó al grupo por
          fuera de la plataforma
        </label>
        {porFuera ? (
          <div className="mini-form" style={{ marginTop: 8 }}>
            <label className="mut" style={{ fontSize: 12.5 }}>
              Día real del aviso <input type="date" value={avisoEl} max={hoy} onChange={(e) => setAvisoEl(e.target.value)} />
            </label>
            <label className="mut" style={{ fontSize: 12.5 }}>
              Por dónde{" "}
              <select value={canal} onChange={(e) => setCanal(e.target.value as CanalAviso)}>
                {(Object.keys(CANALES_AVISO) as CanalAviso[]).map((k) => (
                  <option key={k} value={k}>{CANALES_AVISO[k]}</option>
                ))}
              </select>
            </label>
            <span className="mut" style={{ fontSize: 12.5 }}>
              Prueba (chat exportado o capturas donde se ven la fecha, quién escribe y las dos fechas):{" "}
              <Archivo valor={prueba} onCambio={setPrueba} deshabilitado={ocupado} />
            </span>
          </div>
        ) : null}
        {/* Legal, D33 §10.2: en este mismo paso se marca quién ya respondió por
            fuera. A ésos no les sale el aviso con las dos opciones. */}
        {porFuera && s.pagadasParaCambio.length ? (
          <div style={{ marginTop: 10, padding: "10px 12px", border: "1px solid var(--line)", borderRadius: 10 }}>
            <b style={{ fontSize: 13 }}>¿Quién ya respondió por fuera?</b>
            <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 4 }}>
              El aviso con las dos opciones le sale <b>sólo a quien quede «{RESPONDIO["sin-respuesta"]}»</b>. A quien ya se le devolvió
              no se le pregunta nada. Si no subes un archivo por persona, vale la prueba del aviso (el mismo chat).
            </p>
            {s.pagadasParaCambio.map((r) => {
              const m = marcaDe(r);
              return (
                <div key={r.reservationId} className="mini-form" style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
                  <span style={{ fontSize: 13.5, minWidth: 150 }}>{r.nombre}</span>
                  <select
                    aria-label={`Qué respondió ${r.nombre}`}
                    value={m.eleccion}
                    disabled={r.devueltaPorFuera}
                    onChange={(e) => marcar(r, { eleccion: e.target.value as Marca["eleccion"] })}
                  >
                    <option value="">{RESPONDIO["sin-respuesta"]}</option>
                    <option value="devolucion">{RESPONDIO.devolucion}</option>
                    <option value="acepta">{RESPONDIO.acepta}</option>
                  </select>
                  {m.eleccion !== "" ? (
                    <>
                      <label className="mut" style={{ fontSize: 12.5 }}>
                        el <input type="date" value={m.el || avisoEl} min={avisoEl || undefined} max={hoy} onChange={(e) => marcar(r, { el: e.target.value })} />
                      </label>
                      <select aria-label={`Por dónde respondió ${r.nombre}`} value={m.canal || canal} onChange={(e) => marcar(r, { canal: e.target.value as CanalAMano })}>
                        {(Object.keys(CANALES_A_MANO) as CanalAMano[]).map((k) => (
                          <option key={k} value={k}>{CANALES_A_MANO[k]}</option>
                        ))}
                      </select>
                      <Archivo valor={m.prueba} onCambio={(v) => marcar(r, { prueba: v })} deshabilitado={ocupado} />
                    </>
                  ) : null}
                  {r.devueltaPorFuera ? <span className="mut" style={{ fontSize: 12.5 }}>su pago ya consta devuelto en Stripe</span> : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {vista ? (
        <div style={{ marginTop: 14, padding: "12px 14px", border: "1px solid var(--line)", borderRadius: 12 }}>
          <span className="mut" style={{ fontSize: 12.5 }}>
            Esto es lo que le llega a cada persona · asunto: <b>{ASUNTO_AVISO(s.experiencia)}</b>
          </span>
          {vista.antes.map((t, i) => (
            <p key={i} style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 8 }}>{negritas(t)}</p>
          ))}
          <ul style={{ fontSize: 13.5, lineHeight: 1.6, margin: "6px 0 0 18px" }}>
            {vista.opciones.map((t, i) => (
              <li key={i}>{negritas(t)}</li>
            ))}
          </ul>
          <p style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 8 }}>
            {negritas(vista.cierre)} <b>[{BOTON_VOY}] · [{BOTON_DEVOLUCION}]</b>
          </p>
          {vista.despues.map((t, i) => (
            <p key={i} style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 8 }}>{negritas(t)}</p>
          ))}
          {causa === "cupo-minimo" ? (
            <p className="mut" style={{ fontSize: 12.5, marginTop: 8 }}>
              A la reserva que no vio la cláusula de cupo mínimo antes de pagar, el aviso le anuncia además su bonificación del 20 %.
            </p>
          ) : null}
        </div>
      ) : null}

      {aviso ? (
        <p style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 12, color: aviso.ok ? "var(--forest)" : "var(--orange)" }}>{aviso.texto}</p>
      ) : null}

      {s.devueltasPorFuera.length ? (
        <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 12 }}>
          {s.devueltasPorFuera.length === 1
            ? "1 reserva de esta salida ya se devolvió directo en Stripe: aquí queda marcada como «pidió su devolución» y no recibe el aviso."
            : `${s.devueltasPorFuera.length} reservas de esta salida ya se devolvieron directo en Stripe: aquí quedan marcadas como «pidió su devolución» y no reciben el aviso.`}{" "}
          Después de reprogramar, su devolución se registra en «Reembolsar o cancelar».
        </p>
      ) : null}

      {!listo && !ocupado && (faltan.length || marcasMal) ? (
        <p role="status" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 12, color: "var(--orange)" }}>{fraseParaReprogramar(paraFaltar)}</p>
      ) : null}

      <div className="act-row">
        <button
          type="button"
          className="btn btn-orange"
          disabled={!listo || ocupado}
          onClick={async () => {
            setOcupado(true);
            setAviso(null);
            const r = await reprogramarSalida({
              slotId: s.id,
              inicio: ini,
              fin: fin || null,
              etiqueta: etiqueta.trim(),
              causa:
                causa === "fuerza-mayor"
                  ? { tipo: "fuerza-mayor", clase, documento: documento?.path ?? null }
                  : causa === "cupo-minimo"
                    ? { tipo: "cupo-minimo" }
                    : { tipo: "imputable" },
              motivo: motivo.trim(),
              avisadoPorFuera: porFuera ? { el: avisoEl, canal, prueba: prueba?.path ?? null } : null,
              reabrir,
              respondieronPorFuera: respondieron,
            });
            setOcupado(false);
            if (!r.ok) { setAviso({ ok: false, texto: r.error }); return; }
            const partes = [
              `La fecha quedó cambiada. Se mandó el aviso a ${r.enviados} de ${r.reservas - r.yaRespondieron} ${r.reservas - r.yaRespondieron === 1 ? "reserva sin respuesta" : "reservas sin respuesta"}; tienen hasta el ${diaConAnio(r.responderHasta)} para responder.`,
              r.yaRespondieron ? `${r.yaRespondieron} ya ${r.yaRespondieron === 1 ? "había respondido" : "habían respondido"} por fuera: quedó escrito y no se les preguntó nada. Las devueltas en Stripe se registran ahora en «Reembolsar o cancelar».` : "",
              r.sinAnotar ? `${r.sinAnotar} ${r.sinAnotar === 1 ? "respuesta no se pudo anotar" : "respuestas no se pudieron anotar"}: no se les mandó el aviso; anótalas a mano en «Cambio de fecha».` : "",
              r.sinCorreo ? `${r.sinCorreo} no ${r.sinCorreo === 1 ? "tiene" : "tienen"} correo: mándales su liga desde «Cambio de fecha».` : "",
              r.fallidos ? `${r.fallidos} ${r.fallidos === 1 ? "correo no salió" : "correos no salieron"}: reenvíalos desde «Cambio de fecha».` : "",
            ].filter(Boolean);
            setAviso({ ok: true, texto: partes.join(" ") });
            router.refresh();
          }}
        >
          {ocupado ? "Reprogramando…" : "Reprogramar y avisar al grupo"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onListo}>
          Cerrar
        </button>
      </div>
      </>
      )}
    </div>
  );
}

const ESTADO: Record<string, string> = {
  acepta: "Va en la fecha nueva",
  devolucion: "Pidió su devolución",
  "sin-respuesta": "Sin respuesta",
  devuelta: "No respondió · ya se le devolvió",
};
const CANAL: Record<string, string> = { liga: "desde su liga", whatsapp: "por WhatsApp", correo: "por correo", telefono: "por teléfono", otro: "por otro medio" };
const verArchivo = (path: string) => `/caminante/api/admin/cambio-de-fecha?path=${encodeURIComponent(path)}`;

/** Lo que respondió cada reserva al cambio de fecha vigente. Sólo se dibuja si la salida se reprogramó. */
export function CambioDeFecha({ s }: { s: Salida }) {
  const router = useRouter();
  const c = s.cambio;
  const [ocupado, setOcupado] = useState("");
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [copiada, setCopiada] = useState("");
  // El registro a mano, de una reserva a la vez.
  const [aMano, setAMano] = useState<{ id: string; eleccion: Eleccion; el: string; canal: CanalAMano; prueba: { path: string; nombre: string } | null } | null>(null);
  // «Cambió de opinión: sí va», de una reserva a la vez (legal, §5).
  const [siVa, setSiVa] = useState<{ id: string; el: string; canal: CanalEscrito; prueba: { path: string; nombre: string } | null; nota: string } | null>(null);
  if (!c) return null;

  const cuenta = (e: string) => c.respuestas.filter((r) => r.estado === e).length;
  const sinResp = cuenta("sin-respuesta");
  const pidieron = cuenta("devolucion");
  const sinConfirmar = c.respuestas.filter((r) => r.estado === "devolucion" && !r.reservaCancelada);
  const vencidas = sinConfirmar.filter((r) => r.devolucionVencida).length;
  const hoy = hoyCdmx();

  return (
    <div className="card pad" style={{ marginTop: 14 }}>
      <span className="subtitle">Cambio de fecha</span>
      <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 4 }}>
        Era el <b>{c.fechaAnterior}</b>; ahora es el <b>{c.fechaNueva}</b>. {CAUSAS_CAMBIO[c.causa]}: «{c.motivo}». Se avisó el{" "}
        {diaConAnio(c.avisoEl)} ({CANALES_AVISO[c.avisoCanal as CanalAviso] ?? c.avisoCanal})
        {c.prueba ? (
          <>
            {" · "}
            <a href={verArchivo(c.prueba)} target="_blank" rel="noopener">ver la prueba del aviso</a>
          </>
        ) : null}
        {c.documento ? (
          <>
            {" · "}
            <a href={verArchivo(c.documento)} target="_blank" rel="noopener">ver el documento de la fuerza mayor</a>
          </>
        ) : null}
        . Plazo para responder: <b>{diaConAnio(c.responderHasta)}</b>
        {c.vencido ? " (ya venció)" : ""}.
      </p>
      <p style={{ fontSize: 13.5, marginTop: 8 }}>
        <b>{cuenta("acepta")}</b> {cuenta("acepta") === 1 ? "va" : "van"} · <b>{pidieron}</b> {pidieron === 1 ? "pidió" : "pidieron"} devolución ·{" "}
        <b>{sinResp}</b> sin respuesta
      </p>
      {sinConfirmar.length ? (
        <p style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 4, color: "var(--orange)" }}>
          <b>
            {sinConfirmar.length === 1 ? "1 devolución elegida sin confirmar" : `${sinConfirmar.length} devoluciones elegidas sin confirmar`}
            {vencidas ? ` (${vencidas} fuera de plazo)` : ""}.
          </b>{" "}
          A cada persona se le dijo que sale a más tardar el siguiente día hábil: confírmalas en «Reembolsar o cancelar».
        </p>
      ) : null}
      {pidieron + sinResp > 0 ? (
        <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 4 }}>
          Quien no ha dicho por escrito que va <b>no cuenta como lugar confirmado</b> y se le devuelve el 100 % cuando lo pida
          {c.respuestas.some((r) => r.conBonificacion && r.estado !== "acepta") ? " (más el 20 %, que queda por pagar en Pagos)" : ""}: hazlo en
          «Reembolsar o cancelar», que ya lo propone. Antes de que empiece la salida, toda reserva sin aceptación se devuelve completa.
        </p>
      ) : null}

      <div style={{ marginTop: 10 }}>
        {c.respuestas.map((r) => (
          <div key={r.id} style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <span className="av">{iniciales(r.nombre)}</span>
              <span style={{ fontSize: 14 }}>{r.nombre}</span>
              <span className="mut" style={{ fontSize: 12.5, color: r.estado === "sin-respuesta" || r.devolucionVencida ? "var(--orange)" : undefined }}>
                {r.sustituida ? (
                  <>
                    {ESTADO.acepta} · {diaConAnio(r.sustituida.el)}, {CANAL[r.sustituida.canal] ?? r.sustituida.canal} · antes había pedido su devolución
                    {r.respondioEl ? ` (${diaConAnio(r.respondioEl)})` : ""}
                  </>
                ) : (
                  <>
                    {ESTADO[r.estado]}
                    {r.respondioEl ? ` · ${diaConAnio(r.respondioEl)}${r.canal ? `, ${CANAL[r.canal] ?? r.canal}` : ""}` : ""}
                    {r.estado === "devolucion" ? (r.reservaCancelada ? " · ya se le devolvió" : r.devolucionVencida ? " · sin confirmar, fuera de plazo" : " · sin confirmar") : ""}
                  </>
                )}
              </span>
              {r.sustituida ? (
                <a className="mut" style={{ fontSize: 12.5 }} href={verArchivo(r.sustituida.prueba)} target="_blank" rel="noopener">
                  ver su mensaje
                </a>
              ) : r.prueba ? (
                <a className="mut" style={{ fontSize: 12.5 }} href={verArchivo(r.prueba)} target="_blank" rel="noopener">
                  ver prueba
                </a>
              ) : null}
              {r.estado === "devolucion" && !r.reservaCancelada ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSiVa(siVa?.id === r.id ? null : { id: r.id, el: hoy, canal: "whatsapp", prueba: null, nota: "" })}
                >
                  {siVa?.id === r.id ? "Cerrar" : "Cambió de opinión: sí va"}
                </button>
              ) : null}
              {r.estado === "sin-respuesta" ? (
                <>
                  {!r.avisoEnviado ? <span className="mut" style={{ fontSize: 12.5 }}>{r.tieneCorreo ? "El correo no salió" : "Sin correo"}</span> : null}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(r.liga);
                      setCopiada(r.id);
                      setTimeout(() => setCopiada(""), 1600);
                    }}
                  >
                    {copiada === r.id ? "Liga copiada" : "Copiar su liga"}
                  </button>
                  {r.tieneCorreo ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={!!ocupado}
                      onClick={async () => {
                        setOcupado(r.id);
                        setAviso(null);
                        const x = await reenviarAvisoDeCambio(r.id);
                        setOcupado("");
                        setAviso(x.ok ? { ok: true, texto: `Se le volvió a mandar el aviso a ${r.nombre}.` } : { ok: false, texto: x.error });
                        router.refresh();
                      }}
                    >
                      {ocupado === r.id ? "Mandando…" : "Reenviar aviso"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setAMano(aMano?.id === r.id ? null : { id: r.id, eleccion: "acepta", el: hoy, canal: "whatsapp", prueba: null })}
                  >
                    {aMano?.id === r.id ? "Cerrar" : "Registrar su respuesta"}
                  </button>
                </>
              ) : null}
            </div>
            {aMano?.id === r.id ? (
              <div className="mini-form" style={{ marginTop: 8 }}>
                <label className="mut" style={{ fontSize: 12.5 }}>
                  Contestó{" "}
                  <select value={aMano.eleccion} onChange={(e) => setAMano({ ...aMano, eleccion: e.target.value as Eleccion })}>
                    <option value="acepta">que va en la fecha nueva</option>
                    <option value="devolucion">que quiere su devolución</option>
                  </select>
                </label>
                <label className="mut" style={{ fontSize: 12.5 }}>
                  El día <input type="date" value={aMano.el} max={hoy} onChange={(e) => setAMano({ ...aMano, el: e.target.value })} />
                </label>
                <label className="mut" style={{ fontSize: 12.5 }}>
                  Por{" "}
                  <select value={aMano.canal} onChange={(e) => setAMano({ ...aMano, canal: e.target.value as CanalAMano })}>
                    {(Object.keys(CANALES_A_MANO) as CanalAMano[]).map((k) => (
                      <option key={k} value={k}>{CANALES_A_MANO[k]}</option>
                    ))}
                  </select>
                </label>
                <span className="mut" style={{ fontSize: 12.5 }}>
                  Captura o correo donde lo dice:{" "}
                  <Archivo valor={aMano.prueba} onCambio={(v) => setAMano((m) => (m ? { ...m, prueba: v } : m))} deshabilitado={!!ocupado} />
                </span>
                <button
                  type="button"
                  className="btn btn-orange btn-sm"
                  disabled={!!ocupado || !aMano.el || ((aMano.canal === "whatsapp" || aMano.canal === "correo") && !aMano.prueba)}
                  onClick={async () => {
                    setOcupado(r.id);
                    setAviso(null);
                    const x = await registrarRespuestaAMano({ respuestaId: r.id, eleccion: aMano.eleccion, el: aMano.el, canal: aMano.canal, prueba: aMano.prueba?.path ?? null });
                    setOcupado("");
                    if (!x.ok) { setAviso({ ok: false, texto: x.error }); return; }
                    setAviso({
                      ok: true,
                      texto:
                        aMano.eleccion === "acepta"
                          ? `Quedó registrado que ${r.nombre} va en la fecha nueva.`
                          : `Quedó registrado que ${r.nombre} quiere su devolución${x.bonificacion ? "; su bonificación del 20 % ya está por pagar en Pagos" : ""}. Devuélvele desde «Reembolsar o cancelar».`,
                    });
                    setAMano(null);
                    router.refresh();
                  }}
                >
                  {ocupado === r.id ? "Guardando…" : "Guardar (no se puede cambiar después)"}
                </button>
              </div>
            ) : null}
            {siVa?.id === r.id ? (
              <div className="mini-form" style={{ marginTop: 8 }}>
                <span className="mut" style={{ fontSize: 12.5, lineHeight: 1.6 }}>
                  Sólo con su mensaje por escrito. Su petición de devolución no se borra: queda este renglón encima
                  {r.conBonificacion ? ", y su bonificación del 20 % se cancela" : ""}.
                </span>
                <label className="mut" style={{ fontSize: 12.5 }}>
                  Lo escribió el <input type="date" value={siVa.el} max={hoy} onChange={(e) => setSiVa({ ...siVa, el: e.target.value })} />
                </label>
                <label className="mut" style={{ fontSize: 12.5 }}>
                  Por{" "}
                  <select value={siVa.canal} onChange={(e) => setSiVa({ ...siVa, canal: e.target.value as CanalEscrito })}>
                    {(Object.keys(CANALES_ESCRITOS) as CanalEscrito[]).map((k) => (
                      <option key={k} value={k}>{CANALES_ESCRITOS[k]}</option>
                    ))}
                  </select>
                </label>
                <span className="mut" style={{ fontSize: 12.5 }}>
                  Captura o correo donde dice que sí va:{" "}
                  <Archivo valor={siVa.prueba} onCambio={(v) => setSiVa((m) => (m ? { ...m, prueba: v } : m))} deshabilitado={!!ocupado} />
                </span>
                <input
                  value={siVa.nota}
                  onChange={(e) => setSiVa({ ...siVa, nota: e.target.value })}
                  placeholder="Nota (opcional)"
                  maxLength={500}
                  style={{ minWidth: 220 }}
                />
                <button
                  type="button"
                  className="btn btn-orange btn-sm"
                  disabled={!!ocupado || !siVa.el || !siVa.prueba}
                  onClick={async () => {
                    setOcupado(r.id);
                    setAviso(null);
                    const x = await sustituirPorAceptacion({ respuestaId: r.id, el: siVa.el, canal: siVa.canal, prueba: siVa.prueba?.path ?? null, nota: siVa.nota });
                    setOcupado("");
                    if (!x.ok) { setAviso({ ok: false, texto: x.error }); return; }
                    setAviso({ ok: true, texto: `Quedó registrado que ${r.nombre} sí va en la fecha nueva. Ya no se le devuelve por el cambio de fecha.` });
                    setSiVa(null);
                    router.refresh();
                  }}
                >
                  {ocupado === r.id ? "Guardando…" : "Guardar: sí va"}
                </button>
              </div>
            ) : null}
          </div>
        ))}
        {c.respuestas.length === 0 ? (
          <p className="mut" style={{ fontSize: 12.5 }}>Nadie había pagado cuando cambió la fecha: no hay a quién preguntarle.</p>
        ) : null}
      </div>
      {aviso ? (
        <p style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 10, color: aviso.ok ? "var(--forest)" : "var(--orange)" }}>{aviso.texto}</p>
      ) : null}
    </div>
  );
}
