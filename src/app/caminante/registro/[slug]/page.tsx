import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isCurrentUserAdmin } from "@/lib/auth/authorization";
import {
  fetchRegistrationContext,
  fetchPrefillForUser,
  fetchReservationLock,
} from "@/lib/registration/queries";
import { fetchThemeForExperience } from "@/lib/operators/branding";
import PubStyles from "../../ui/pub/PubStyles";
import PubShell from "../../ui/pub/PubShell";
import WhiteLabelStyles, { wlApp, wlDoc } from "../../ui/wl/WhiteLabelStyles";
import RegistrationForm from "./RegistrationForm";
import DeslindeMovil from "./DeslindeMovil";
import { leerClausulas } from "@/lib/legal/clausulas";
import { quienOrganizaDe, vigenteDe } from "@/lib/legal/deslinde-firmado";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function RegistroPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ reserva?: string }>;
}) {
  const { slug } = await params;
  const { reserva } = await searchParams;
  // Reserva YA pagada (self-serve) sobre la que se firma este deslinde. Validamos
  // formato UUID; la existencia/propiedad la revalida el server action.
  const reservationId =
    reserva && /^[0-9a-fA-F-]{36}$/.test(reserva) ? reserva : undefined;

  // Perfiles separados: el flujo de compra/reserva es para viajeros (caminantes).
  // Un admin no "compra" → lo mandamos a su panel. (Para probar el registro, usa una
  // cuenta de viajero distinta.) Reversible: quita este guard si quieres que el admin
  // pueda reservar también.
  if (await isCurrentUserAdmin()) {
    redirect("/caminante/admin?notice=admin_no_registro");
  }
  const ctx = await fetchRegistrationContext(slug);
  if (!ctx) notFound();

  // White-label F1: el deslinde es la pantalla donde MÁS importa que se vea del
  // operador — es el documento que el caminante firma con él, no con Caminante.
  const tema = await fetchThemeForExperience(slug);

  const { experience, slots } = ctx;
  const title = `${experience.title} ${experience.titleAccent}`.trim();
  const datesBadge = experience.datesBadge?.big
    ? `${experience.datesBadge.big} ${experience.datesBadge?.rest || ""}`.trim()
    : experience.cardPloc || "";

  // Si el deslinde viene de una reserva ya hecha, la fecha YA se eligió al reservar:
  // la fijamos y no la volvemos a preguntar.
  const lockedSlot = reservationId
    ? await fetchReservationLock(reservationId, ctx.experienceId)
    : null;

  // Estado (d): hay salidas en BD pero ninguna con lugares. Una salida sin tope
  // (seatsAvailable === null) JAMÁS está llena. Si ya reservó una salida (lockedSlot),
  // no lo bloqueamos aunque el cupo público esté lleno — su lugar ya está apartado.
  const allFull =
    !lockedSlot &&
    slots.length > 0 &&
    slots.every((s) => s.seatsAvailable !== null && s.seatsAvailable <= 0);
  if (allFull) {
    return (
      <>
        <PubStyles />
        <WhiteLabelStyles theme={tema} />
        <div className={`pub-no${wlApp(tema)} mx-auto flex w-full max-w-[560px] flex-col items-center px-4 py-16 text-center sm:px-6`}>
        <span className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.25em] text-olive">
          Registro cerrado
        </span>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-lagoon sm:text-4xl">
          Esta salida está completa
        </h1>
        <p className="mt-3 text-sm text-olive">
          {title} ya no tiene lugares disponibles. Escríbenos y te avisamos de la próxima
          ventana.
        </p>
        <a
          href={`https://wa.me/${experience.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-lagoon px-6 py-3.5 text-sm font-semibold text-cream transition hover:bg-lagoon-light"
        >
          Avísame de la próxima
        </a>
        </div>

        <PubShell scope={wlDoc(tema)}>
          <div className="pub-screen" style={{ background: "var(--panel)", minHeight: "100%" }}>
            <div className="pub-headpad"></div>
            <div className="pub-state" style={{ paddingTop: 30 }}>
              <span className="ic">✓</span>
              <h3>Esta salida está completa</h3>
              <p>
                {title} ya no tiene lugares disponibles. Escríbenos y te avisamos de la próxima
                ventana.
              </p>
              <a
                className="pub-cta pub-cta-orange"
                style={{ width: "auto", padding: "0 24px" }}
                href={`https://wa.me/${experience.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Avísame de la próxima
              </a>
            </div>
          </div>
        </PubShell>
      </>
    );
  }

  const user = await getCurrentUser();
  const prefill = user ? await fetchPrefillForUser(user.id) : null;

  // Las cláusulas y el documento salen del SERVIDOR y son los mismos para las dos
  // vistas: quien firma siempre puede leer el documento (`deslindeListo`).
  const waiverClauses = leerClausulas(experience.registration?.waiverClauses);
  // El bloque «Para tu seguro» solo aparece si ESTA experiencia lleva póliza.
  const conSeguro = experience.registration?.insurance === true;
  const waiverDocUrl =
    experience.registration?.waiverDocUrl?.trim() || `/caminante/deslinde/${slug}`;

  // LA HUELLA DE LO QUE ESTA PANTALLA ENSEÑA (D35 de legal). El mismo armador
  // que dibuja el documento da el texto de este instante; su huella viaja con
  // la firma y el servidor la compara con la del texto vigente al firmar.
  const sbAdmin = createSupabaseAdminClient();
  const { data: duena } = await sbAdmin.from("experiences").select("operator_id").eq("id", ctx.experienceId).maybeSingle();
  const { organiza } = await quienOrganizaDe(sbAdmin, (duena as { operator_id: string | null } | null)?.operator_id ?? null);
  const deslindeHuella = vigenteDe(experience, organiza)?.huella ?? null;

  // Se renderizan los DOS marcados y el CSS decide cuál se ve (corte en 700px,
  // PUB_SWAP_CSS). Ver design/publico-movil/PATRON.md.
  return (
    <>
      <PubStyles />
      <WhiteLabelStyles theme={tema} />
      <div className="pub-no">
        {/* El escritorio del deslinde lo pinta el CSS propio de RegistrationForm
            (scope `.reg-page`), que habla el vocabulario de marca — de ahí
            `wl-doc` y no `wl-app`. Va SOBRE `.reg-page`, no sobre este div:
            `.reg-page{--olive:…}` declara las variables en su propio elemento y
            una herencia desde el padre no le gana. */}
        <RegistrationForm
          scope={wlDoc(tema)}
          slug={slug}
          title={title}
          datesBadge={datesBadge}
          slots={slots}
          waiverClauses={waiverClauses}
          conSeguro={conSeguro}
          waiverDocUrl={waiverDocUrl}
          deslindeHuella={deslindeHuella}
          hasSession={!!user}
          sessionEmail={user?.email || ""}
          prefill={prefill}
          reservationId={reservationId}
          lockedSlot={lockedSlot}
        />
      </div>

      <PubShell scope={wlDoc(tema)}>
        <DeslindeMovil
          slug={slug}
          title={title}
          datesBadge={datesBadge}
          slots={slots}
          waiverClauses={waiverClauses}
          conSeguro={conSeguro}
          waiverDocUrl={waiverDocUrl}
          deslindeHuella={deslindeHuella}
          hasSession={!!user}
          sessionEmail={user?.email || ""}
          prefill={prefill}
          reservationId={reservationId}
          lockedSlot={lockedSlot}
        />
      </PubShell>
    </>
  );
}
