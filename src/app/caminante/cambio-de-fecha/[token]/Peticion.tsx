import Link from "next/link";
import type { ReactNode } from "react";
import type { PeticionVista } from "@/lib/cancelacion/peticion-servidor";
import { responderPeticion } from "@/lib/cancelacion/peticion-actions";
import { BOTON_CONFIRMO } from "@/lib/cancelacion/cambio-fecha";
import {
  BOTON_YA_NO_PUEDO,
  despuesDeResponder,
  PLAZOS_SI_CAMBIA,
  SI_YA_NO_PUEDES,
  renglonesDeLaPeticion,
  textoDeNoPuedo,
  textoDeVoy,
  TITULO_NO_PUEDO,
  TITULO_VOY,
} from "@/lib/cancelacion/peticion";

// LA LIGA DE CADA PERSONA ANTE UNA PETICIÓN DE CAMBIO DE FECHA (D33 §12).
// La misma dirección que el cambio de fecha de las otras causas
// (/caminante/cambio-de-fecha/<token>), con otra pregunta: aquí la fecha
// TODAVÍA NO cambia; se le pregunta a cada persona que pagó si puede.
//
// ⚠️ ABRIR LA LIGA NO RESPONDE NADA: cada opción es un formulario con su botón.
// Los textos son de legal (`lib/cancelacion/peticion.ts`), no de aquí.

function Negritas({ t }: { t: string }): ReactNode {
  return t.split("**").map((trozo, i) => (i % 2 ? <b key={i}>{trozo}</b> : <span key={i}>{trozo}</span>));
}

export type PartesDePeticion = {
  v: PeticionVista;
  error: string | null;
  primero: "voy" | "no-puedo" | null;
  /** Ya dijo que sí y abrió «Ya no puedo en esa fecha» (§12.8 d): se le enseña la pantalla «No puedo en esa fecha». */
  retirar: boolean;
  wa: string | null;
};

/** La liga de «Ya no puedo en esa fecha»: sólo abre la pantalla; retirar el «sí» es el formulario de ahí. */
const ligaDeRetiro = (token: string) => `/caminante/cambio-de-fecha/${token}?elijo=ya-no-puedo`;

function Formulario({ token, respuesta, children }: { token: string; respuesta: "acepta" | "no-puedo"; children: ReactNode }) {
  return (
    <form action={responderPeticion}>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="respuesta" value={respuesta} />
      {children}
    </form>
  );
}

const cerrado = (v: PeticionVista, retirar: boolean): { titulo: string; texto: string } | null => {
  if (v.estado === "acepta" && retirar) return null;
  if (v.estado === "acepta" || v.estado === "no-puedo") return despuesDeResponder(v.estado, v.datos.fechaAnterior);
  if (v.estado === "cerrada") {
    return {
      titulo: "Esta liga ya no está activa",
      texto:
        v.cierre === "confirmada"
          ? "El cambio de fecha ya se resolvió. Revisa el correo más reciente, o escríbenos y lo vemos."
          : "La fecha de esta salida no cambió: se queda como estaba. Si tienes dudas, escríbenos.",
    };
  }
  if (v.estado === "cancelada") return { titulo: "Tu lugar en esta salida ya está cancelado", texto: "Si crees que es un error, escríbenos y lo resolvemos." };
  return null;
};

const conContacto = (v: PeticionVista) => v.estado === "cerrada" || v.estado === "cancelada";

export function PeticionEscritorio({ v, error, primero, retirar, wa }: PartesDePeticion) {
  const r = renglonesDeLaPeticion(v.datos);
  const fin = cerrado(v, retirar);
  const voy = (
    <div key="voy" className="mt-4 rounded-2xl border border-sand bg-white p-5">
      <p className="text-base font-semibold text-lagoon">{TITULO_VOY}</p>
      <p className="mt-2 text-sm leading-relaxed text-olive">
        <Negritas t={textoDeVoy(v.datos)} />
      </p>
      {v.politicaAceptada ? <p className="mt-2 text-sm text-olive">{PLAZOS_SI_CAMBIA}</p> : null}
      <Formulario token={v.token} respuesta="acepta">
        <button type="submit" className="mt-4 w-full rounded-xl bg-dune px-4 py-3 text-sm font-semibold text-white transition hover:bg-clay">
          {BOTON_CONFIRMO}
        </button>
      </Formulario>
    </div>
  );
  const noPuedo = (
    <div key="no-puedo" className="mt-4 rounded-2xl border border-sand bg-white p-5">
      <p className="text-base font-semibold text-lagoon">{TITULO_NO_PUEDO}</p>
      <p className="mt-2 text-sm leading-relaxed text-olive">
        <Negritas t={textoDeNoPuedo(v.datos)} />
      </p>
      <Formulario token={v.token} respuesta="no-puedo">
        <button type="submit" className="mt-4 w-full rounded-xl border border-sand px-4 py-3 text-sm font-semibold text-lagoon transition hover:bg-cream">
          {BOTON_CONFIRMO}
        </button>
      </Formulario>
    </div>
  );
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">Cambio de fecha</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-lagoon">{v.datos.experiencia}</h1>
      <p className="mt-2 text-sm text-olive">
        Tu fecha, <b>{v.datos.fechaAnterior}</b> · la que piden, {v.datos.fechaNueva}
      </p>
      {fin ? (
        <>
          <p className="mt-6 text-lg font-semibold text-lagoon">{fin.titulo}</p>
          <p className="mt-2 text-sm leading-relaxed text-olive">{fin.texto}</p>
          {v.estado === "acepta" ? (
            <p className="mt-4 text-sm leading-relaxed text-olive">
              {SI_YA_NO_PUEDES}{" "}
              <Link href={ligaDeRetiro(v.token)} className="font-semibold text-forest underline">
                {BOTON_YA_NO_PUEDO}
              </Link>
            </p>
          ) : null}
        </>
      ) : v.estado === "acepta" ? (
        <>
          {error ? <p className="mt-4 text-sm font-semibold text-dune">{error}</p> : null}
          {noPuedo}
        </>
      ) : (
        <>
          {r.antes.map((t, i) => (
            <p key={i} className={`${i === 0 ? "mt-6" : "mt-3"} text-sm leading-relaxed text-olive`}>
              {i === 0 && v.pila ? `Hola, ${v.pila}. ` : ""}
              <Negritas t={t} />
            </p>
          ))}
          <p className="mt-3 text-sm leading-relaxed text-olive">
            <Negritas t={r.cierre} />
          </p>
          {error ? <p className="mt-4 text-sm font-semibold text-dune">{error}</p> : null}
          {primero === "no-puedo" ? [noPuedo, voy] : [voy, noPuedo]}
          <ul className="mt-4 list-disc pl-5 text-xs leading-relaxed text-olive/80">
            {r.opciones.map((o, i) => (
              <li key={i} className="mt-1">
                <Negritas t={o} />
              </li>
            ))}
          </ul>
        </>
      )}
      {conContacto(v) ? (
        <div className="mt-6 flex flex-col gap-3">
          {wa ? (
            <a href={wa} target="_blank" rel="noopener" className="w-full rounded-xl bg-lagoon px-4 py-3 text-center text-sm font-semibold text-cream">
              Escribir por WhatsApp
            </a>
          ) : null}
          {v.contacto.email ? (
            <a href={`mailto:${v.contacto.email}`} className="w-full rounded-xl border border-sand px-4 py-3 text-center text-sm font-semibold text-lagoon">
              {v.contacto.email}
            </a>
          ) : null}
        </div>
      ) : null}
      <p className="mt-8 text-center">
        <Link href="/caminante" className="text-sm font-semibold text-forest underline">
          Volver a Caminante
        </Link>
      </p>
    </>
  );
}

export function PeticionMovil({ v, error, primero, retirar, wa }: PartesDePeticion) {
  const r = renglonesDeLaPeticion(v.datos);
  const fin = cerrado(v, retirar);
  const parrafo = { fontSize: 15, lineHeight: 1.6, color: "var(--ink-soft)" } as const;
  const voy = (
    <div key="voy" className="pub-blk">
      <span className="pub-lbl">{TITULO_VOY}</span>
      <p style={parrafo}>
        <Negritas t={textoDeVoy(v.datos)} />
      </p>
      {v.politicaAceptada ? <p style={{ ...parrafo, marginTop: 8 }}>{PLAZOS_SI_CAMBIA}</p> : null}
      <Formulario token={v.token} respuesta="acepta">
        <div className="pub-acts">
          <button type="submit" className="pub-cta pub-cta-orange">
            {BOTON_CONFIRMO}
          </button>
        </div>
      </Formulario>
    </div>
  );
  const noPuedo = (
    <div key="no-puedo" className="pub-blk">
      <span className="pub-lbl">{TITULO_NO_PUEDO}</span>
      <p style={parrafo}>
        <Negritas t={textoDeNoPuedo(v.datos)} />
      </p>
      <Formulario token={v.token} respuesta="no-puedo">
        <div className="pub-acts">
          <button type="submit" className="pub-cta pub-cta-ghost">
            {BOTON_CONFIRMO}
          </button>
        </div>
      </Formulario>
    </div>
  );
  return (
    <div className="pub-screen" style={{ background: "var(--panel)", minHeight: "100%" }}>
      <div className="pub-headpad"></div>
      <div className="pub-book" style={{ paddingTop: 18, paddingBottom: 40 }}>
        <span className="pub-eyebrow">Cambio de fecha</span>
        <h2 className="pub-display" style={{ fontSize: 28, marginTop: 6 }}>{v.datos.experiencia}</h2>
        <p style={{ fontSize: 14, color: "var(--ink-soft)", marginTop: 4 }}>
          Tu fecha, <b>{v.datos.fechaAnterior}</b> · la que piden, {v.datos.fechaNueva}
        </p>
        {fin ? (
          <div className="pub-blk" style={{ marginTop: 18 }}>
            <span className="pub-lbl">{fin.titulo}</span>
            <p style={parrafo}>{fin.texto}</p>
            {v.estado === "acepta" ? (
              <>
                <p style={{ ...parrafo, marginTop: 10 }}>{SI_YA_NO_PUEDES}</p>
                <div className="pub-acts">
                  <Link className="pub-cta pub-cta-ghost" href={ligaDeRetiro(v.token)}>
                    {BOTON_YA_NO_PUEDO}
                  </Link>
                </div>
              </>
            ) : null}
            {conContacto(v) ? (
              <div className="pub-acts">
                {wa ? (
                  <a className="pub-cta pub-cta-orange" href={wa} target="_blank" rel="noopener">
                    Escribir por WhatsApp
                  </a>
                ) : null}
                {v.contacto.email ? (
                  <a className="pub-cta pub-cta-ghost" href={`mailto:${v.contacto.email}`}>
                    Escribir un correo
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : v.estado === "acepta" ? (
          <>
            {error ? <p style={{ fontSize: 13.5, color: "var(--orange)", fontWeight: 600, margin: "10px 0" }}>{error}</p> : null}
            {noPuedo}
          </>
        ) : (
          <>
            <div className="pub-blk" style={{ marginTop: 18 }}>
              <span className="pub-lbl">{v.pila ? `Hola, ${v.pila}` : "Tu salida"}</span>
              {r.antes.map((t, i) => (
                <p key={i} style={{ ...parrafo, marginTop: i ? 10 : 0 }}>
                  <Negritas t={t} />
                </p>
              ))}
              <p style={{ ...parrafo, marginTop: 10 }}>
                <Negritas t={r.cierre} />
              </p>
            </div>
            {error ? <p style={{ fontSize: 13.5, color: "var(--orange)", fontWeight: 600, margin: "10px 0" }}>{error}</p> : null}
            {primero === "no-puedo" ? [noPuedo, voy] : [voy, noPuedo]}
            <ul style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-soft)", marginTop: 14, paddingLeft: 18 }}>
              {r.opciones.map((o, i) => (
                <li key={i} style={{ marginTop: 4 }}>
                  <Negritas t={o} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
