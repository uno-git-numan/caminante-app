import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BOTON_CONFIRMO, CANALES_A_MANO, CAUSAS_CAMBIO } from "@/lib/cancelacion/cambio-fecha";
import {
  ASUNTO_ACUSE,
  ASUNTO_CONFIRMADO,
  ASUNTO_PETICION,
  ASUNTO_PETICION_RECORDATORIO,
  ASUNTO_SE_QUEDA,
  ASUNTO_SIN_TI,
  BOTON_NO_PUEDO,
  BOTON_VOY,
  CANALES_PETICION,
  CAUSA_PETICION,
  cuentaDeLaPeticion,
  despuesDeResponder,
  faltaParaLaPeticion,
  motivoDeLaPeticion,
  opcionesDeLaCasa,
  PLAZOS_SI_CAMBIA,
  porQueSale,
  quienPidio,
  RECIBIMOS_NO_PUEDES,
  RECIBIMOS_PUEDES,
  renglonesDeLaPeticion,
  siAlguienNoPuede,
  textoDeAcuse,
  textoDeConfirmado,
  textoDeLaPeticion,
  textoDeNoPuedo,
  textoDeSeQueda,
  textoDeSinTi,
  textoDeVoy,
  TITULO_NO_PUEDO,
  TITULO_VOY,
  type DatosDeLaPeticion,
} from "@/lib/cancelacion/peticion";

// D33 §12 · el cambio de fecha que pide quien reservó.

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
// El documento de legal, sin las marcas de cita y con los espacios aplanados.
const legal = leer("design/legal/CAMBIO-DE-FECHA-2026-12-22.md").replace(/^> ?/gm, "").replace(/\s+/g, " ");

const marcadores: DatosDeLaPeticion = {
  experiencia: "{experiencia}",
  fechaAnterior: "{fecha_anterior}",
  fechaNueva: "{fecha_nueva}",
  fechaLimite: "{fecha_limite}",
  quienPidio: "{quien_pidio}",
  privada: true,
};

describe("los textos son los de legal, letra por letra (§12.7)", () => {
  it("el aviso: cada renglón está en el documento", () => {
    const r = renglonesDeLaPeticion(marcadores);
    for (const t of [...r.antes, r.cierre, r.despues]) expect(legal, t).toContain(t);
    expect(legal).toContain(`- ${r.opciones[0]}`);
    expect(r.opciones[1]).toBe(`**Si alguien no puede,** ${siAlguienNoPuede(true)}`);
    expect(legal).toContain("- **Si alguien no puede,** {si_alguien_no_puede}");
    expect(legal).toContain(`«${siAlguienNoPuede(true)}»`);
    expect(legal).toContain(`«${siAlguienNoPuede(false)}»`);
    expect(renglonesDeLaPeticion({ ...marcadores, privada: false }).opciones[1]).toBe(`**Si alguien no puede,** ${siAlguienNoPuede(false)}`);
  });

  it("asuntos y botones", () => {
    expect(legal).toContain(`**Asunto:** ${ASUNTO_PETICION("{experiencia}")}`);
    expect(legal).toContain(`«${ASUNTO_PETICION_RECORDATORIO("{experiencia}")}»`);
    expect(legal).toContain(`[${BOTON_VOY}] · [${BOTON_NO_PUEDO}]`);
    expect(legal).toContain(`**Asunto:** ${ASUNTO_ACUSE("{experiencia}")}`);
    expect(legal).toContain(`**Asunto:** ${ASUNTO_CONFIRMADO("{experiencia}", "{fecha_nueva}")}`);
    expect(legal).toContain(`**Asunto:** ${ASUNTO_SE_QUEDA("{experiencia}")}`);
    expect(legal).toContain(`**Asunto:** ${ASUNTO_SIN_TI("{experiencia}")}`);
  });

  it("quién lo pidió: el anfitrión con nombre, otra persona del grupo, o sin nombre en salida pública", () => {
    expect(quienPidio({ privada: true, anfitrion: "{anfitrion}" })).toBe("**{anfitrion}**, quien organiza tu grupo,");
    expect(legal).toContain(`«${quienPidio({ privada: true, anfitrion: "{anfitrion}" })}»`);
    expect(legal).toContain(`«${quienPidio({ privada: true, anfitrion: null })}»`);
    expect(legal).toContain(`«${quienPidio({ privada: false, anfitrion: null })}»`);
    // En salida pública no va el nombre aunque se conozca.
    expect(quienPidio({ privada: false, anfitrion: "Nombre" })).not.toContain("Nombre");
  });

  it("las dos pantallas", () => {
    expect(legal).toContain(`**${TITULO_VOY}** ${textoDeVoy(marcadores)} [${BOTON_CONFIRMO}]`);
    expect(legal).toContain(`«${PLAZOS_SI_CAMBIA}»`);
    expect(legal).toContain(`**${TITULO_NO_PUEDO}** ${textoDeNoPuedo({ ...marcadores, privada: true })} [${BOTON_CONFIRMO}]`);
    expect(legal).toContain(`**${TITULO_NO_PUEDO}** ${textoDeNoPuedo({ ...marcadores, privada: false })} [${BOTON_CONFIRMO}]`);
  });

  it("después de responder", () => {
    expect(legal).toContain(RECIBIMOS_PUEDES("{fecha_anterior}"));
    expect(legal).toContain(RECIBIMOS_NO_PUEDES("{fecha_anterior}"));
    const d = despuesDeResponder("acepta", "22 y 23 de enero de 2027");
    expect(d.titulo).toBe("Recibimos tu respuesta: puedes en la nueva fecha");
    expect(d.texto).toBe("Tu reserva sigue en el 22 y 23 de enero de 2027 hasta que te confirmemos el cambio.");
    expect(despuesDeResponder("no-puedo", "X").texto).toBe("Tu reserva sigue en el X. Te avisamos qué se decide.");
  });

  it("los correos de resultado", () => {
    expect(legal).toContain(textoDeAcuse(marcadores));
    expect(legal).toContain(textoDeConfirmado(marcadores));
    expect(legal).toContain(textoDeSeQueda(marcadores));
    expect(legal).toContain(textoDeSinTi({ ...marcadores, caso: "no-puedo" }).replace(porQueSale("no-puedo"), "{por_que_sale}"));
    expect(legal).toContain(`«${porQueSale("no-puedo")}»`);
    expect(legal).toContain(`«${porQueSale("sin-respuesta")}»`);
  });

  it("el texto que se guarda y se huella no lleva negritas y deja el nombre sin sustituir", () => {
    const t = textoDeLaPeticion(marcadores);
    expect(t).not.toContain("**");
    expect(t).toContain("Hola, {nombre}:");
    expect(t).toContain(`[${BOTON_VOY}] · [${BOTON_NO_PUEDO}]`);
    expect(t.startsWith(ASUNTO_PETICION("{experiencia}"))).toBe(true);
  });

  it("el motivo del cambio confirmado es que lo pidió esa persona: no hay texto libre", () => {
    expect(motivoDeLaPeticion("**Ana**, quien organiza tu grupo,")).toBe("Ana, quien organiza tu grupo, nos pidió cambiar la fecha.");
    expect(motivoDeLaPeticion("Una persona de tu grupo")).toBe("Una persona de tu grupo nos pidió cambiar la fecha.");
  });
});

describe("las cuentas de la casa (§12.4)", () => {
  const r = (id: string, respuesta: "acepta" | "no-puedo" | null, pagado: number) => ({ reservationId: id, respuesta, pagado });

  it("todas aceptan: se confirma sin dinero de por medio", () => {
    const c = cuentaDeLaPeticion([r("a", "acepta", 5000), r("b", "acepta", 5000)]);
    expect(c.todasAceptan).toBe(true);
    expect(opcionesDeLaCasa(c, true)).toEqual({ confirmar: true, cambiarSinEllas: false, porQueNo: null });
  });

  it("sin reservas no hay nada que confirmar", () => {
    expect(cuentaDeLaPeticion([]).todasAceptan).toBe(false);
  });

  it("cambiar sin esas personas: 100 % a quien no puede y a quien no respondió; 20 % sólo a quien no respondió", () => {
    const c = cuentaDeLaPeticion([r("a", "acepta", 5000), r("b", "no-puedo", 4000), r("c", null, 3000), r("d", null, 1000.5)]);
    expect(c).toMatchObject({ aceptan: 1, noPueden: 1, sinRespuesta: 2, todasAceptan: false });
    expect(c.sinEllas.devoluciones).toBe(8000.5);
    expect(c.sinEllas.bonificaciones).toBe(800.1); // 20 % de 3000 + 20 % de 1000.50
    expect(opcionesDeLaCasa(c, true)).toEqual({ confirmar: false, cambiarSinEllas: true, porQueNo: null });
  });

  it("salida pública: sólo por unanimidad", () => {
    const c = cuentaDeLaPeticion([r("a", "acepta", 5000), r("b", null, 4000)]);
    const o = opcionesDeLaCasa(c, false);
    expect(o.confirmar).toBe(false);
    expect(o.cambiarSinEllas).toBe(false);
    expect(o.porQueNo).toContain("falta 1");
  });

  it("si nadie aceptó no hay grupo que cambie", () => {
    const o = opcionesDeLaCasa(cuentaDeLaPeticion([r("a", "no-puedo", 5000), r("b", null, 4000)]), true);
    expect(o.cambiarSinEllas).toBe(false);
    expect(o.porQueNo).toBe("Nadie ha aceptado la fecha nueva.");
  });
});

describe("registrar la petición: lo que falta se dice", () => {
  const base = { inicio: "2027-01-15", fin: "2027-01-16", inicioActual: "2027-01-22", finActual: "2027-01-23", etiqueta: "Ene 15–16", pidio: "r1", peticionEl: "2026-12-29", hayPrueba: true, hoy: "2026-12-30" };

  it("completa: nada falta (y la fecha nueva puede ser ANTERIOR a la que tenía)", () => {
    expect(faltaParaLaPeticion(base)).toEqual([]);
  });

  it("vacía: fecha, quién, día y archivo", () => {
    expect(faltaParaLaPeticion({ ...base, inicio: "", fin: null, etiqueta: "", pidio: "", peticionEl: "", hayPrueba: false })).toEqual([
      "la fecha que pidió",
      "quién lo pidió (una de las reservas pagadas)",
      "el día en que lo pidió",
      "la captura o el correo donde lo pide por escrito",
    ]);
  });

  it("la misma fecha, una fecha pasada, un fin anterior o una petición futura no pasan", () => {
    expect(faltaParaLaPeticion({ ...base, inicio: "2027-01-22", fin: "2027-01-23" })).toEqual(["una fecha distinta de la que ya tiene"]);
    expect(faltaParaLaPeticion({ ...base, inicio: "2026-12-30", fin: null })).toEqual(["una fecha nueva posterior a hoy"]);
    expect(faltaParaLaPeticion({ ...base, fin: "2027-01-14" })).toEqual(["un fin que no sea anterior al inicio"]);
    expect(faltaParaLaPeticion({ ...base, peticionEl: "2026-12-31" })).toEqual(["un día de la petición que no sea futuro"]);
  });
});

describe("la migración 0099 y el código dicen lo mismo", () => {
  const sql = leer("supabase/migrations/0099_peticion_de_cambio.sql");
  const lista = (re: RegExp) => [...(sql.match(re)?.[1] ?? "").matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();

  it("las cuatro causas, con la nueva", () => {
    expect(lista(/check \(causa in \(([^)]*)\)/)).toEqual(Object.keys(CAUSAS_CAMBIO).sort());
    expect(Object.keys(CAUSAS_CAMBIO)).toContain(CAUSA_PETICION);
  });

  it("los canales de la petición (sólo escritos), las respuestas y sus canales", () => {
    expect(lista(/peticion_canal in \(([^)]*)\)/)).toEqual(Object.keys(CANALES_PETICION).sort());
    expect(Object.keys(CANALES_PETICION)).not.toContain("telefono");
    expect(lista(/respuesta in \(([^)]*)\)/)).toEqual(["acepta", "no-puedo"]);
    expect(lista(/canal\s+text not null check \(canal in \(([^)]*)\)/)).toEqual(["liga", ...Object.keys(CANALES_A_MANO)].sort());
  });

  it("registrar la petición no toca la fecha de la salida; confirmar la mueve por la función de siempre", () => {
    const registrar = sql.slice(sql.indexOf("function public.registrar_peticion_cambio"), sql.indexOf("function public.confirmar_peticion_cambio"));
    expect(registrar).not.toMatch(/update public\.experience_slots/);
    expect(registrar).not.toContain("reprogramar_salida");
    const confirmar = sql.slice(sql.indexOf("function public.confirmar_peticion_cambio"), sql.indexOf("function public.cerrar_peticion_sin_cambio"));
    expect(confirmar).toContain("public.reprogramar_salida(");
    expect(confirmar).toContain("'peticion-cliente'");
    // El 20 % sólo a quien NO respondió.
    expect(confirmar).toMatch(/'con_bonificacion', not exists \(select 1 from public\.peticion_respuestas/);
  });

  it("todo candado con comparación lleva su columna NOT NULL (un CHECK deja pasar NULL)", () => {
    for (const col of ["a_etiqueta", "peticion_canal", "peticion_prueba_path", "aviso_huella", "estado", "respuesta", "canal", "token", "privada"]) {
      expect(sql, col).toMatch(new RegExp(`\\n\\s+${col}\\s+(text|boolean)\\s+not null`));
    }
  });
});

describe("la pantalla: un botón apagado dice qué le falta", () => {
  const panel = leer("src/app/caminante/admin/salidas/Peticion.tsx");
  it("registrar: la misma lista apaga el botón y se enseña", () => {
    expect(panel).toContain("const listo = faltan.length === 0;");
    expect(panel).toContain("disabled={!listo || ocupado}");
    expect(panel).toContain("{fraseDeFalta(faltan)}");
  });
  it("confirmar sólo con todas en «sí», y el costo de cambiar sin alguien se enseña antes", () => {
    expect(panel).toContain("disabled={!c.todasAceptan || !!ocupado}");
    expect(panel).toContain("formatMXN(c.sinEllas.devoluciones)");
    expect(panel).toContain("formatMXN(c.sinEllas.bonificaciones)");
  });
  it("la liga de la persona responde sólo por formulario", () => {
    const liga = leer("src/app/caminante/cambio-de-fecha/[token]/Peticion.tsx");
    expect(liga).toContain("<form action={responderPeticion}>");
    expect(liga).not.toMatch(/registrarRespuestaDePeticion\(/);
  });
});
