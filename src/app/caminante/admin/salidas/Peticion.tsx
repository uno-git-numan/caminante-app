"use client";

// EL CAMBIO DE FECHA QUE PIDE QUIEN RESERVÓ (D33 §12 de legal, migración 0099).
//
// Dos piezas:
//   · `PedirCambio`: la cuarta causa de «Reprogramar». Registra la petición y
//     le pregunta a cada reserva pagada. ⚠️ NO mueve la fecha.
//   · `PeticionAbierta`: las respuestas a la vista y lo que la casa decide:
//     confirmar (ahí se mueve la fecha), dejar la fecha, o —sólo en grupo
//     privado— cambiar sin quien no aceptó, con lo que cuesta dicho antes.
//
// Aquí no se mueve dinero: quien sale del grupo queda con su devolución del
// 100 % apuntada y se confirma en «Reembolsar o cancelar». Se viste con las
// clases del panel; no se rediseña.

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Salida } from "@/lib/admin/salidas";
import { formatMXN, iniciales } from "@/lib/admin/formato";
import { CANALES_A_MANO, diaConAnio, fechaDeSalida, plazoDeRespuesta, type CanalAMano } from "@/lib/cancelacion/cambio-fecha";
import { fraseDeFalta } from "@/lib/cancelacion/que-falta";
import {
  ASUNTO_PETICION,
  BOTON_NO_PUEDO,
  BOTON_VOY,
  CANALES_PETICION,
  cuentaComo,
  faltaParaLaPeticion,
  opcionesDeLaCasa,
  quienPidio,
  renglonesDeLaPeticion,
  type CanalPeticion,
  type RespuestaPeticion,
} from "@/lib/cancelacion/peticion";
import {
  cerrarPeticionSinCambio,
  confirmarPeticion,
  reenviarAvisoDePeticion,
  registrarPeticion,
  registrarRespuestaDePeticionAMano,
} from "@/lib/cancelacion/peticion-actions";

const ACEPTA = "image/jpeg,image/png,image/webp,image/heic,application/pdf,text/plain,application/zip,.zip,.txt";
const hoyCdmx = () => new Date(Date.now() - 6 * 3600_000).toISOString().slice(0, 10);
const verArchivo = (path: string) => `/caminante/api/admin/cambio-de-fecha?path=${encodeURIComponent(path)}`;
const negritas = (t: string) => t.split("**").map((x, i) => (i % 2 ? <b key={i}>{x}</b> : <span key={i}>{x}</span>));
type Subido = { path: string; nombre: string } | null;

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

function Archivo({ valor, onCambio, deshabilitado }: { valor: Subido; onCambio: (v: Subido) => void; deshabilitado?: boolean }) {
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

const RESPONDIO: Record<"" | RespuestaPeticion, string> = { "": "Sin respuesta", acepta: "Aceptó por escrito", "no-puedo": "Dijo que no puede" };

/**
 * La cuarta causa de «Reprogramar». Las fechas y la etiqueta las captura
 * «Reprogramar» (son las mismas cajas) y llegan por props.
 */
export function PedirCambio({ s, ini, fin, etiqueta, onListo }: { s: Salida; ini: string; fin: string; etiqueta: string; onListo: () => void }) {
  const router = useRouter();
  const hoy = hoyCdmx();
  const [pidio, setPidio] = useState(s.pagadasParaCambio.length === 1 ? s.pagadasParaCambio[0].reservationId : "");
  const [peticionEl, setPeticionEl] = useState("");
  const [canal, setCanal] = useState<CanalPeticion>("whatsapp");
  const [prueba, setPrueba] = useState<Subido>(null);
  type Marca = { respuesta: "" | RespuestaPeticion; el: string; canal: CanalAMano | ""; prueba: Subido };
  const [marcas, setMarcas] = useState<Record<string, Marca>>({});
  const marcaDe = (id: string): Marca => marcas[id] ?? { respuesta: "", el: "", canal: "", prueba: null };
  const marcar = (id: string, m: Partial<Marca>) => setMarcas((x) => ({ ...x, [id]: { ...marcaDe(id), ...m } }));
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  const otras = s.pagadasParaCambio.filter((r) => r.reservationId !== pidio);
  const faltan = faltaParaLaPeticion({
    inicio: ini,
    fin: fin || null,
    inicioActual: s.inicioInput,
    finActual: s.finInput || null,
    etiqueta,
    pidio,
    peticionEl,
    hayPrueba: !!prueba,
    hoy,
  });
  // «Sí voy» es por escrito: una llamada no alcanza.
  const marcaMal = otras.some((r) => {
    const m = marcaDe(r.reservationId);
    return m.respuesta === "acepta" && (m.canal || canal) === "telefono";
  });
  if (marcaMal) faltan.push("que la aceptación de cada persona sea por escrito (no por teléfono)");
  const listo = faltan.length === 0;

  let limite: string | null = null;
  try {
    limite = ini && ini > hoy && s.inicioInput ? diaConAnio(plazoDeRespuesta(hoy, ini < s.inicioInput ? ini : s.inicioInput)) : null;
  } catch {
    limite = null;
  }
  const fechaAnterior = s.inicioInput ? fechaDeSalida(s.inicioInput, s.finInput || null) : s.label;
  const quien = s.pagadasParaCambio.find((r) => r.reservationId === pidio) ?? null;
  const vista =
    quien && ini && ini > hoy && !(fin && fin < ini) && limite
      ? renglonesDeLaPeticion({
          experiencia: s.experiencia,
          fechaAnterior,
          fechaNueva: fechaDeSalida(ini, fin || null),
          fechaLimite: limite,
          quienPidio: quienPidio({ privada: s.privada, anfitrion: quien.esAnfitrion ? quien.nombre : null }),
          privada: s.privada,
        })
      : null;

  return (
    <div style={{ marginTop: 14 }}>
      <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6 }}>
        <b>Aquí se pregunta antes: la fecha no se mueve al registrar.</b> La petición de una persona no vale por las demás: cada
        reserva pagada responde si puede en la fecha nueva. Con todas en «sí», confirmas y la fecha se mueve, sin devoluciones ni
        bonificación. Si alguien no puede o no responde, tú decides: la fecha se queda, o el grupo cambia sin esas personas.
      </p>

      <div className="mini-form" style={{ marginTop: 10 }}>
        <label className="mut" style={{ fontSize: 12.5 }}>
          ¿Quién lo pidió?{" "}
          <select aria-label="Quién pidió el cambio" value={pidio} onChange={(e) => setPidio(e.target.value)}>
            <option value="">Elige de las reservas pagadas</option>
            {s.pagadasParaCambio.map((r) => (
              <option key={r.reservationId} value={r.reservationId}>
                {r.nombre}
                {r.esAnfitrion ? " (organiza el grupo)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="mut" style={{ fontSize: 12.5 }}>
          El día <input type="date" aria-label="Día de la petición" value={peticionEl} max={hoy} onChange={(e) => setPeticionEl(e.target.value)} />
        </label>
        <label className="mut" style={{ fontSize: 12.5 }}>
          Por{" "}
          <select aria-label="Por dónde lo pidió" value={canal} onChange={(e) => setCanal(e.target.value as CanalPeticion)}>
            {(Object.keys(CANALES_PETICION) as CanalPeticion[]).map((k) => (
              <option key={k} value={k}>{CANALES_PETICION[k]}</option>
            ))}
          </select>
        </label>
        <span className="mut" style={{ fontSize: 12.5 }}>
          Captura o correo donde se lee quién lo pide y cuándo: <Archivo valor={prueba} onCambio={setPrueba} deshabilitado={ocupado} />
        </span>
      </div>
      <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 6 }}>
        Tiene que ser por escrito. Si te lo dijo de palabra, pídele que te lo mande por WhatsApp o correo y sube eso.
      </p>

      {pidio && otras.length ? (
        <div style={{ marginTop: 10, padding: "10px 12px", border: "1px solid var(--line)", borderRadius: 10 }}>
          <b style={{ fontSize: 13 }}>¿Quién más ya respondió por escrito?</b>
          <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 4 }}>
            Marca sólo a quien se le lee el mensaje. Si su «sí» se ve en la misma captura de la petición (el chat del grupo), no
            subas otro archivo: se guarda ésa. A quien dejes en «{RESPONDIO[""]}» le llega el correo con su liga. Un «no puede» de
            antes del aviso se anota, pero a esa persona también le llega su liga para que lo confirme.
          </p>
          {otras.map((r) => {
            const m = marcaDe(r.reservationId);
            return (
              <div key={r.reservationId} className="mini-form" style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
                <span style={{ fontSize: 13.5, minWidth: 150 }}>{r.nombre}</span>
                <select aria-label={`Qué respondió ${r.nombre}`} value={m.respuesta} onChange={(e) => marcar(r.reservationId, { respuesta: e.target.value as Marca["respuesta"] })}>
                  <option value="">{RESPONDIO[""]}</option>
                  <option value="acepta">{RESPONDIO.acepta}</option>
                  <option value="no-puedo">{RESPONDIO["no-puedo"]}</option>
                </select>
                {m.respuesta !== "" ? (
                  <>
                    <label className="mut" style={{ fontSize: 12.5 }}>
                      el <input type="date" value={m.el || peticionEl} max={hoy} onChange={(e) => marcar(r.reservationId, { el: e.target.value })} />
                    </label>
                    <select aria-label={`Por dónde respondió ${r.nombre}`} value={m.canal || canal} onChange={(e) => marcar(r.reservationId, { canal: e.target.value as CanalAMano })}>
                      {(Object.keys(CANALES_A_MANO) as CanalAMano[]).map((k) => (
                        <option key={k} value={k}>{CANALES_A_MANO[k]}</option>
                      ))}
                    </select>
                    <Archivo valor={m.prueba} onCambio={(v) => marcar(r.reservationId, { prueba: v })} deshabilitado={ocupado} />
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {vista ? (
        <div style={{ marginTop: 14, padding: "12px 14px", border: "1px solid var(--line)", borderRadius: 12 }}>
          <span className="mut" style={{ fontSize: 12.5 }}>
            Esto le llega a quien falta por responder · asunto: <b>{ASUNTO_PETICION(s.experiencia)}</b>
          </span>
          {vista.antes.map((t, i) => (
            <p key={i} style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 8 }}>{negritas(t)}</p>
          ))}
          <p style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 8 }}>
            {negritas(vista.cierre)} <b>[{BOTON_VOY}] · [{BOTON_NO_PUEDO}]</b>
          </p>
          <ul style={{ fontSize: 13.5, lineHeight: 1.6, margin: "6px 0 0 18px" }}>
            {vista.opciones.map((t, i) => (
              <li key={i}>{negritas(t)}</li>
            ))}
          </ul>
          <p style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 8 }}>{vista.despues}</p>
        </div>
      ) : null}

      {aviso ? (
        <p style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 12, color: aviso.ok ? "var(--forest)" : "var(--orange)" }}>{aviso.texto}</p>
      ) : null}
      {!listo && !ocupado ? (
        <p role="status" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 12, color: "var(--orange)" }}>{fraseDeFalta(faltan)}</p>
      ) : null}

      <div className="act-row">
        <button
          type="button"
          className="btn btn-orange"
          disabled={!listo || ocupado}
          onClick={async () => {
            setOcupado(true);
            setAviso(null);
            const r = await registrarPeticion({
              slotId: s.id,
              inicio: ini,
              fin: fin || null,
              etiqueta: etiqueta.trim(),
              pidio,
              peticionEl,
              canal,
              prueba: prueba?.path ?? null,
              yaRespondieron: otras
                .map((o) => ({ o, m: marcaDe(o.reservationId) }))
                .filter((x): x is { o: (typeof otras)[number]; m: Marca & { respuesta: RespuestaPeticion } } => x.m.respuesta !== "")
                .map(({ o, m }) => ({
                  reservationId: o.reservationId,
                  respuesta: m.respuesta,
                  el: m.el || peticionEl,
                  canal: m.canal || (canal as CanalAMano),
                  prueba: m.prueba?.path ?? null,
                })),
            });
            setOcupado(false);
            if (!r.ok) { setAviso({ ok: false, texto: r.error }); return; }
            const faltanResp = r.porResponder;
            const partes = [
              "La petición quedó registrada. La fecha NO se ha movido.",
              r.todasAceptan
                ? "Todas las reservas pagadas ya aceptaron por escrito: confirma el cambio abajo, en «Petición de cambio de fecha»."
                : `Se mandó el aviso a ${r.enviados} de ${faltanResp} ${faltanResp === 1 ? "reserva que falta" : "reservas que faltan"} por responder; tienen hasta el ${diaConAnio(r.responderHasta)}.`,
              r.sinCorreo ? `${r.sinCorreo} no ${r.sinCorreo === 1 ? "tiene" : "tienen"} correo: mándales su liga desde «Petición de cambio de fecha».` : "",
              r.fallidos ? `${r.fallidos} ${r.fallidos === 1 ? "correo no salió" : "correos no salieron"}: reenvíalos desde «Petición de cambio de fecha».` : "",
            ].filter(Boolean);
            setAviso({ ok: true, texto: partes.join(" ") });
            router.refresh();
          }}
        >
          {ocupado ? "Registrando…" : "Registrar la petición y preguntar al grupo"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onListo}>
          Cerrar
        </button>
      </div>
    </div>
  );
}

const CANAL: Record<string, string> = { liga: "desde su liga", whatsapp: "por WhatsApp", correo: "por correo", telefono: "por teléfono", otro: "por otro medio" };

/** La petición abierta de una salida: quién respondió qué, y lo que la casa decide. */
export function PeticionAbierta({ s }: { s: Salida }) {
  const router = useRouter();
  const pt = s.peticion;
  const [ocupado, setOcupado] = useState("");
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [copiada, setCopiada] = useState("");
  // `fija`: la respuesta que se anota no se elige (cambió de opinión, o retiró su «sí»).
  const [aMano, setAMano] = useState<{ id: string; respuesta: RespuestaPeticion; el: string; canal: CanalAMano; prueba: Subido; fija: boolean } | null>(null);
  // Cada decisión pide un segundo clic con lo que va a pasar escrito.
  const [paso, setPaso] = useState<"" | "confirmar" | "queda" | "sin-ellas">("");
  if (!pt) return null;

  const hoy = hoyCdmx();
  const c = pt.cuenta;
  const puede = opcionesDeLaCasa(c, pt.privada, pt.pidioAcepta);
  const faltanResp = c.noPueden + c.sinRespuesta;
  const vencido = hoy > pt.responderHasta;

  const decidir = async (que: "confirmar" | "queda" | "sin-ellas") => {
    setOcupado(que);
    setAviso(null);
    if (que === "queda") {
      const r = await cerrarPeticionSinCambio(pt.id);
      setOcupado("");
      setPaso("");
      setAviso(r.ok ? { ok: true, texto: `La fecha se queda el ${pt.fechaAnterior}. Se le avisó a ${r.enviados} ${r.enviados === 1 ? "reserva" : "reservas"}${r.sinCorreo ? `; ${r.sinCorreo} sin correo: avísales tú` : ""}${r.fallidos ? `; ${r.fallidos} ${r.fallidos === 1 ? "correo no salió" : "correos no salieron"}` : ""}.` } : { ok: false, texto: r.error });
    } else {
      const r = await confirmarPeticion({ peticionId: pt.id, sinEllas: que === "sin-ellas" });
      setOcupado("");
      setPaso("");
      setAviso(
        r.ok
          ? {
              ok: true,
              texto: [
                `La fecha quedó cambiada al ${pt.fechaNueva}. ${r.van} ${r.van === 1 ? "reserva va" : "reservas van"}.`,
                r.salen ? `${r.salen} ${r.salen === 1 ? "sale" : "salen"} del grupo: confirma su devolución del 100 % en «Reembolsar o cancelar», a más tardar el siguiente día hábil.` : "",
                `Se avisó a ${r.enviados}${r.sinCorreo ? `; ${r.sinCorreo} sin correo: avísales tú` : ""}${r.fallidos ? `; ${r.fallidos} ${r.fallidos === 1 ? "correo no salió" : "correos no salieron"}` : ""}.`,
              ].filter(Boolean).join(" "),
            }
          : { ok: false, texto: r.error },
      );
    }
    router.refresh();
  };

  return (
    <div className="card pad" style={{ marginTop: 14 }}>
      <span className="subtitle">Petición de cambio de fecha</span>
      <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 4 }}>
        Piden pasar del <b>{pt.fechaAnterior}</b> al <b>{pt.fechaNueva}</b>. <b>La fecha no se ha movido</b>: se mueve cuando confirmes.
        Lo pidieron el {diaConAnio(pt.pidioEl)} ({CANALES_PETICION[pt.canal as CanalPeticion] ?? pt.canal}) ·{" "}
        <a href={verArchivo(pt.prueba)} target="_blank" rel="noopener">ver la petición</a>. Plazo para responder:{" "}
        <b>{diaConAnio(pt.responderHasta)}</b>
        {vencido ? " (ya venció)" : ""}.
      </p>
      <p style={{ fontSize: 13.5, marginTop: 8 }}>
        <b>{c.aceptan}</b> {c.aceptan === 1 ? "acepta" : "aceptan"} · <b>{c.noPueden}</b> no {c.noPueden === 1 ? "puede" : "pueden"} · <b>{c.sinRespuesta}</b> sin
        respuesta
        {c.anotadas ? ` (${c.anotadas === 1 ? "1 dijo que no puede, sin confirmarlo" : `${c.anotadas} dijeron que no pueden, sin confirmarlo`})` : ""}
      </p>

      <div style={{ marginTop: 10 }}>
        {pt.reservas.map((r) => {
          const como = cuentaComo(r);
          return (
          <div key={r.reservationId} style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <span className="av">{iniciales(r.nombre)}</span>
              <span style={{ fontSize: 14 }}>{r.nombre}</span>
              <span className="mut" style={{ fontSize: 12.5, color: como === "sin-respuesta" ? "var(--orange)" : undefined }}>
                {r.pidio ? "Lo pidió · " : ""}
                {RESPONDIO[r.respuesta ?? ""]}
                {r.respondioEl ? ` · ${diaConAnio(r.respondioEl)}${r.canal ? `, ${CANAL[r.canal] ?? r.canal}` : ""}` : ""}
                {/* §12.8 a: sólo quita el 20 % el «no puedo» que es elección informada. */}
                {r.respuesta === "no-puedo" && !r.informada ? " · sólo anotado: falta que lo confirme en su liga, o por escrito después del aviso" : ""}
              </span>
              {r.prueba ? (
                <a className="mut" style={{ fontSize: 12.5 }} href={verArchivo(r.prueba)} target="_blank" rel="noopener">
                  ver prueba
                </a>
              ) : null}
              {como === "sin-respuesta" ? (
                <>
                  {!r.avisoEnviado ? <span className="mut" style={{ fontSize: 12.5 }}>{r.tieneCorreo ? "El correo no ha salido" : "Sin correo"}</span> : null}
                  {r.liga ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={async () => {
                        await navigator.clipboard.writeText(r.liga as string);
                        setCopiada(r.reservationId);
                        setTimeout(() => setCopiada(""), 1600);
                      }}
                    >
                      {copiada === r.reservationId ? "Liga copiada" : "Copiar su liga"}
                    </button>
                  ) : null}
                  {r.tieneCorreo ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={!!ocupado}
                      onClick={async () => {
                        setOcupado(r.reservationId);
                        setAviso(null);
                        const x = await reenviarAvisoDePeticion(pt.id, r.reservationId);
                        setOcupado("");
                        setAviso(x.ok ? { ok: true, texto: `Se le mandó el aviso a ${r.nombre}.` } : { ok: false, texto: x.error });
                        router.refresh();
                      }}
                    >
                      {ocupado === r.reservationId ? "Mandando…" : r.avisoEnviado ? "Reenviar aviso" : "Mandar aviso"}
                    </button>
                  ) : null}
                </>
              ) : null}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  setAMano(
                    aMano?.id === r.reservationId
                      ? null
                      : // Quien aceptó sólo puede retirar su «sí»; quien dio un «no puedo» informado, sólo decir que sí va.
                        { id: r.reservationId, respuesta: como === "acepta" ? "no-puedo" : "acepta", el: hoy, canal: "whatsapp", prueba: null, fija: como !== "sin-respuesta" },
                  )
                }
              >
                {aMano?.id === r.reservationId ? "Cerrar" : como === "acepta" ? "Retiró su «sí»" : como === "no-puedo" ? "Cambió de opinión: sí va" : "Anotar su respuesta"}
              </button>
            </div>
            {aMano?.id === r.reservationId ? (
              <div className="mini-form" style={{ marginTop: 8 }}>
                {aMano.fija ? (
                  <span className="mut" style={{ fontSize: 12.5, lineHeight: 1.6 }}>
                    {aMano.respuesta === "acepta"
                      ? "Sólo con su mensaje por escrito donde dice que sí va."
                      : r.pidio
                        ? "Es quien pidió el cambio: si retira su «sí», ya no hay petición que confirmar y sólo queda «La fecha se queda»."
                        : "Mientras no confirmes el cambio, puede retirarlo. Su «sí» no se borra: queda este renglón encima."}
                  </span>
                ) : (
                  <label className="mut" style={{ fontSize: 12.5 }}>
                    Contestó{" "}
                    <select value={aMano.respuesta} onChange={(e) => setAMano({ ...aMano, respuesta: e.target.value as RespuestaPeticion })}>
                      <option value="acepta">que sí puede en la fecha nueva</option>
                      <option value="no-puedo">que no puede en esa fecha</option>
                    </select>
                  </label>
                )}
                <label className="mut" style={{ fontSize: 12.5 }}>
                  El día <input type="date" value={aMano.el} max={hoy} onChange={(e) => setAMano({ ...aMano, el: e.target.value })} />
                </label>
                <label className="mut" style={{ fontSize: 12.5 }}>
                  Por{" "}
                  <select value={aMano.canal} onChange={(e) => setAMano({ ...aMano, canal: e.target.value as CanalAMano })}>
                    {(Object.keys(CANALES_A_MANO) as CanalAMano[])
                      .filter((k) => aMano.respuesta !== "acepta" || k !== "telefono")
                      .map((k) => (
                        <option key={k} value={k}>{CANALES_A_MANO[k]}</option>
                      ))}
                  </select>
                </label>
                <span className="mut" style={{ fontSize: 12.5 }}>
                  Captura o correo donde lo dice: <Archivo valor={aMano.prueba} onCambio={(v) => setAMano((m) => (m ? { ...m, prueba: v } : m))} deshabilitado={!!ocupado} />
                </span>
                {(() => {
                  const falta = [!aMano.el ? "el día" : "", aMano.respuesta === "acepta" && !aMano.prueba ? "la captura o el correo donde dice que sí va" : "", aMano.respuesta === "acepta" && aMano.canal === "telefono" ? "que sea por escrito" : ""].filter(Boolean);
                  return (
                    <>
                      {aMano.respuesta === "no-puedo" ? (
                        <span className="mut" style={{ fontSize: 12.5, lineHeight: 1.6 }}>
                          Un «no puedo» sólo le quita el 20 % si lo da en su liga, o por escrito, con archivo, el mismo día o después del
                          aviso que se le mandó. De cualquier otra forma se anota, se le manda su liga para que lo confirme y, si el grupo
                          cambia sin que lo haga, se le debe el 100 % más el 20 %.
                        </span>
                      ) : null}
                      <button
                        type="button"
                        className="btn btn-orange btn-sm"
                        disabled={!!ocupado || falta.length > 0}
                        onClick={async () => {
                          setOcupado(r.reservationId);
                          setAviso(null);
                          const x = await registrarRespuestaDePeticionAMano({ peticionId: pt.id, reservationId: r.reservationId, respuesta: aMano.respuesta, el: aMano.el, canal: aMano.canal, prueba: aMano.prueba?.path ?? null });
                          setOcupado("");
                          if (!x.ok) { setAviso({ ok: false, texto: x.error }); return; }
                          setAviso({
                            ok: true,
                            texto:
                              aMano.respuesta === "acepta"
                                ? `Quedó anotado que ${r.nombre} sí puede en la fecha nueva.`
                                : x.informada
                                  ? `Quedó anotado que ${r.nombre} no puede en esa fecha.`
                                  : `Quedó anotado que ${r.nombre} dijo que no puede, pero no cuenta como su elección: se le mandó su liga para que lo confirme.`,
                          });
                          setAMano(null);
                          router.refresh();
                        }}
                      >
                        {ocupado === r.reservationId ? "Guardando…" : "Guardar"}
                      </button>
                      {falta.length ? <span role="status" style={{ fontSize: 12.5, color: "var(--orange)" }}>{fraseDeFalta(falta)}</span> : null}
                    </>
                  );
                })()}
              </div>
            ) : null}
          </div>
          );
        })}
      </div>

      {/* Lo que la casa decide. Un botón apagado dice qué le falta. */}
      <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
        {c.todasAceptan ? (
          <p style={{ fontSize: 13, lineHeight: 1.6 }}>
            <b>Todas las reservas pagadas aceptaron por escrito.</b> Al confirmar, la salida pasa al {pt.fechaNueva} y a cada quien le llega
            su confirmación. No hay devoluciones ni bonificación.
          </p>
        ) : (
          <p role="status" style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--orange)" }}>
            Para confirmar sin costo falta la aceptación por escrito de {faltanResp} {faltanResp === 1 ? "reserva" : "reservas"}
            {c.sinRespuesta ? ` (${c.sinRespuesta} sin respuesta: búscalas por otro canal y anota lo que digan)` : ""}.
            {puede.porQueNo ? ` ${puede.porQueNo}` : ""}
          </p>
        )}
        {paso === "sin-ellas" ? (
          <p style={{ fontSize: 13, lineHeight: 1.6, marginTop: 8 }}>
            <b>Cambiar sin esas personas cuesta:</b> {formatMXN(c.sinEllas.devoluciones)} en devoluciones del 100 % ({faltanResp}{" "}
            {faltanResp === 1 ? "reserva" : "reservas"})
            {c.sinRespuesta ? (
              <>
                {" "}
                más {formatMXN(c.sinEllas.bonificaciones)} de bonificación del 20 % ({c.sinRespuesta} sin respuesta
                {c.anotadas ? `, contando ${c.anotadas === 1 ? "la que dijo" : `las ${c.anotadas} que dijeron`} que no puede sin confirmarlo` : ""}: frente a{" "}
                {c.sinRespuesta === 1 ? "esa reserva" : "esas reservas"} la fecha la movió la casa)
              </>
            ) : null}
            . Salen del grupo y se les avisa por correo; su devolución la confirmas en «Reembolsar o cancelar» a más tardar el siguiente
            día hábil. Es una decisión de la casa, hablada con quien lo pidió.
          </p>
        ) : null}
        {paso === "queda" ? (
          <p style={{ fontSize: 13, lineHeight: 1.6, marginTop: 8 }}>
            La salida se queda el {pt.fechaAnterior}. Se cierra la petición, las aceptaciones quedan sin efecto y se le avisa a cada
            reserva pagada. Nadie debe nada.
          </p>
        ) : null}
        {aviso ? (
          <p style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 10, color: aviso.ok ? "var(--forest)" : "var(--orange)" }}>{aviso.texto}</p>
        ) : null}
        <div className="act-row">
          {paso === "" ? (
            <>
              <button type="button" className="btn btn-orange" disabled={!c.todasAceptan || !!ocupado} onClick={() => setPaso("confirmar")}>
                Confirmar el cambio
              </button>
              <button type="button" className="btn btn-ghost" disabled={!!ocupado} onClick={() => setPaso("queda")}>
                La fecha se queda
              </button>
              {puede.cambiarSinEllas ? (
                <button type="button" className="btn btn-ghost" disabled={!!ocupado} onClick={() => setPaso("sin-ellas")}>
                  Cambiar sin esas personas…
                </button>
              ) : null}
            </>
          ) : (
            <>
              <button type="button" className="btn btn-orange" disabled={!!ocupado} onClick={() => decidir(paso)}>
                {ocupado
                  ? "Guardando…"
                  : paso === "confirmar"
                    ? `Sí, mover la salida al ${pt.fechaNueva}`
                    : paso === "queda"
                      ? "Sí, la fecha se queda"
                      : `Sí, cambiar sin ${faltanResp === 1 ? "esa persona" : "esas personas"}`}
              </button>
              <button type="button" className="btn btn-ghost" disabled={!!ocupado} onClick={() => setPaso("")}>
                Volver
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
