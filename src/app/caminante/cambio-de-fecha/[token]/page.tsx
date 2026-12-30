import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { fetchCambioPorToken, type CambioVista } from "@/lib/cancelacion/cambio-fecha-servidor";
import { responderCambio } from "@/lib/cancelacion/cambio-fecha-actions";
import {
  BOTON_CONFIRMO,
  BOTON_DEVOLUCION,
  BONIFICACION_QUE_RECIBES,
  cleanCambioToken,
  despuesDeElegir,
  PLAZOS_HACIA_LA_NUEVA,
  renglonesDelAviso,
  textoDeAceptacion,
  TITULO_ACEPTACION,
} from "@/lib/cancelacion/cambio-fecha";
import { fetchThemeForReservation } from "@/lib/operators/branding";
import PubStyles from "../../ui/pub/PubStyles";
import PubShell from "../../ui/pub/PubShell";
import WhiteLabelStyles, { wlApp, wlDoc } from "../../ui/wl/WhiteLabelStyles";
import { fetchPeticionPorToken } from "@/lib/cancelacion/peticion-servidor";
import { PeticionEscritorio, PeticionMovil, type PartesDePeticion } from "./Peticion";

// LA LIGA DE CADA PERSONA ANTE UN CAMBIO DE FECHA — /caminante/cambio-de-fecha/<token>
// (D33 de legal). Llega desde el aviso por correo o desde la liga que la casa
// manda por WhatsApp. Dice de qué fecha a cuál cambió la salida y por qué, y la
// persona elige: va en la nueva, o quiere su devolución.
//
// ⚠️ ABRIR LA LIGA NO ELIGE NADA. Cada opción es un formulario con su botón:
// los lectores de correo precargan enlaces, y una aceptación que nadie dio no
// es una aceptación. `?elijo=` sólo decide qué opción se enseña primero.
//
// Los textos son de legal (`lib/cancelacion/cambio-fecha.ts`), no de aquí.
// Se renderizan los DOS marcados y el CSS decide (design/publico-movil/PATRON.md).

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Cambio de fecha · Caminante", robots: { index: false, follow: false } };

/** `**negritas**` del texto de legal → <b>. */
function Negritas({ t }: { t: string }): ReactNode {
  return t.split("**").map((trozo, i) => (i % 2 ? <b key={i}>{trozo}</b> : <span key={i}>{trozo}</span>));
}

type Partes = {
  v: CambioVista;
  error: string | null;
  primero: "voy" | "devolucion" | null;
  wa: string | null;
};

function Formulario({ token, eleccion, children }: { token: string; eleccion: "acepta" | "devolucion"; children: ReactNode }) {
  return (
    <form action={responderCambio}>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="eleccion" value={eleccion} />
      {children}
    </form>
  );
}

const cerrado = (v: CambioVista): { titulo: string; texto: string } | null => {
  // Lo que ve después de elegir es texto de legal (§5), con las frases que ya
  // traía el aviso cuando aplican: los plazos hacia la fecha nueva y el 20 %.
  if (v.estado === "acepta") {
    const d = despuesDeElegir("acepta", v.datos.fechaNueva);
    return { titulo: d.titulo, texto: `${d.texto}${v.politicaAceptada ? ` ${PLAZOS_HACIA_LA_NUEVA}` : ""}` };
  }
  if (v.estado === "devolucion") {
    const d = despuesDeElegir("devolucion", v.datos.fechaNueva);
    return { titulo: d.titulo, texto: `${d.texto}${v.datos.conBonificacion ? ` ${BONIFICACION_QUE_RECIBES.replace(/\*\*/g, "")}` : ""}` };
  }
  if (v.estado === "superada") {
    return { titulo: "Esta liga ya no está activa", texto: "La fecha de esta salida volvió a cambiar o la salida se canceló. Revisa el correo más reciente, o escríbenos y lo resolvemos." };
  }
  if (v.estado === "cancelada") {
    return { titulo: "Tu lugar en esta salida ya está cancelado", texto: "Si crees que es un error, escríbenos y lo resolvemos." };
  }
  return null;
};

function Escritorio({ v, error, primero, wa }: Partes) {
  const r = renglonesDelAviso(v.datos);
  const fin = cerrado(v);
  const voy = (
    <div key="voy" className="mt-4 rounded-2xl border border-sand bg-white p-5">
      <p className="text-base font-semibold text-lagoon">{TITULO_ACEPTACION}</p>
      <p className="mt-2 text-sm leading-relaxed text-olive">
        <Negritas t={textoDeAceptacion(v.datos)} />
      </p>
      {v.politicaAceptada ? <p className="mt-2 text-sm text-olive">{PLAZOS_HACIA_LA_NUEVA}</p> : null}
      <Formulario token={v.token} eleccion="acepta">
        <button type="submit" className="mt-4 w-full rounded-xl bg-dune px-4 py-3 text-sm font-semibold text-white transition hover:bg-clay">
          {BOTON_CONFIRMO}
        </button>
      </Formulario>
    </div>
  );
  const devolucion = (
    <div key="devolucion" className="mt-4 rounded-2xl border border-sand bg-white p-5">
      <p className="text-sm leading-relaxed text-olive">
        <Negritas t={r.opciones[1]} />
      </p>
      <Formulario token={v.token} eleccion="devolucion">
        <button type="submit" className="mt-4 w-full rounded-xl border border-sand px-4 py-3 text-sm font-semibold text-lagoon transition hover:bg-cream">
          {BOTON_DEVOLUCION}
        </button>
      </Formulario>
    </div>
  );
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">Cambio de fecha</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-lagoon">{v.datos.experiencia}</h1>
      <p className="mt-2 text-sm text-olive">
        Antes, {v.datos.fechaAnterior} · ahora, <b>{v.datos.fechaNueva}</b>
      </p>
      {fin ? (
        <>
          <p className="mt-6 text-lg font-semibold text-lagoon">{fin.titulo}</p>
          <p className="mt-2 text-sm leading-relaxed text-olive">{fin.texto}</p>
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
            <Negritas t={r.opciones[0]} />
          </p>
          {error ? <p className="mt-4 text-sm font-semibold text-dune">{error}</p> : null}
          {primero === "devolucion" ? [devolucion, voy] : [voy, devolucion]}
          <p className="mt-4 text-xs leading-relaxed text-olive/80">
            <Negritas t={r.cierre.replace(/:$/, ".")} /> <Negritas t={r.despues[0].replace(/^También puedes contestar este correo\. /, "")} />
          </p>
        </>
      )}
      {v.estado === "superada" || v.estado === "cancelada" ? (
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

function Movil({ v, error, primero, wa }: Partes) {
  const r = renglonesDelAviso(v.datos);
  const fin = cerrado(v);
  const parrafo = { fontSize: 15, lineHeight: 1.6, color: "var(--ink-soft)" } as const;
  const voy = (
    <div key="voy" className="pub-blk">
      <span className="pub-lbl">{TITULO_ACEPTACION}</span>
      <p style={parrafo}>
        <Negritas t={textoDeAceptacion(v.datos)} />
      </p>
      {v.politicaAceptada ? <p style={{ ...parrafo, marginTop: 8 }}>{PLAZOS_HACIA_LA_NUEVA}</p> : null}
      <Formulario token={v.token} eleccion="acepta">
        <div className="pub-acts">
          <button type="submit" className="pub-cta pub-cta-orange">
            {BOTON_CONFIRMO}
          </button>
        </div>
      </Formulario>
    </div>
  );
  const devolucion = (
    <div key="devolucion" className="pub-blk">
      <span className="pub-lbl">{BOTON_DEVOLUCION}</span>
      <p style={parrafo}>
        <Negritas t={r.opciones[1]} />
      </p>
      <Formulario token={v.token} eleccion="devolucion">
        <div className="pub-acts">
          <button type="submit" className="pub-cta pub-cta-ghost">
            {BOTON_DEVOLUCION}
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
          Antes, {v.datos.fechaAnterior} · ahora, <b>{v.datos.fechaNueva}</b>
        </p>
        {fin ? (
          <div className="pub-blk" style={{ marginTop: 18 }}>
            <span className="pub-lbl">{fin.titulo}</span>
            <p style={parrafo}>{fin.texto}</p>
            {v.estado === "superada" || v.estado === "cancelada" ? (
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
                <Negritas t={r.opciones[0]} />
              </p>
            </div>
            {error ? <p style={{ fontSize: 13.5, color: "var(--orange)", fontWeight: 600, margin: "10px 0" }}>{error}</p> : null}
            {primero === "devolucion" ? [devolucion, voy] : [voy, devolucion]}
            <p style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-soft)", marginTop: 14 }}>
              <Negritas t={r.cierre.replace(/:$/, ".")} /> <Negritas t={r.despues[0].replace(/^También puedes contestar este correo\. /, "")} />
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default async function CambioDeFechaPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string; elijo?: string }>;
}) {
  const { token: raw } = await params;
  const { error, elijo } = await searchParams;
  const token = cleanCambioToken(raw);
  if (!token) notFound();
  const v = await fetchCambioPorToken(token);
  if (!v) {
    // La misma dirección sirve a la petición que hace quien reservó (D33 §12):
    // ahí la fecha todavía no cambia y la pregunta es otra.
    const pet = await fetchPeticionPorToken(token);
    if (!pet) notFound();
    const temaPet = await fetchThemeForReservation(pet.reservationId);
    const partesPet: PartesDePeticion = {
      v: pet,
      error: error ? String(error).slice(0, 300) : null,
      primero: elijo === "no-puedo" ? "no-puedo" : elijo === "voy" ? "voy" : null,
      retirar: elijo === "ya-no-puedo",
      wa: pet.contacto.whatsapp ? `https://wa.me/${pet.contacto.whatsapp.replace(/\D/g, "")}` : null,
    };
    return (
      <>
        <PubStyles />
        <WhiteLabelStyles theme={temaPet} />
        <section className={`pub-no${wlApp(temaPet)} mx-auto w-full max-w-xl px-6 py-16`}>
          <PeticionEscritorio {...partesPet} />
        </section>
        <PubShell scope={wlDoc(temaPet)}>
          <PeticionMovil {...partesPet} />
        </PubShell>
      </>
    );
  }

  const tema = await fetchThemeForReservation(v.reservationId);
  const partes: Partes = {
    v,
    error: error ? String(error).slice(0, 300) : null,
    primero: elijo === "devolucion" ? "devolucion" : elijo === "voy" ? "voy" : null,
    wa: v.contacto.whatsapp ? `https://wa.me/${v.contacto.whatsapp.replace(/\D/g, "")}` : null,
  };

  return (
    <>
      <PubStyles />
      <WhiteLabelStyles theme={tema} />
      <section className={`pub-no${wlApp(tema)} mx-auto w-full max-w-xl px-6 py-16`}>
        <Escritorio {...partes} />
      </section>
      <PubShell scope={wlDoc(tema)}>
        <Movil {...partes} />
      </PubShell>
    </>
  );
}
