// QUIÉN VE DATOS DE SALUD EN EL PANEL — una sola puerta (legal, D34 punto e,
// 22 dic 2026).
//
// La facultad «Operar en campo» dice desde el 26 sep: «Los rosters completos,
// con los datos médicos de quien viaja. Sólo quien opera la salida.» Pero
// nadie la comprobaba: cualquier persona del equipo de una operadora abría el
// roster de esa operadora, con alergias y padecimientos, tuviera o no la
// facultad. La pantalla se veía normal; lo que faltaba era la puerta.
//
// Ven salud:
//   · la casa;
//   · la operadora dueña de la cuenta (no es empleada de nadie);
//   · el equipo de una operadora, SÓLO con la facultad `campo`.
// El equipo de numan sin sombrero de operadora no entra a rosters.
//
// El recorte por operadora (de QUIÉN es la salida) lo hace `fetchRoster`; esto
// decide sólo si esta persona puede ver salud en absoluto.

import { alcanceActual, type Alcance } from "@/lib/auth/alcance";
import { tieneFacultad } from "@/lib/equipo/facultades";

export function alcanceVeSalud(a: Alcance | null): boolean {
  if (!a) return false;
  if (a.tipo === "casa") return true;
  if (a.tipo === "operador") return !a.equipo || tieneFacultad(a.equipo, "campo");
  return false;
}

export async function veSalud(): Promise<boolean> {
  return alcanceVeSalud(await alcanceActual());
}
