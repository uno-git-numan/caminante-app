// LAS DIRECCIONES DEL FLYER DE UNA SALIDA (puro; Luis, 31 dic 2026: «en cada
// salida privada tengo que poder obtener el pdf vertical y horizontal de esa
// salida con esa fecha»).
//
// Con `?salida=` las páginas del flyer enseñan sólo esa fecha y, si la salida
// es privada, el botón del cierre lleva a la liga del grupo
// (`flyer-de-salida.ts`). Aquí sólo se arman las tres direcciones, para que la
// cápsula de la salida y el resultado de abrir un grupo ofrezcan las mismas.

export type LigasDelFlyer = { vertical: string; horizontal: string; redes: string };

export function ligasDelFlyer(slug: string, salidaId: string): LigasDelFlyer {
  const s = encodeURIComponent(slug);
  const id = encodeURIComponent(salidaId);
  return {
    vertical: `/caminante/admin/print/${s}?o=v&salida=${id}`,
    horizontal: `/caminante/admin/print/${s}?o=h&salida=${id}`,
    redes: `/caminante/admin/social/${s}?salida=${id}`,
  };
}
