// DESLINDE público y data-driven, con el MISMO diseño brandeado de los PDFs
// legales (sello + wordmark, encabezado con regla, título centrado, subtítulo
// serif itálico, caja de datos, secciones con regla y cuerpo SERIF justificado).
// Se arma solo desde las cláusulas de la experiencia + el marco legal
// (deslinde-doc.ts). Imprimible → "Descargar PDF" = window.print(). Inmersiva.
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Experience } from "@/lib/experiences/types";
import { buildDeslinde } from "@/lib/legal/deslinde-doc";
import { constanciaDe, quienOrganizaDe, textoPorHuella, vigenteDe } from "@/lib/legal/deslinde-firmado";
import { ES_UUID, type TextoDeslinde } from "@/lib/legal/deslinde-texto";
import { DOCUMENTO_COMPLETO, MARCA_OPCIONAL, NOTA_CONSTANCIA, NOTA_FIRMADO, TITULO_ACEPTACION, eleccionesDe } from "@/lib/legal/deslinde-frases";
import { getCurrentUser } from "@/lib/auth/session";
import { isCurrentUserAdmin } from "@/lib/auth/authorization";
import { fetchOperatorTheme } from "@/lib/operators/branding";
import WhiteLabelStyles, { wlDoc } from "../../ui/wl/WhiteLabelStyles";

export const dynamic = "force-dynamic";

// Sello (3 colores) + wordmark CAMINANTE — mismos paths que el deck/kit.
const G1 =
  '<g class="g1"><path d="M14.64,119.17c8.09,0,14.64-6.56,14.64-14.64s-6.56-14.64-14.64-14.64S0,96.44,0,104.52s6.56,14.64,14.64,14.64"/><path d="M102.08,31.73c8.09,0,14.64-6.56,14.64-14.64s-6.56-14.64-14.64-14.64-14.64,6.56-14.64,14.64,6.56,14.64,14.64,14.64"/><path d="M91.72,114.57L4.29,27.44C-1.43,21.73-1.43,12.46,4.29,6.74c5.72-5.72,14.99-5.72,20.71,0l87.43,87.13c5.72,5.72,5.72,14.99,0,20.71-5.72,5.72-14.99,5.72-20.71,0"/></g>';
const G2 =
  '<g class="g2"><path d="M218.65,2.3c-8.09,0-14.64,6.56-14.64,14.64s6.56,14.64,14.64,14.64,14.64-6.56,14.64-14.64-6.56-14.64-14.64-14.64"/><path d="M276.91,16.97l.22,87.33c0,8.09-6.56,14.64-14.64,14.64s-14.64-6.56-14.64-14.64l-.22-87.33c0-8.09,6.56-14.64,14.64-14.64s14.64,6.56,14.64,14.64"/><path d="M189.47,16.97l.22,87.33c0,8.09-6.56,14.64-14.64,14.64s-14.64-6.56-14.64-14.64l-.22-87.33c0-8.09,6.56-14.64,14.64-14.64s14.64,6.56,14.64,14.64"/></g>';
const G3 =
  '<g class="g3"><path d="M335.23,119.17c8.09,0,14.64-6.56,14.64-14.64s-6.56-14.64-14.64-14.64-14.64,6.56-14.64,14.64,6.56,14.64,14.64,14.64"/><path d="M422.67,31.73c8.09,0,14.64-6.56,14.64-14.64s-6.56-14.64-14.64-14.64-14.64,6.56-14.64,14.64,6.56,14.64,14.64,14.64"/><path d="M412.31,114.57l-87.43-87.13c-5.72-5.72-5.72-14.99,0-20.71,5.72-5.72,14.99-5.72,20.71,0l87.43,87.13c5.72,5.72,5.72,14.99,0,20.71-5.72,5.72-14.99,5.72-20.71,0"/></g>';
const GW =
  '<g class="gw"><path d="M532.87,98.77c-4.27,4.6-9.41,6.89-15.42,6.89-5.69,0-10.45-1.75-14.27-5.25-3.83-3.5-6.73-8.56-8.7-15.18-1.97-6.62-2.95-14.68-2.95-24.2s.98-17.77,2.95-24.45c1.97-6.67,4.87-11.76,8.7-15.26,3.83-3.5,8.58-5.25,14.27-5.25s10.42,2.11,14.52,6.32c4.1,4.21,6.97,10.36,8.61,18.46l18.05-.98c-2.3-12.58-7.08-22.37-14.36-29.37-7.27-7-16.22-10.5-26.82-10.5-9.41,0-17.37,2.49-23.87,7.47-6.51,4.98-11.46,12-14.85,21.08-3.39,9.08-5.08,19.91-5.08,32.49s1.69,23.24,5.08,32.32c3.39,9.08,8.34,16.08,14.85,21,6.51,4.92,14.46,7.38,23.87,7.38,11.26,0,20.56-3.72,27.89-11.16,7.33-7.44,11.98-17.83,13.95-31.17l-17.88-.82c-1.42,8.86-4.27,15.59-8.53,20.18"/><path d="M636.87,72.84l14.54-52.34,14.54,52.34h-29.09ZM640.25,2.62l-34.13,116.49h17.88l8.43-30.35h37.93l8.43,30.35h17.88L662.57,2.62h-22.31Z"/><polygon points="784.88 77.66 766.51 2.62 743.54 2.62 743.54 119.11 760.11 119.11 760.11 29.17 778.32 105 791.45 105 809.66 29.17 809.66 119.11 826.23 119.11 826.23 2.62 803.26 2.62 784.88 77.66"/><polygon points="873.07 18.87 900.97 18.87 900.97 102.87 873.07 102.87 873.07 119.11 945.92 119.11 945.92 102.87 918.03 102.87 918.03 18.87 945.92 18.87 945.92 2.62 873.07 2.62 873.07 18.87"/><polygon points="1051.99 94.46 1013.77 2.62 992.77 2.62 992.77 119.11 1009.67 119.11 1009.67 27.28 1047.89 119.11 1068.89 119.11 1068.89 2.62 1051.99 2.62 1051.99 94.46"/><path d="M1146.48,72.84l14.54-52.34,14.54,52.34h-29.09ZM1149.87,2.62l-34.13,116.49h17.88l8.43-30.35h37.93l8.43,30.35h17.88l-34.13-116.49h-22.31Z"/><polygon points="1312.38 94.46 1274.15 2.62 1253.15 2.62 1253.15 119.11 1270.05 119.11 1270.05 27.28 1308.28 119.11 1329.28 119.11 1329.28 2.62 1312.38 2.62 1312.38 94.46"/><polygon points="1376.12 18.87 1410.25 18.87 1410.25 119.11 1427.31 119.11 1427.31 18.87 1461.44 18.87 1461.44 2.62 1376.12 2.62 1376.12 18.87"/><polygon points="1508.28 2.62 1508.28 119.11 1581.13 119.11 1581.13 102.87 1525.51 102.87 1525.51 68.58 1577.85 68.58 1577.85 52.83 1525.51 52.83 1525.51 18.87 1579.81 18.87 1579.81 2.62 1508.28 2.62"/></g>';
const WORD = `<svg viewBox="0 0 1581.13 121.74" role="img" aria-label="Caminante">${G1}${G2}${G3}${GW}</svg>`;

async function getExp(slug: string): Promise<Experience | null> {
  const sb = createSupabaseAdminClient();
  const { data } = await sb.from("experiences").select("data").eq("slug", slug).maybeSingle();
  return (data?.data as Experience | undefined) ?? null;
}

/**
 * El operador DUEÑO de la experiencia. Es de quien se viste el documento.
 *
 * Se pregunta aparte si es la casa: `OperatorTheme` no lo trae, y sin eso el
 * encabezado diría «Opera Numan · Caminante» en los documentos de la casa, que
 * es ruido — ahí la marca del documento ES Caminante.
 */
async function temaDe(slug: string) {
  const sb = createSupabaseAdminClient();
  const { data } = await sb.from("experiences").select("id, operator_id").eq("slug", slug).maybeSingle();
  const fila = data as { id: string; operator_id: string | null } | null;
  const opId = fila?.operator_id ?? null;
  // Quién responde frente al participante (D22) sale de un solo lugar: es
  // parte del texto que se firma (`quienOrganizaDe`).
  const [tema, quien] = await Promise.all([opId ? fetchOperatorTheme(opId) : Promise.resolve(null), quienOrganizaDe(sb, opId)]);
  return { tema, esLaCasa: quien.esLaCasa, organiza: quien.organiza, experienceId: fila?.id ?? null };
}

/** «22 de diciembre de 2026», en CDMX. */
const fechaLarga = (iso: string) =>
  new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Mexico_City" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const doc = buildDeslinde(await getExp(slug));
  return { title: doc ? `Deslinde · ${doc.experiencia}` : "Deslinde" };
}

const CSS = `
.dsld{--cream:#fbfbf7;--lagoon:#3e4836;--olive:#63714f;--sand:#c9b79c;--orange:#ff5d36;--ink:#20211c;--gray:#8a8078;
  max-width:760px;margin:0 auto;padding:40px 30px 90px;background:var(--cream);color:var(--ink);
  font-family:Georgia,"Times New Roman",serif;}
.dsld .bar{position:sticky;top:0;background:#fbfbf7cc;backdrop-filter:blur(6px);padding:8px 0 12px;margin:-8px 0 4px;z-index:5;}
.dsld .dl{border:none;background:var(--lagoon);color:#fff;border-radius:999px;padding:11px 22px;font-size:14px;font-weight:600;cursor:pointer;font-family:"Geist",system-ui,sans-serif;}
.dsld .dl:hover{background:#4a5540;}
/* --- encabezado --- */
.dsld .dhead{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding-bottom:14px;border-bottom:1.5px solid #d9d2c6;}
.dsld .brand .mark{height:24px;}
.dsld .brand .mark svg{height:100%;width:auto;display:block;}
/* ── WHITE-LABEL ────────────────────────────────────────────────────────────
   Esta hoja tiene vocabulario PROPIO (--lagoon, --ink, --gray) y themeCssFor
   no lo emite: emite --olive, --charcoal, --ink-soft. Sin este puente el
   deslinde quedaba a medias —fondo y acento del operador, títulos y botón
   todavía del verde de Caminante—, que se ve peor que no vestirlo.
   Especificidad (0,3,0): gana sobre .dsld y sobre .wl-doc.wl-doc. Inerte
   cuando no hay marca, porque entonces la clase no se pone. */
.dsld.wl-doc.wl-doc{--lagoon:var(--olive);--ink:var(--charcoal);--gray:var(--ink-soft);}
/* El logo del operador, cuando lo hay. Se respeta su alto para que un logo
   apaisado no se estire. */
.dsld .brand .oplogo{height:26px;width:auto;display:block;}
/* ⚠️ «vía Caminante» NO es cortesía: este documento lo firma alguien y tiene
   que poder saber quién responde. La entidad completa sigue en la caja de
   datos; esto es el rastro visible arriba. */
.dsld .brand .via{font-family:"Geist",system-ui,sans-serif;font-size:9px;letter-spacing:.18em;text-transform:uppercase;color:var(--gray);margin-top:7px;}
.dsld .mark .g1{fill:var(--olive);}.dsld .mark .g2{fill:var(--sand);}.dsld .mark .g3{fill:var(--orange);}.dsld .mark .gw{fill:var(--ink);}
.dsld .tag{font-family:"Geist",system-ui,sans-serif;font-size:9.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--gray);margin-top:6px;}
.dsld .hmeta{font-family:"Geist",system-ui,sans-serif;font-size:9.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--gray);text-align:right;line-height:1.7;white-space:nowrap;}
/* --- título --- */
.dsld h1{text-align:center;font-family:"Geist",system-ui,sans-serif;font-size:19px;font-weight:700;letter-spacing:.01em;text-transform:uppercase;color:var(--lagoon);line-height:1.3;margin:30px 0 6px;}
.dsld .subtitle{text-align:center;font-style:italic;font-size:16px;color:var(--ink);margin-bottom:4px;}
/* --- caja de datos --- */
.dsld .infobox{background:#fff;border:1px solid #e6e0d7;border-radius:12px;padding:15px 18px;margin:22px 0 6px;font-size:13px;line-height:1.55;}
.dsld .infobox div{margin-bottom:3px;}
.dsld .infobox b{color:var(--ink);}
/* --- secciones --- */
.dsld .shead{font-family:"Geist",system-ui,sans-serif;font-size:11px;font-weight:700;letter-spacing:.11em;text-transform:uppercase;color:var(--olive);margin:30px 0 0;padding-bottom:8px;border-bottom:1px solid #e0d9cd;}
.dsld p.body{font-size:14.5px;line-height:1.72;text-align:justify;margin:14px 0 0;}
/* --- la nota de un texto guardado (D35): cuál es y de cuándo --- */
.dsld .guardado{background:#fff;border:1px solid #e6e0d7;border-left:3px solid var(--olive);border-radius:10px;padding:12px 16px;margin:18px 0 0;font-family:"Geist",system-ui,sans-serif;font-size:12.5px;line-height:1.55;color:var(--ink);}
.dsld .guardado b{display:block;font-size:11px;letter-spacing:.11em;text-transform:uppercase;color:var(--olive);margin-bottom:3px;}
.dsld .guardado a{color:var(--olive);word-break:break-all;}
.dsld .guardado code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px;color:var(--gray);word-break:break-all;}
.dsld .foot{margin-top:38px;padding-top:14px;border-top:1px solid #e0d9cd;font-size:11.5px;color:var(--gray);text-align:center;font-family:"Geist",system-ui,sans-serif;letter-spacing:.02em;}
@media print{
  .dsld{background:#fff;max-width:none;padding:0;}
  .dsld .bar{display:none;}
  .dsld .infobox{background:#fff;}
  .dsld .shead{break-after:avoid;}
  .dsld p.body{orphans:2;widows:2;}
  @page{margin:16mm 15mm;}
}
`;

export default async function DeslindePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ firma?: string }>;
}) {
  const { slug } = await params;
  const q = await searchParams;
  const [exp, quien] = await Promise.all([getExp(slug), temaDe(slug)]);

  // DOS FORMAS DE LLEGAR (D35 de legal):
  //   · sin nada      → el deslinde de HOY, el que se va a firmar;
  //   · ?firma=<id>   → el texto de UNA firma: el que guardó, o —si es
  //                     anterior a D35— la constancia de su experiencia.
  // La segunda dice cuándo firmó esa persona y qué eligió, así que sólo la
  // abre ella (o la casa). El texto en sí no lleva datos de nadie.
  let t: TextoDeslinde | null = null;
  let nota: { titulo: string; lineas: string[]; documento: { url: string; huella: string } | null } | null = null;
  if (q.firma !== undefined) {
    if (!ES_UUID.test(q.firma) || !quien.experienceId) notFound();
    const user = await getCurrentUser();
    if (!user) redirect("/caminante/perfil");
    const sb = createSupabaseAdminClient();
    const { data: regRaw } = await sb
      .from("registrations")
      .select("id, contact_id, experience_id, signed_at, image_consent, newsletter_opt_in")
      .eq("id", q.firma)
      .maybeSingle();
    const reg = regRaw as { id: string; contact_id: string; experience_id: string; signed_at: string; image_consent: boolean; newsletter_opt_in: boolean } | null;
    if (!reg || reg.experience_id !== quien.experienceId) notFound();
    const { data: dueno } = await sb.from("contacts").select("user_id").eq("id", reg.contact_id).maybeSingle();
    const esSuya = (dueno as { user_id: string | null } | null)?.user_id === user.id;
    if (!esSuya && !(await isCurrentUserAdmin())) notFound();

    // La huella se pide aparte: sin la 0098 la columna no existe.
    const { data: hRaw } = await sb.from("registrations").select("deslinde_huella").eq("id", reg.id).maybeSingle();
    const huella = (hRaw as { deslinde_huella: string | null } | null)?.deslinde_huella ?? null;
    const elecciones = eleccionesDe({ imagen: reg.image_consent, informacion: reg.newsletter_opt_in });
    if (huella) {
      const guardado = await textoPorHuella(sb, huella);
      if (!guardado) notFound();
      t = guardado.texto;
      nota = { titulo: NOTA_FIRMADO.titulo, lineas: [NOTA_FIRMADO.linea(fechaLarga(reg.signed_at), guardado.huella), ...elecciones], documento: null };
    } else {
      const c = await constanciaDe(sb, quien.experienceId);
      const guardado = c ? await textoPorHuella(sb, c.huella) : null;
      if (!c || !guardado) notFound();
      t = guardado.texto;
      nota = {
        titulo: NOTA_CONSTANCIA.titulo(fechaLarga(c.tomadaAt)),
        lineas: [NOTA_CONSTANCIA.linea, ...elecciones],
        documento: c.documentoUrl && c.documentoHuella ? { url: c.documentoUrl, huella: c.documentoHuella } : null,
      };
    }
  } else {
    t = vigenteDe(exp, quien.organiza)?.texto ?? null;
    // Una experiencia que enlaza un documento fijo no tiene documento
    // generado que enseñar: su deslinde completo ES ese archivo.
    if (t?.documento) redirect(t.documento.url);
  }
  if (!t) notFound();
  // La casa no se viste de sí misma: su marca ES la de este documento.
  const tema = quien.esLaCasa ? null : quien.tema;
  const logo = tema?.branding?.logoDarkUrl || tema?.branding?.logoUrl || null;

  return (
    <div className={`dsld${wlDoc(tema) ? ` ${wlDoc(tema)}` : ""}`}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <WhiteLabelStyles theme={tema} />
      <div className="bar">
        {/* Regla app-first: camino de vuelta visible (nunca depender del back del navegador) */}
        <a href={nota ? "/caminante/perfil" : `/caminante/experiencias/${slug}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#637154", textDecoration: "none", fontFamily: '"Geist",system-ui,sans-serif', marginRight: 4 }}>← {nota ? "Mi espacio" : "Volver"}</a>
        <button className="dl" id="dl-pdf" type="button">⬇ Descargar PDF</button>
      </div>

      <header className="dhead">
        <div className="brand">
          {/* ⚠️ EL SELLO DE CAMINANTE SE PINTA CON LAS VARIABLES DEL TEMA
              (.mark .g1{fill:var(--olive)}…), así que vestido saldría el
              wordmark CAMINANTE con los colores de otra marca — un logo ajeno
              mal pintado. Cuando la operadora tiene el suyo, va el suyo; y
              debajo, quién presta la plataforma. */}
          {logo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="oplogo" src={logo} alt={tema?.name ?? ""} />
              <div className="via">{tema?.name} · vía Caminante</div>
            </>
          ) : (
            <>
              <div className="mark" dangerouslySetInnerHTML={{ __html: WORD }} />
              <div className="tag">
                {tema ? `Opera ${tema.name}` : "Nature + Movement by Numan"}
              </div>
            </>
          )}
        </div>
        <div className="hmeta">
          Carta de responsabilidad<br />y deslinde · {t.version}
        </div>
      </header>

      {nota ? (
        <div className="guardado">
          <b>{nota.titulo}</b>
          {nota.lineas.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
          {nota.documento ? (
            // Las cuatro experiencias que enlazaban un PDF fijo: lo que la
            // persona abría era ese archivo, y la constancia guarda su huella.
            <div>
              <a href={nota.documento.url} target="_blank" rel="noopener noreferrer">{nota.documento.url}</a>
              <br />
              <code>sha-256: {nota.documento.huella}</code>
            </div>
          ) : null}
        </div>
      ) : null}

      <h1>{t.titulo}</h1>
      <div className="subtitle">{t.experiencia}{t.ubicacion ? ` · ${t.ubicacion}` : ""}</div>

      {/* Todo lo que sigue sale del MISMO objeto que se guarda con la firma
          (`textoDelDeslinde`): lo que se lee aquí y lo que se hashea no pueden
          decir cosas distintas. */}
      {t.encabezado.length ? (
        <div className="infobox">
          {t.encabezado.map((e, i) => (
            <div key={i}><b>{e.etiqueta}:</b> {e.texto}</div>
          ))}
        </div>
      ) : null}

      {t.documento ? (
        // La firma guardó las cláusulas de la pantalla y el archivo enlazado:
        // el documento completo que se enseñó fue ese archivo, no el marco
        // generado (condición de legal, D35).
        <div className="infobox">
          <div><b>{DOCUMENTO_COMPLETO}:</b> <a href={t.documento.url} target="_blank" rel="noopener noreferrer">{t.documento.url}</a></div>
          <div><b>sha-256:</b> {t.documento.huella}</div>
        </div>
      ) : null}

      <div className="shead">{t.declaraciones.titulo}</div>
      <p className="body">{t.declaraciones.intro}</p>
      {t.declaraciones.clausulas.map((c, i) => (
        // Las opcionales se marcan con las palabras de la pantalla (legal,
        // D35): sin la marca, el texto guardado no diría que la persona
        // podía negarse.
        <p className="body" key={i}>{i + 1}. {c.texto}{c.opcional ? ` ${MARCA_OPCIONAL}` : ""}</p>
      ))}

      {t.secciones.map((sec, i) => (
        <section key={i}>
          <div className="shead">{sec.titulo}</div>
          {sec.paras.map((p, j) => <p className="body" key={j}>{p}</p>)}
        </section>
      ))}

      {nota ? (
        <section>
          <div className="shead">{TITULO_ACEPTACION}</div>
          <p className="body">{t.aceptacion.casilla}</p>
          <p className="body">{t.aceptacion.firma}</p>
        </section>
      ) : null}

      {t.pie ? <div className="foot">{t.pie}</div> : null}

      <script dangerouslySetInnerHTML={{ __html: `document.getElementById('dl-pdf')?.addEventListener('click',function(){window.print();});` }} />
    </div>
  );
}
