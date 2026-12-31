// EL FLYER DE UNA FECHA, EN SUS TRES SALIDAS (Luis, 31 dic 2026: «en cada
// salida privada tengo que poder obtener el pdf vertical y horizontal de esa
// salida con esa fecha»).
//
// El 30 dic la cápsula sólo ofrecía el PDF vertical. La página de impresión ya
// dibujaba las dos orientaciones con `?salida=`; lo que faltaba era la liga a
// la horizontal. Viven aquí, en un solo lugar, porque se enseñan dos veces: en
// la cápsula de cada salida por venir y en el resultado de abrir un grupo.
//
// Tres ligas y no un menú: el menú «Material» del Kit vive de clases que sólo
// existen dentro de `.kt`. Los rótulos son los del Kit, para que se llamen
// igual en los dos lados.

import { ligasDelFlyer } from "@/lib/experiences/flyer-ligas";

export default function FlyerDeFecha({ slug, salidaId }: { slug: string; salidaId: string }) {
  const l = ligasDelFlyer(slug, salidaId);
  return (
    <>
      <a href={l.vertical} target="_blank" rel="noreferrer" className="btn btn-ghost" title="El flyer de esta fecha, en vertical">
        PDF vertical
      </a>
      <a href={l.horizontal} target="_blank" rel="noreferrer" className="btn btn-ghost" title="El flyer de esta fecha, en horizontal">
        PDF horizontal
      </a>
      <a href={l.redes} target="_blank" rel="noreferrer" className="btn btn-ghost" title="El flyer de esta fecha, para redes">
        Flyer para redes
      </a>
    </>
  );
}
