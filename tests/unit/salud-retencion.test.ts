// CUÁNTO VIVEN LOS DATOS DE SALUD (D34 de legal). Regla pura.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ANIOS_DE_BLOQUEO,
  CAMPOS_DE_SALUD,
  DIAS_DE_GRACIA,
  MOTIVO,
  MOTIVOS_DE_APERTURA,
  acompananteSeBorra,
  asuntoDeCierre,
  copiaBloqueada,
  cuerpoDeCierre,
  dejaDeMostrarseEl,
  enUso,
  notaDeSalud,
  perfilSeBorra,
  planDeRetencion,
  seSuprimeEl,
  sinSalud,
  sumarAnios,
  sumarDias,
  tocaAvisoDeCierre,
  traeSalud,
} from "@/lib/salud/retencion";
import { diaEnZona } from "@/lib/fecha/zona";

const decisiones = readFileSync(join(process.cwd(), "design/legal/DECISIONES-LEGAL-FISCAL-2026-11-11.md"), "utf8").replace(/\s+/g, " ");

describe("qué es contenido de salud", () => {
  it("son los seis campos del perfil, y sólo esos", () => {
    expect([...CAMPOS_DE_SALUD]).toEqual(["blood_type", "conditions", "medications", "allergies", "dietary_restrictions", "fitness_notes"]);
    const sql = readFileSync(join(process.cwd(), "supabase/migrations/0008_registrations_medical.sql"), "utf8");
    for (const c of CAMPOS_DE_SALUD) expect(sql).toMatch(new RegExp(`\\n\\s+${c} text`));
  });
  it("quitar la salud no toca el contacto de emergencia ni el bloque de la aseguradora", () => {
    const fila = { blood_type: "O+", conditions: "asma", medications: null, allergies: "", dietary_restrictions: "x", fitness_notes: "y", emergency_name: "Ana", curp: "ABCD", address: "Calle 1" };
    expect(sinSalud(fila)).toEqual({ blood_type: null, conditions: null, medications: null, allergies: null, dietary_restrictions: null, fitness_notes: null, emergency_name: "Ana", curp: "ABCD", address: "Calle 1" });
    expect(fila.blood_type).toBe("O+");
  });
  it("vacío y espacios no cuentan como contenido", () => {
    expect(traeSalud(null)).toBe(false);
    expect(traeSalud({ blood_type: "", conditions: "   ", allergies: null })).toBe(false);
    expect(traeSalud({ allergies: "nuez" })).toBe(true);
  });
});

describe("los plazos son los de la decisión", () => {
  it("tres días naturales y dos años", () => {
    expect(DIAS_DE_GRACIA).toBe(3);
    expect(ANIOS_DE_BLOQUEO).toBe(2);
    expect(decisiones).toContain("tres días naturales después de que termina la salida");
    expect(decisiones).toContain("A los dos años del final de la salida");
  });
  it("los motivos para abrir una copia bloqueada son la lista cerrada de legal", () => {
    expect([...MOTIVOS_DE_APERTURA]).toEqual(["reclamacion", "autoridad", "titular"]);
    expect(decisiones).toContain("reclamación o incidente de esa persona · requerimiento de autoridad · solicitud de la propia persona");
    expect(Object.values(MOTIVO).map((m) => m.toLowerCase()).join(" · ")).toBe("reclamación o incidente de esa persona · requerimiento de autoridad · solicitud de la propia persona");
  });
  it("sumar días y años cruza meses, años y bisiestos", () => {
    expect(sumarDias("2026-11-29", 3)).toBe("2026-12-02");
    expect(sumarDias("2026-12-30", 3)).toBe("2027-01-02");
    expect(sumarAnios("2026-11-29", 2)).toBe("2028-11-29");
    expect(sumarAnios("2028-02-29", 2)).toBe("2030-03-01");
    expect(() => sumarDias("29/11/2026", 1)).toThrow();
  });
});

describe("el perfil vivo", () => {
  const fin = "2026-11-29";
  it("sigue en uso durante la salida y los dos días siguientes; al tercero ya no", () => {
    const r = { fin, cancelada: false };
    expect(enUso(r, "2026-11-28")).toBe(true);
    expect(enUso(r, "2026-11-29")).toBe(true);
    expect(enUso(r, "2026-12-01")).toBe(true);
    expect(enUso(r, "2026-12-02")).toBe(false);
    expect(perfilSeBorra([r], "2026-12-01")).toBe(false);
    expect(perfilSeBorra([r], "2026-12-02")).toBe(true);
  });
  it("una reserva cancelada no retiene nada, aunque su fecha sea futura", () => {
    expect(perfilSeBorra([{ fin: "2027-03-01", cancelada: true }], "2026-12-22")).toBe(true);
  });
  it("otra reserva vigente a futuro lo conserva", () => {
    expect(perfilSeBorra([{ fin, cancelada: false }, { fin: "2027-01-17", cancelada: false }], "2026-12-22")).toBe(false);
  });
  it("una salida reprogramada cuenta por su fecha nueva", () => {
    expect(perfilSeBorra([{ fin: "2027-02-14", cancelada: false }], "2026-12-22")).toBe(false);
  });
  it("quien no tiene ninguna reserva no tiene para qué conservarlo", () => {
    expect(perfilSeBorra([], "2026-12-22")).toBe(true);
  });
});

describe("la copia firmada", () => {
  it("se bloquea en el mismo momento en que el perfil deja de usarse, y al cancelar", () => {
    expect(copiaBloqueada({ fin: "2026-11-29", cancelada: false }, "2026-12-01")).toBe(false);
    expect(copiaBloqueada({ fin: "2026-11-29", cancelada: false }, "2026-12-02")).toBe(true);
    expect(copiaBloqueada({ fin: "2027-03-01", cancelada: true }, "2026-12-22")).toBe(true);
  });
  it("se suprime dos años después del final de la salida", () => {
    expect(seSuprimeEl("2026-11-29")).toBe("2028-11-29");
    expect(seSuprimeEl(null)).toBeNull();
  });
});

describe("los acompañantes", () => {
  const hoy = "2026-12-22";
  const futura = { fin: "2027-01-23", cancelada: false };
  it("se conserva mientras va en una salida vigente de su titular", () => {
    expect(acompananteSeBorra([{ ...futura, firmada: true, va: true }], hoy)).toBe(false);
  });
  it("se borra si la firma de esa salida no lo trae, o se dio de baja", () => {
    expect(acompananteSeBorra([{ ...futura, firmada: true, va: false }], hoy)).toBe(true);
  });
  it("mientras el titular no ha firmado no se sabe quién va: se conserva", () => {
    expect(acompananteSeBorra([{ ...futura, firmada: false, va: false }], hoy)).toBe(false);
  });
  it("una salida que ya dejó de usarse, o cancelada, no lo retiene", () => {
    expect(acompananteSeBorra([{ fin: "2026-11-29", cancelada: false, firmada: true, va: true }], hoy)).toBe(true);
    expect(acompananteSeBorra([{ ...futura, cancelada: true, firmada: false, va: false }], hoy)).toBe(true);
    expect(acompananteSeBorra([], hoy)).toBe(true);
  });
});

describe("lo que dice la lista cuando la copia está bloqueada", () => {
  it("son las dos frases de legal, letra por letra", () => {
    expect(decisiones).toContain("«Capturó su perfil de salud el {fecha}. El contenido ya no se muestra.» o «No capturó perfil de salud.»");
    expect(notaDeSalud("23 de noviembre de 2026")).toBe("Capturó su perfil de salud el 23 de noviembre de 2026. El contenido ya no se muestra.");
    expect(notaDeSalud(null)).toBe("No capturó perfil de salud.");
  });
});

describe("el correo de cierre", () => {
  it("asunto y cuerpo son los de legal", () => {
    expect(decisiones).toContain("Asunto: «{experiencia}: la salida terminó».");
    expect(asuntoDeCierre("La Mujer Dormida")).toBe("La Mujer Dormida: la salida terminó");
    const cuerpo = cuerpoDeCierre("2 de diciembre de 2026");
    expect(decisiones).toContain(`Cuerpo: «${cuerpo.replace("2 de diciembre de 2026", "{fecha}")}»`);
  });
  it("la fecha del correo es el primer día en que el panel ya no la muestra", () => {
    expect(dejaDeMostrarseEl("2026-11-29")).toBe("2026-12-02");
    expect(copiaBloqueada({ fin: "2026-11-29", cancelada: false }, "2026-12-01")).toBe(false);
    expect(copiaBloqueada({ fin: "2026-11-29", cancelada: false }, dejaDeMostrarseEl("2026-11-29"))).toBe(true);
  });
  it("sale el día siguiente al fin, mientras la lista se muestra, y una sola vez por fecha", () => {
    const fin = "2026-11-29";
    expect(tocaAvisoDeCierre(fin, null, "2026-11-29")).toBe(false); // la salida acaba ese día, de tarde
    expect(tocaAvisoDeCierre(fin, null, "2026-11-30")).toBe(true);
    expect(tocaAvisoDeCierre(fin, null, "2026-12-01")).toBe(true); // si el cron falló un día, alcanza al siguiente
    expect(tocaAvisoDeCierre(fin, null, "2026-12-02")).toBe(false); // ya no se muestra: no se promete una fecha pasada
    expect(tocaAvisoDeCierre(fin, fin, "2026-11-30")).toBe(false); // ya se avisó
    expect(tocaAvisoDeCierre(null, null, "2026-11-30")).toBe(false);
  });
  it("una salida reprogramada después del aviso vuelve a avisar cuando termina en su fecha nueva", () => {
    expect(tocaAvisoDeCierre("2027-02-14", "2026-11-29", "2027-02-15")).toBe(true);
    expect(tocaAvisoDeCierre("2027-02-14", "2026-11-29", "2026-12-22")).toBe(false);
  });
});

describe("el plan de una corrida", () => {
  const hoy = "2026-12-31";
  const datos = {
    reservas: [
      { id: "r-pasada", contactId: "ana", fin: "2026-11-29", cancelada: false },
      { id: "r-futura", contactId: "beto", fin: "2027-01-23", cancelada: false },
      { id: "r-pasada-beto", contactId: "beto", fin: "2026-06-15", cancelada: false },
      { id: "r-cancelada", contactId: "caro", fin: "2027-02-01", cancelada: true },
      { id: "r-vieja", contactId: "dani", fin: "2024-12-30", cancelada: false },
      { id: "r-sin-fecha", contactId: "eli", fin: null, cancelada: false },
    ],
    perfiles: ["ana", "beto", "caro", "dani", "fer"],
    acompanantes: [
      { id: "hijo-de-beto", titular: "beto" },
      { id: "otro-de-beto", titular: "beto" },
      { id: "hija-de-ana", titular: "ana" },
    ],
    firmas: [
      { id: "f-ana", reservaId: "r-pasada", suprimida: false, van: ["hija-de-ana"] },
      { id: "f-beto", reservaId: "r-futura", suprimida: false, van: ["hijo-de-beto"] },
      { id: "f-beto-vieja", reservaId: "r-pasada-beto", suprimida: false, van: ["otro-de-beto"] },
      { id: "f-dani", reservaId: "r-vieja", suprimida: false, van: [] },
      { id: "f-dani-ya", reservaId: "r-vieja", suprimida: true, van: [] },
      { id: "f-eli", reservaId: "r-sin-fecha", suprimida: false, van: [] },
    ],
  };
  const plan = planDeRetencion(datos, hoy);
  it("borra el perfil de quien no tiene salida en uso y conserva el de quien sí", () => {
    expect(plan.perfiles).toEqual(["ana", "caro", "dani", "fer"]);
  });
  it("borra al acompañante que ya no va en ninguna salida vigente", () => {
    expect(plan.acompanantes).toEqual(["otro-de-beto", "hija-de-ana"]);
  });
  it("suprime sólo las copias que cumplieron dos años y no estaban suprimidas", () => {
    expect(plan.copias).toEqual(["f-dani"]);
    expect(seSuprimeEl("2024-12-30")).toBe("2026-12-30");
  });
  it("cuenta las bloqueadas, las que siguen en uso y las que no tienen fecha", () => {
    expect(plan.enUso).toBe(1);
    expect(plan.bloqueadas).toBe(5);
    expect(plan.copiasSinFecha).toBe(1);
  });
});

describe("el día se mide en la Ciudad de México", () => {
  it("una salida que termina de noche no se va al día siguiente", () => {
    expect(diaEnZona("2026-11-30T04:30:00Z")).toBe("2026-11-29"); // 22:30 del 29 en CDMX
    expect(diaEnZona("2026-11-29T18:00:00Z")).toBe("2026-11-29");
  });
});

describe("la migración 0100 dice lo mismo que la regla", () => {
  const leer = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
  const sql = leer("supabase/migrations/0100_retencion_de_salud.sql");
  it("los seis campos, los tres motivos y los dos años", () => {
    expect(sql).toContain(`array[${CAMPOS_DE_SALUD.map((c) => `'${c}'`).join(", ")}]`);
    expect(sql).toContain(`motivo in (${MOTIVOS_DE_APERTURA.map((m) => `'${m}'`).join(", ")})`);
    expect(sql).toContain(`interval '${ANIOS_DE_BLOQUEO} years'`);
  });
  it("el candado de registrations compara la fila entera salvo la salud y la fecha", () => {
    expect(sql).toContain("(to_jsonb(new) - 'medical_snapshot' - 'participants' - 'salud_suprimida_at')");
    expect(sql).toContain("new.medical_snapshot is not distinct from public.salud_sin_contenido(old.medical_snapshot)");
    expect(sql).toContain("registrations es append-only (rastro legal probatorio): ni UPDATE ni DELETE");
  });
  it("la bitácora de aperturas sólo acepta a la casa y no se edita", () => {
    expect(sql).toContain("from public.admin_whitelist w");
    expect(sql).toContain("salud_aperturas es append-only: ni UPDATE ni DELETE");
  });
});

describe("dónde se quita la salud y quién abre una copia bloqueada", () => {
  const leer = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
  it("la consulta del roster la quita al salir de la base, y sólo lee los registros de esa salida", () => {
    const s = leer("src/lib/admin/queries.ts");
    const f = s.slice(s.indexOf("export async function fetchRoster("));
    expect(f).toContain("const bloqueada = copiaBloqueada({ fin, cancelada: false }, diaEnZona(new Date()));");
    expect(f).toContain("medical_snapshot: g.medical_snapshot ? sinSalud(g.medical_snapshot) : g.medical_snapshot");
    expect(f).toContain("p.medical_snapshot ? { ...p, medical_snapshot: sinSalud(p.medical_snapshot) } : p");
    expect(f).toMatch(/from\("registrations"\)\s*\.select\([^)]*medical_snapshot[^)]*\)\s*\.in\("reservation_id", resvIds\)/);
    expect(f).toContain('? "contact_id, emergency_name, emergency_relationship, emergency_phone"');
  });
  it("la pantalla enseña la frase de legal en lugar del contenido", () => {
    const t = leer("src/app/caminante/admin/roster/[slotId]/RosterTabla.tsx");
    expect(t).toContain('{r.saludNota ? <div className="r-vacio">{r.saludNota}</div> : null}');
    expect(t).toContain("{!r.saludNota && !r.alergias");
  });
  it("abrir una copia: sólo la casa, con motivo, y la bitácora antes que el contenido", () => {
    const a = leer("src/lib/salud/apertura-actions.ts");
    expect(a).toContain('if ((await alcanceActual())?.tipo !== "casa") return');
    expect(a).toContain("(MOTIVOS_DE_APERTURA as readonly string[]).includes(motivo)");
    const bitacora = a.indexOf('from("salud_aperturas").insert(');
    const contenido = a.indexOf('.select("medical_snapshot, identity_snapshot, participants")');
    expect(bitacora).toBeGreaterThan(0);
    expect(contenido).toBeGreaterThan(bitacora);
    expect(a.slice(bitacora, contenido)).toContain("if (eBit) {");
    // Antes de la bitácora no se lee ningún contenido de salud.
    expect(a.slice(0, bitacora)).not.toContain("medical_snapshot");
    expect(leer("src/lib/salud/apertura-servidor.ts")).toContain('if ((await alcanceActual())?.tipo !== "casa") return null;');
  });
  it("el proceso diario no borra nada sin la migración, y no lee el contenido", () => {
    const r = leer("src/lib/salud/retencion-servidor.ts");
    const c = r.slice(r.indexOf("export async function correrRetencion("));
    expect(c.indexOf("if (!(await hayMigracion(sb)))")).toBeGreaterThan(0);
    expect(c.indexOf("if (!(await hayMigracion(sb)))")).toBeLessThan(c.indexOf(".update(SIN_SALUD"));
    expect(r).not.toMatch(/select\([^)]*(blood_type|allergies|conditions|medications|dietary_restrictions|fitness_notes|medical_snapshot)/);
    expect(leer("vercel.json")).toContain('"/caminante/api/cron/salud"');
  });
});
