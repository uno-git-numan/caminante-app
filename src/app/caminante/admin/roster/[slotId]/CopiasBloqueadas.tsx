"use client";

// LAS COPIAS BLOQUEADAS DE UNA SALIDA QUE YA TERMINÓ — sólo lo ve la casa.
//
// Tres días después de la salida, la lista deja de enseñar la salud (D34 de
// legal). La copia firmada se conserva dos años, sin uso, como constancia de
// lo que cada persona declaró. Aquí la casa la abre cuando hay un motivo de
// los tres que fijó legal, y cada apertura queda escrita: quién, cuándo y por
// qué.
//
// ⚠️ El contenido NO viene en las props: se pide al servidor al abrir, y el
// servidor escribe la bitácora antes de leerlo (`abrirCopiaBloqueada`).
// ⚠️ `no-print`: la impresión de esta pantalla es la lista de la salida, y la
// lista ya no lleva salud. Lo abierto se lee en pantalla.

import { useState, useTransition } from "react";
import { abrirCopiaBloqueada, type CopiaAbierta } from "@/lib/salud/apertura-actions";
import { MOTIVO, MOTIVOS_DE_APERTURA } from "@/lib/salud/retencion";
import type { CopiasDeLaSalida } from "@/lib/salud/apertura-servidor";

const ROTULO = [
  ["allergies", "Alergias"],
  ["conditions", "Padecimientos"],
  ["medications", "Medicamentos"],
  ["dietary_restrictions", "Dieta"],
  ["blood_type", "Tipo de sangre"],
  ["fitness_notes", "Condición física / nado"],
] as const;

export default function CopiasBloqueadas({
  titulares,
  copias,
}: {
  /** Los titulares que firmaron: un registro guarda su copia y la de sus acompañantes. */
  titulares: { registroId: string; nombre: string }[];
  copias: CopiasDeLaSalida;
}) {
  const [registro, setRegistro] = useState("");
  const [motivo, setMotivo] = useState("");
  const [abierta, setAbierta] = useState<Extract<CopiaAbierta, { ok: true }> | null>(null);
  const [error, setError] = useState("");
  const [ocupado, empezar] = useTransition();

  const abribles = titulares.filter((t) => !copias.suprimidas[t.registroId]);
  const falta = [!registro ? "de quién es la copia" : "", !motivo ? "el motivo" : ""].filter(Boolean);
  const nombreDe = new Map(titulares.map((t) => [t.registroId, t.nombre]));

  function abrir() {
    setError("");
    setAbierta(null);
    empezar(async () => {
      const r = await abrirCopiaBloqueada(registro, motivo);
      if (r.ok) setAbierta(r);
      else setError(r.error);
    });
  }

  return (
    <div className="card pad no-print" style={{ marginTop: 14 }}>
      <span className="subtitle">Copias bloqueadas · sólo la casa</span>
      <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 4 }}>
        La salud que cada persona declaró sigue guardada en su registro firmado, sin ningún uso, hasta dos años después de
        la salida. Sólo se abre por uno de estos tres motivos, y cada apertura queda anotada con tu cuenta y la fecha.
      </p>

      {!copias.disponible ? (
        <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 8 }}>
          Todavía no se puede abrir ninguna: la retención de salud no está activada en la base.
        </p>
      ) : abribles.length === 0 ? (
        <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 8 }}>
          {titulares.length === 0 ? "Nadie firmó registro en esta salida: no hay copias." : "La salud de todas las copias de esta salida ya se suprimió."}
        </p>
      ) : (
        <>
          <div className="mini-form">
            <label className="mut" style={{ fontSize: 12.5 }}>
              Copia de{" "}
              <select value={registro} onChange={(e) => { setRegistro(e.target.value); setAbierta(null); }}>
                <option value="">Elige…</option>
                {abribles.map((t) => (
                  <option key={t.registroId} value={t.registroId}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="mut" style={{ fontSize: 12.5 }}>
              Motivo{" "}
              <select value={motivo} onChange={(e) => { setMotivo(e.target.value); setAbierta(null); }}>
                <option value="">Elige…</option>
                {MOTIVOS_DE_APERTURA.map((m) => (
                  <option key={m} value={m}>
                    {MOTIVO[m]}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn-ghost btn-sm" disabled={falta.length > 0 || ocupado} onClick={abrir}>
              {ocupado ? "Abriendo…" : "Abrir la copia"}
            </button>
            {falta.length ? (
              <span className="mut" style={{ fontSize: 12.5 }}>
                Falta: {falta.join(" · ")}
              </span>
            ) : null}
          </div>
          {error ? (
            <p style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 8, color: "#b33517" }}>{error}</p>
          ) : null}
        </>
      )}

      {abierta ? (
        <div style={{ marginTop: 14, borderTop: "1px solid var(--line)", paddingTop: 12 }}>
          <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6 }}>
            Registro firmado el {abierta.firmadaEl}. La apertura quedó anotada.
          </p>
          <div className="r-ficha" style={{ marginTop: 8 }}>
            {abierta.personas.map((p, i) => {
              const datos = ROTULO.filter(([c]) => p[c]);
              return (
                <div className="r-grupo" key={i}>
                  <div className="r-tit">
                    {p.nombre}
                    {p.acompanante ? " · acompañante" : ""}
                  </div>
                  {datos.map(([c, k]) => (
                    <div className="r-dato" key={c}>
                      <span className="r-k">{k}</span>
                      <span className="r-v">{p[c]}</span>
                    </div>
                  ))}
                  {datos.length === 0 ? <div className="r-vacio">No declaró nada en los seis campos de salud.</div> : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {Object.keys(copias.suprimidas).length ? (
        <p className="mut" style={{ fontSize: 12.5, lineHeight: 1.6, marginTop: 12 }}>
          Ya suprimidas:{" "}
          {Object.entries(copias.suprimidas)
            .map(([id, dia]) => `${nombreDe.get(id) ?? "registro"} (${dia})`)
            .join(" · ")}
          .
        </p>
      ) : null}

      {copias.aperturas.length ? (
        <div style={{ marginTop: 12 }}>
          <div className="r-tit">Aperturas de estas copias</div>
          {copias.aperturas.map((a, i) => (
            <div key={i} className="mut" style={{ fontSize: 12.5, lineHeight: 1.6 }}>
              {a.cuando} · {nombreDe.get(a.registroId) ?? "registro"} · {a.motivo} · {a.quien}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
