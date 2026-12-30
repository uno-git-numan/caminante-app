import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ASUNTO_AVISO,
  ASUNTO_RECORDATORIO,
  BOTON_CONFIRMO,
  BOTON_DEVOLUCION,
  BOTON_VOY,
  CANALES_A_MANO,
  CANALES_ESCRITOS,
  CANALES_AVISO,
  CAUSAS_CAMBIO,
  cleanCambioToken,
  debeBonificacion,
  despuesDeElegir,
  devolucionVencida,
  etiquetaCorta,
  fechaDeSalida,
  MOTIVO_REGLA_CAMBIO,
  notaDeSustitucion,
  PLAZOS_HACIA_LA_NUEVA,
  plazoDeRespuesta,
  RECIBIMOS_DEVOLUCION,
  RECIBIMOS_VOY,
  porQueNoSeReprograma,
  renglonesDelAviso,
  rutaDePruebaValida,
  textoDeAceptacion,
  textoDelAviso,
  TITULO_ACEPTACION,
  type DatosDelAviso,
} from "@/lib/cancelacion/cambio-fecha";
import { proponerReembolso } from "@/lib/cancelacion/politica";

// D33 · cambio de fecha de una salida con reservas pagadas.

// El documento de legal, sin las marcas de cita y con los espacios aplanados.
const legal = readFileSync("design/legal/CAMBIO-DE-FECHA-2026-12-22.md", "utf8")
  .replace(/^> ?/gm, "")
  .replace(/\s+/g, " ");

// Con los marcadores del documento en lugar de datos: lo que sale tiene que ser
// letra por letra lo que legal escribió.
const marcadores: DatosDelAviso = {
  experiencia: "{experiencia}",
  fechaAnterior: "{fecha_anterior}",
  fechaNueva: "{fecha_nueva}",
  motivo: "{motivo}",
  fechaLimite: "{fecha_limite}",
  conBonificacion: false,
  encuestaEnviada: false,
  avisadoEl: null,
};

describe("los textos son los de legal, letra por letra", () => {
  it("el aviso base: cada renglón está en el documento", () => {
    const r = renglonesDelAviso(marcadores);
    for (const t of [...r.antes, ...r.opciones.map((o) => `- ${o}`), r.cierre, ...r.despues]) {
      expect(legal, t).toContain(t);
    }
    expect(r.despues).toHaveLength(1);
  });

  it("asuntos y botones", () => {
    expect(legal).toContain(`**Asunto:** ${ASUNTO_AVISO("{experiencia}")}`);
    expect(legal).toContain(`«${ASUNTO_RECORDATORIO("{experiencia}")}»`);
    expect(legal).toContain(`[${BOTON_VOY}] · [${BOTON_DEVOLUCION}]`);
  });

  it("causa atribuible: la bonificación va al final de «Pedir tu devolución»", () => {
    const sin = renglonesDelAviso(marcadores).opciones[1];
    const con = renglonesDelAviso({ ...marcadores, conBonificacion: true }).opciones[1];
    expect(con.startsWith(`${sin} `)).toBe(true);
    const frase = con.slice(sin.length + 1);
    expect(legal).toContain(`«${frase}»`);
    expect(frase).toContain("bonificación del 20 %");
    // Sólo cambia ese renglón.
    expect(renglonesDelAviso({ ...marcadores, conBonificacion: true }).antes).toEqual(renglonesDelAviso(marcadores).antes);
  });

  it("si ya se mandó la encuesta, se dice que fue un error", () => {
    const r = renglonesDelAviso({ ...marcadores, encuestaEnviada: true });
    expect(r.despues).toHaveLength(2);
    expect(legal).toContain(`«${r.despues[1]}»`);
  });

  it("si ya se avisó por fuera, cambia sólo la primera frase", () => {
    const base = renglonesDelAviso(marcadores).antes[0];
    const antes = renglonesDelAviso({ ...marcadores, avisadoEl: "{fecha_aviso}" }).antes[0];
    const frase = "Como te avisamos el {fecha_aviso}, la salida de **{experiencia}** que reservaste para el {fecha_anterior} cambió de fecha.";
    expect(legal).toContain(`«${frase}»`);
    expect(antes.startsWith(frase)).toBe(true);
    // Lo que sigue a la primera frase es idéntico.
    expect(antes.slice(frase.length)).toBe(base.slice(base.indexOf(" La nueva fecha")));
  });

  it("la pantalla de aceptación", () => {
    expect(legal).toContain(`**${TITULO_ACEPTACION}**`);
    expect(legal).toContain(textoDeAceptacion(marcadores));
    expect(legal).toContain(`[${BOTON_CONFIRMO}]`);
    expect(legal).toContain(PLAZOS_HACIA_LA_NUEVA);
  });

  it("el motivo de la regla en el libro de devoluciones", () => {
    expect(legal).toContain(`«${MOTIVO_REGLA_CAMBIO}»`);
  });

  it("el texto que se guarda y se huella no lleva negritas y deja el nombre sin sustituir", () => {
    const t = textoDelAviso({ ...marcadores, conBonificacion: true, encuestaEnviada: true });
    expect(t).not.toContain("**");
    expect(t).toContain("Hola, {nombre}:");
    expect(t.startsWith(ASUNTO_AVISO("{experiencia}"))).toBe(true);
    expect(t).toContain("bonificación del 20 %");
    // Con y sin bonificación son textos distintos: cada reserva guarda la huella del suyo.
    expect(t).not.toBe(textoDelAviso({ ...marcadores, encuestaEnviada: true }));
  });
});

describe("la fecha de una salida, en palabras", () => {
  it("un día, dos días seguidos, varios días, dos meses, dos años", () => {
    expect(fechaDeSalida("2026-11-28", null)).toBe("28 de noviembre de 2026");
    expect(fechaDeSalida("2026-11-28", "2026-11-28")).toBe("28 de noviembre de 2026");
    expect(fechaDeSalida("2026-11-28", "2026-11-29")).toBe("28 y 29 de noviembre de 2026");
    expect(fechaDeSalida("2026-10-08", "2026-10-11")).toBe("8 al 11 de octubre de 2026");
    expect(fechaDeSalida("2026-11-30", "2026-12-02")).toBe("30 de noviembre al 2 de diciembre de 2026");
    expect(fechaDeSalida("2026-12-30", "2027-01-02")).toBe("30 de diciembre de 2026 al 2 de enero de 2027");
  });
});

describe("después de elegir y cambiar de opinión (legal, §5 y §7)", () => {
  it("lo que ve la persona es el texto de legal", () => {
    expect(legal).toContain(RECIBIMOS_VOY("{fecha_nueva}"));
    expect(legal).toContain(RECIBIMOS_DEVOLUCION);
    expect(despuesDeElegir("acepta", "23 y 24 de enero de 2027")).toEqual({
      titulo: "Recibimos tu respuesta: vas en la nueva fecha",
      texto: "Te esperamos el 23 y 24 de enero de 2027.",
    });
    const d = despuesDeElegir("devolucion", "x");
    expect(d.titulo).toBe("Recibimos tu respuesta: prefieres tu devolución");
    expect(d.texto.startsWith("Sale a más tardar el siguiente día hábil")).toBe(true);
  });

  it("la casa confirma la devolución a más tardar el día hábil siguiente", () => {
    // Martes 22 dic 2026 → vence al terminar el miércoles 23.
    expect(devolucionVencida("2026-12-22", "2026-12-22")).toBe(false);
    expect(devolucionVencida("2026-12-22", "2026-12-23")).toBe(false);
    expect(devolucionVencida("2026-12-22", "2026-12-24")).toBe(true);
    // Jueves 24: el 25 es descanso obligatorio y luego viene el fin de semana → lunes 28.
    expect(devolucionVencida("2026-12-24", "2026-12-28")).toBe(false);
    expect(devolucionVencida("2026-12-24", "2026-12-29")).toBe(true);
  });

  it("el «sí voy» que sustituye es por escrito: sin teléfono, y la base dice lo mismo", () => {
    expect(Object.keys(CANALES_ESCRITOS).sort()).toEqual(["correo", "otro", "whatsapp"]);
    const sql = readFileSync("supabase/migrations/0096_cambio_de_fecha_sustitucion.sql", "utf8");
    const enBase = /canal text not null check \(canal in \(([^)]+)\)\)/.exec(sql)![1].split(",").map((x) => x.trim().replace(/'/g, "")).sort();
    expect(enBase).toEqual(Object.keys(CANALES_ESCRITOS).sort());
    // Sólo un sentido: de la devolución a la aceptación.
    expect(sql).toContain("check (respuesta = 'acepta')");
    expect(sql).toContain("estado in ('por-pagar', 'pagada', 'cancelada')");
  });

  it("la nota dice el día, el canal y lo que cambió", () => {
    const n = notaDeSustitucion("2026-12-28", "whatsapp", "  Lo confirmó su hermana también.  ");
    expect(n).toContain("28 de diciembre de 2026");
    expect(n).toContain("WhatsApp");
    expect(n.endsWith("Lo confirmó su hermana también.")).toBe(true);
    expect(notaDeSustitucion("2026-12-28", "correo", "").endsWith("sí va en la fecha nueva.")).toBe(true);
  });
});

describe("la etiqueta corta que se propone", () => {
  it("como las del panel", () => {
    expect(etiquetaCorta("2027-01-23", null)).toBe("Ene 23");
    expect(etiquetaCorta("2026-11-28", "2026-11-29")).toBe("Nov 28–29");
    expect(etiquetaCorta("2027-01-30", "2027-02-01")).toBe("Ene 30 – Feb 1");
  });
});

describe("el plazo para responder", () => {
  it("5 días hábiles desde el aviso (el 25 de diciembre no cuenta)", () => {
    // mar 22 dic → 23, 24, (25 descanso), 28, 29, 30
    expect(plazoDeRespuesta("2026-12-22", "2027-01-23")).toBe("2026-12-30");
  });
  it("si la fecha nueva está más cerca, hasta el día anterior a que empiece", () => {
    expect(plazoDeRespuesta("2026-12-22", "2026-12-27")).toBe("2026-12-26");
  });
  it("nunca antes de hoy", () => {
    expect(plazoDeRespuesta("2026-12-22", "2026-12-23")).toBe("2026-12-22");
  });
});

describe("a quién se le debe el 20 % si pide su devolución", () => {
  it("por causa de quien opera, a todos; por fuerza mayor, a nadie", () => {
    expect(debeBonificacion("imputable", true)).toBe(true);
    expect(debeBonificacion("imputable", false)).toBe(true);
    expect(debeBonificacion("fuerza-mayor", true)).toBe(false);
    expect(debeBonificacion("fuerza-mayor", false)).toBe(false);
  });
  it("por cupo mínimo, sólo a la reserva que no vio la cláusula antes de pagar", () => {
    expect(debeBonificacion("cupo-minimo", true)).toBe(false);
    expect(debeBonificacion("cupo-minimo", false)).toBe(true);
  });
});

describe("qué tiene que cumplir un cambio de fecha", () => {
  const base = { hoy: "2026-12-22", inicioActual: "2026-11-28", finActual: "2026-11-29", inicioNuevo: "2027-01-23", finNuevo: "2027-01-24", motivo: "Se cerró el acceso.", avisoEl: "2026-12-01" };
  it("pasa el caso del Izta: fecha vieja ya pasada, nueva futura, aviso dado antes", () => {
    expect(porQueNoSeReprograma(base)).toBeNull();
  });
  it("la fecha nueva tiene que ser después de hoy", () => {
    expect(porQueNoSeReprograma({ ...base, inicioNuevo: "2026-12-22", finNuevo: null })).toMatch(/después de hoy/);
    expect(porQueNoSeReprograma({ ...base, inicioNuevo: "2026-12-10", finNuevo: null })).toMatch(/después de hoy/);
  });
  it("no termina antes de empezar, no es la misma fecha, lleva motivo y el aviso no es futuro", () => {
    expect(porQueNoSeReprograma({ ...base, finNuevo: "2027-01-22" })).toMatch(/antes de empezar/);
    expect(porQueNoSeReprograma({ ...base, hoy: "2026-11-01", inicioNuevo: "2026-11-28", finNuevo: "2026-11-29", avisoEl: "2026-11-01" })).toMatch(/la misma/);
    expect(porQueNoSeReprograma({ ...base, motivo: "  " })).toMatch(/por qué cambió/);
    expect(porQueNoSeReprograma({ ...base, avisoEl: "2026-12-23" })).toMatch(/futura/);
    expect(porQueNoSeReprograma({ ...base, avisoEl: "" })).toMatch(/día en que se le avisó/);
  });
});

describe("la calculadora: regla `cambio-fecha`", () => {
  const caso = { variante: "estandar" as const, reservadaAt: "2026-10-20T18:00:00Z", salidaInicio: "2027-01-23", pagado: 6750 };
  it("100 %, sin ventanas, la pida cuando la pida", () => {
    // A tres días de la salida nueva, donde la ventana daría 0 %.
    const p = proponerReembolso({ ...caso, avisoAt: "2027-01-20T18:00:00Z", cancela: "cambio-fecha" });
    expect(p).toMatchObject({ pct: 100, regla: "cambio-fecha", importe: 6750 });
    expect(proponerReembolso({ ...caso, avisoAt: "2027-01-20T18:00:00Z", cancela: "cliente" })?.pct).toBeLessThan(100);
  });
  it("también sin política elegida: no depende de ninguna variante", () => {
    expect(proponerReembolso({ ...caso, variante: null, avisoAt: "2027-01-20T18:00:00Z", cancela: "cambio-fecha" })).toMatchObject({ pct: 100, regla: "cambio-fecha" });
  });
  it("no se confunde con una salida cancelada", () => {
    expect(proponerReembolso({ ...caso, avisoAt: "2027-01-20T18:00:00Z", cancela: "operacion" })?.regla).toBe("operacion");
  });
});

describe("lo que viaja por el cliente se valida por su forma", () => {
  it("la liga personal", () => {
    expect(cleanCambioToken("A".repeat(32))).toBe("A".repeat(32));
    expect(cleanCambioToken("abc")).toBeNull();
    expect(cleanCambioToken("../../etc/passwd_______________")).toBeNull();
    expect(cleanCambioToken(null)).toBeNull();
  });
  it("la ruta de una prueba", () => {
    const hex = "0123456789abcdef0123456789abcdef";
    for (const ext of ["pdf", "jpeg", "png", "webp", "heic", "txt", "zip"]) expect(rutaDePruebaValida(`2026-12/${hex}.${ext}`)).toBe(true);
    expect(rutaDePruebaValida(`2026-12/${hex}.exe`)).toBe(false);
    expect(rutaDePruebaValida(`../2026-12/${hex}.pdf`)).toBe(false);
    expect(rutaDePruebaValida(`2026-12/${hex.slice(1)}.pdf`)).toBe(false);
    expect(rutaDePruebaValida(null)).toBe(false);
  });
});

describe("la migración 0095 y el código dicen lo mismo", () => {
  const sql = readFileSync("supabase/migrations/0095_cambio_de_fecha.sql", "utf8");
  const lista = (re: RegExp) => [...(sql.match(re)?.[1] ?? "").matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
  it("las causas, los canales del aviso y los de la respuesta", () => {
    // La cuarta causa (`peticion-cliente`) la añade la 0099; lo comprueba peticion.test.ts.
    expect(lista(/causa in \(([^)]*)\)/)).toEqual(Object.keys(CAUSAS_CAMBIO).filter((c) => c !== "peticion-cliente").sort());
    expect(lista(/aviso_canal in \(([^)]*)\)/)).toEqual(Object.keys(CANALES_AVISO).sort());
    expect(lista(/canal in \(([^)]*)\)\),\n  registrada_por/)).toEqual(["liga", ...Object.keys(CANALES_A_MANO)].sort());
  });
  it("la regla `cambio-fecha` cabe en el libro de devoluciones, junto a las de antes", () => {
    expect(lista(/regla is null or regla in \(([^)]*)\)/)).toEqual(["arrepentimiento-24h", "arrepentimiento-legal", "cambio-fecha", "operacion", "ventana"]);
  });
});
