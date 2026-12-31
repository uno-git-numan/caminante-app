#!/usr/bin/env node
// GUARDIÁN DE INVARIANTES — corre en cada build (`prebuild`) y TUMBA el deploy
// si alguno se rompe.
//
// Por qué existe: la noche del 11 de agosto de 2026 el sitio quedó inservible
// para un usuario con la sesión caducada —la home mostraba «Application error» y
// el login contestaba «No pudimos completar el inicio de sesión» aunque el
// enlace fuera nuevo— y tardamos horas en encontrarlo porque el error solo
// aparecía con una cookie podrida, imposible de reproducir desde una sesión
// sana. La causa de fondo llevaba meses ahí: `middleware.ts` estaba en la RAÍZ
// del repo con el código en `src/`, y Next lo ignora **sin un solo warning**.
//
// Cada regla de abajo es una cicatriz. Si una falla, el mensaje dice qué se
// rompió, por qué importa y qué pasó la última vez.
//
// Correr a mano:  node scripts/invariantes.mjs
// Autoprueba:     node scripts/invariantes.mjs --autoprueba

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const leer = (rel) => (existsSync(join(raiz, rel)) ? readFileSync(join(raiz, rel), "utf8") : null);
const hay = (rel) => existsSync(join(raiz, rel));

/** @type {{nombre:string, comprueba:() => string|null}[]} */
const REGLAS = [
  {
    nombre: "Los candados de venta viven en una sola puerta",
    comprueba() {
      // Publicar desde el formulario, publicar desde el tablero y cobrar son
      // TRES puertas hacia lo mismo. Cada una preguntaba por su cuenta qué
      // candados aplicaban, y así se separaron sin que nadie lo decidiera:
      // el candado por actividad estaba en las dos de publicar y NO en la
      // caja, y `operadorListo` prometía en su encabezado estar en las tres y
      // no estaba en ninguna. `correr-entre-volcanes` vendió con el expediente
      // de senderismo incompleto porque nadie preguntó al cobrar (22 sep 2026,
      // design/mvp/MVP.md §5.2).
      //
      // Desde entonces las cuatro puertas (las dos de publicar, la caja, y la
      // página de reservar que avisa antes del submit) llaman SOLO a
      // `candadosDe` (lib/experiences/candados-venta.ts). Esta regla vigila que
      // ninguna vuelva a importar un candado suelto y que ninguna deje de
      // llamar a la puerta única.
      const puertas = [
        "src/lib/payments/checkout.ts",
        "src/app/caminante/reservar/[slug]/page.tsx",
        "src/lib/experiences/actions.ts",
        "src/lib/admin/eventos-actions.ts",
      ];
      const sueltos = ["deslindeListo", "listaParaPublicar", "actividadListaParaPublicar", "operadorListo"];
      if (!hay("src/lib/experiences/candados-venta.ts")) {
        return "Falta lib/experiences/candados-venta.ts, la puerta única de los candados de venta.";
      }
      for (const rel of puertas) {
        const src = leer(rel);
        if (!src) return `Falta ${rel}: es una de las puertas de venta y esta regla la vigila.`;
        if (!/\bcandadosDe\(/.test(src)) {
          return [
            `${rel} ya no llama a candadosDe().`,
            "Es una de las puertas de venta. Sin la puerta única, esa puerta",
            "vuelve a preguntar por su cuenta —o a no preguntar— y los tres",
            "candados se separan otra vez sin que nadie lo decida.",
          ].join("\n    ");
        }
        // Sólo se miran los IMPORTS: un comentario que mencione `deslindeListo`
        // no es una llamada, y una llamada sin import no compila.
        const imports = src.match(/^import[^;]*;/gm) ?? [];
        for (const imp of imports) {
          const suelto = sueltos.find((n) => new RegExp(`\\b${n}\\b`).test(imp));
          if (suelto) {
            return [
              `${rel} importa \`${suelto}\` directo.`,
              "Los candados de venta se preguntan por candadosDe() y por nada más:",
              "importar uno suelto es el primer paso para olvidar los otros dos.",
            ].join("\n    ");
          }
        }
      }
      return null;
    },
  },
  {
    nombre: "El cupo no se escribe dos veces",
    comprueba() {
      // El cupo vive en `data.capacity` y TODO lo que lo enseña lo deriva
      // (lib/experiences/cupo.ts). Esta regla vigila que el formulario y la
      // plantilla no vuelvan a ofrecer escribirlo a mano.
      //
      // Nació de esto: el 13 sep 2026, publicada y en producción, «El fondo de
      // la barranca» anunciaba «11 personas» en la tarifa y «cupo 12 personas»
      // cuatro secciones más abajo. Ninguna de las dos era la que el sistema
      // usaba para vender —`data.capacity` estaba VACÍA— así que el sitio
      // prometía un número que nadie hacía cumplir. No revienta: miente.
      const lector = "src/lib/experiences/cupo.ts";
      if (!hay(lector)) {
        return `Falta ${lector}, que es el lector único del cupo. Sin él cada pantalla vuelve a inventarse el suyo.`;
      }
      const plantilla = leer("src/app/caminante/experiencias/[slug]/ExperienceTemplateV2.tsx");
      if (plantilla && !/cupoDe\(/.test(plantilla)) {
        return [
          "La plantilla pública ya no deriva el cupo de `data.capacity`.",
          "Si el número vuelve a salir de un texto libre, la página puede prometer",
          "un cupo distinto del que el sistema deja vender — y ya pasó.",
        ].join("\n    ");
      }
      const form = leer("src/app/caminante/admin/experiencias/ExperienceForm.tsx");
      if (form && !/exp\.capacity/.test(form)) {
        return [
          "El formulario dejó de capturar `capacity`.",
          "Sin ese campo el cupo no tiene dónde vivir y vuelve al texto libre,",
          "que es exactamente de donde lo sacamos.",
        ].join("\n    ");
      }
      return null;
    },
  },
  {
    nombre: "Cuántos van se cuenta, no se lleva en un contador",
    comprueba() {
      // `experience_slots.seats_taken` era un contador que sólo movía el
      // registro —la venta self-serve nunca lo tocó— así que llevaba meses
      // desfasado: medido el 23 sep 2026, **6 de 14 salidas** con el número
      // equivocado. «Domingo 26 jul» decía 0 con 18 personas dentro. Y
      // `seats_available`, generada restándolo, heredaba la mentira.
      //
      // No revienta: MIENTE. Y no se arregla poniéndolo al día — un segundo
      // lugar donde vive el mismo hecho se desincroniza el primer día que
      // alguien escribe en uno solo. La 0065 borró las dos columnas; esta regla
      // impide que vuelvan por la puerta de atrás.
      const src = join(raiz, "src");
      if (!existsSync(src)) return null;
      const malos = [];
      (function barrer(d) {
        for (const e of readdirSync(d, { withFileTypes: true })) {
          const f = join(d, e.name);
          if (e.isDirectory()) barrer(f);
          else if (/\.(ts|tsx)$/.test(e.name)) {
            // ⚠️ SE MIRA EL CÓDIGO, NO LOS COMENTARIOS. Media docena de
            // archivos explican en prosa por qué estas columnas ya no están, y
            // esa memoria es justo lo que queremos que sobreviva: una regla que
            // la castigara empujaría a borrar la explicación.
            const codigo = readFileSync(f, "utf8")
              .replace(/\/\*[\s\S]*?\*\//g, "")
              .replace(/^\s*\/\/.*$/gm, "");
            if (/seats_(taken|available)/.test(codigo)) {
              malos.push(f.slice(raiz.length + 1));
            }
          }
        }
      })(src);
      if (malos.length) {
        return [
          `Volvió el contador de lugares en: ${malos.join(", ")}`,
          "Cuántos van se cuenta desde `reservations` (fetchSlotAvailability),",
          "que es lo que ve el viajero. Un contador aparte se desfasa el primer",
          "día que un camino escribe y el otro no — y ya pasó, en 6 de 14 salidas.",
        ].join("\n    ");
      }
      return null;
    },
  },
  {
    nombre: "El middleware vive donde Next lo lee",
    comprueba() {
      const enSrc = hay("src/middleware.ts");
      const enRaiz = hay("middleware.ts");
      const usaSrc = hay("src/app");
      if (!usaSrc) return null; // proyecto sin src/: la raíz es correcta
      if (enRaiz && !enSrc) {
        return [
          "middleware.ts está en la RAÍZ pero el código vive en src/.",
          "Next lo IGNORA sin warning: nunca corre.",
          "Consecuencia real (11 ago 2026): nadie refrescaba la cookie de sesión de",
          "Supabase, el refresh token caducó sin reemplazo y el sitio empezó a lanzar",
          "«Invalid Refresh Token» en cada página. Muévelo a src/middleware.ts.",
        ].join("\n    ");
      }
      if (enRaiz && enSrc) {
        return "Hay DOS middleware.ts (raíz y src/). Next solo lee el de src/; borra el de la raíz para que nadie edite el muerto.";
      }
      if (!enSrc) return "Falta src/middleware.ts — sin él la sesión de Supabase no se refresca nunca.";
      return null;
    },
  },
  {
    nombre: "El middleware refresca la sesión",
    comprueba() {
      const s = leer("src/middleware.ts");
      if (!s) return null; // ya lo reporta la regla anterior
      return /updateSession\s*\(/.test(s)
        ? null
        : "src/middleware.ts ya no llama a updateSession(): esa llamada es LO ÚNICO que mantiene viva la cookie de sesión en cada request.";
    },
  },
  {
    nombre: "Leer la sesión nunca puede tumbar una página",
    comprueba() {
      const faltan = ["src/lib/auth/authorization.ts", "src/lib/auth/session.ts"].filter((f) => {
        const s = leer(f);
        return !s || !s.includes("esSesionMuerta");
      });
      return faltan.length
        ? [
            `Estos archivos leen la sesión sin protegerse: ${faltan.join(", ")}.`,
            "`supabase.auth.getUser()` LANZA (no solo devuelve {error}) cuando el refresh",
            "token ya no existe. Sin atraparlo, una cookie caduca tumba TODA página que",
            "lea la sesión — que es toda /caminante, porque el layout la lee.",
            "Usa esSesionMuerta() de src/lib/auth/sesion-rota.ts y devuelve null.",
          ].join("\n    ")
        : null;
    },
  },
  {
    nombre: "Las rutas de auth ignoran la sesión que llega",
    comprueba() {
      const malos = [
        "src/app/caminante/auth/callback/route.ts",
        "src/app/caminante/auth/confirm/route.ts",
      ].filter((f) => {
        const s = leer(f);
        return !s || !s.includes("createSupabaseAuthClient") || s.includes("limpiarSesion(");
      });
      return malos.length
        ? [
            `Estas rutas no usan createSupabaseAuthClient (o volvieron a borrar cookies): ${malos.join(", ")}.`,
            "Deben IGNORAR la sesión entrante, no borrarla. Si el cliente lee una cookie con",
            "refresh token muerto, intenta refrescarla y verifyOtp/exchangeCodeForSession",
            "LANZAN: el usuario queda encerrado, ni con liga nueva entra (12 ago 2026).",
            "Borrarla no sirve: cookies().delete() afecta la respuesta, no lo que getAll() ve.",
          ].join("\n    ")
        : null;
    },
  },
  {
    nombre: "El middleware no se mete con las rutas de auth",
    comprueba() {
      const s = leer("src/middleware.ts");
      if (!s) return null;
      return /\/caminante\/auth\//.test(s)
        ? null
        : [
            "src/middleware.ts ya no excluye /caminante/auth/.",
            "Ahí no hay sesión que refrescar (esas rutas la CREAN), y al intentarlo",
            "sobre una cookie muerta el cliente limpia su almacenamiento y se lleva el",
            "code-verifier de PKCE. Google deja de poder entrar.",
          ].join("\n    ");
    },
  },
  {
    nombre: "Limpiar la sesión nunca borra el verificador de PKCE",
    comprueba() {
      const s = leer("src/lib/auth/sesion-rota.ts");
      if (!s) return "Falta src/lib/auth/sesion-rota.ts.";
      return /code-verifier/.test(s)
        ? null
        : [
            "cookiesDeSesion() ya no excluye la cookie `-code-verifier`.",
            "Se llama `sb-<ref>-auth-token-code-verifier`, o sea que CAE en el filtro",
            "de las cookies de sesión — y es lo que exchangeCodeForSession necesita para",
            "canjear el código que Google acaba de devolver. Borrarla deja el login en",
            "«No pudimos completar el inicio de sesión» (pasó el 11 ago 2026).",
          ].join("\n    ");
    },
  },
  {
    nombre: "El panel móvil es alcanzable desde el teléfono",
    comprueba() {
      const chrome = leer("src/app/caminante/SiteChrome.tsx");
      const panel = leer("src/app/caminante/admin/page.tsx");
      const mas = leer("src/app/caminante/admin/m/ui/Mas.tsx");
      if (!chrome || !panel || !mas) return null;
      const problemas = [];
      // El botón del nav debe pasar por /caminante/entrar, que es lo ÚNICO que
      // sabe decidir por rol y por dispositivo.
      if (!/href="\/caminante\/entrar"/.test(chrome)) {
        problemas.push('SiteChrome ya no manda a "/caminante/entrar": si atajas al panel, el admin en teléfono cae en la tabla de escritorio.');
      }
      // El índice del panel redirige al panel-app en teléfono.
      if (!/esTelefono/.test(panel) || !/\/caminante\/admin\/m/.test(panel)) {
        problemas.push("admin/page.tsx ya no redirige al panel-app en teléfono: el panel móvil vuelve a ser inalcanzable.");
      }
      // …y el panel-app conserva la puerta de vuelta, o el teléfono queda encerrado.
      if (!/escritorio=1/.test(mas)) {
        problemas.push("El panel-app perdió su enlace «Panel de escritorio» (?escritorio=1): desde el teléfono ya no habría forma de llegar a las secciones que solo existen en escritorio.");
      }
      return problemas.length
        ? [
            ...problemas,
            "Contexto (12 ago 2026): el panel móvil se construyó el 11 ago y NADIE lo enlazaba.",
            "Abrir el panel desde el celular daba la tabla de escritorio; Luis lo reportó dos veces.",
          ].join("\n    ")
        : null;
    },
  },
  {
    nombre: "El cliente de servidor tolera cookies de solo-lectura",
    comprueba() {
      const s = leer("src/lib/supabase/server.ts");
      if (!s) return "Falta src/lib/supabase/server.ts.";
      // El setAll debe ir envuelto: en un Server Component las cookies son
      // de solo lectura y sin el try/catch cada usuario logueado veía un 500.
      return /setAll\s*\([\s\S]{0,400}?try\s*\{/.test(s)
        ? null
        : "El setAll de createSupabaseServerClient perdió su try/catch. En un Server Component las cookies son de solo lectura: sin él, TODO usuario con sesión recibe 500 (pasó el 8 jun 2026).";
    },
  },
  {
    nombre: "El panel del operador no se cae abierto",
    comprueba() {
      const layout = leer("src/app/caminante/admin/layout.tsx");
      const lista = leer("src/lib/auth/panel-operador.ts");
      const mw = leer("src/middleware.ts");
      const aprobar = leer("src/lib/admin/operadores-app-actions.ts");

      if (!lista) return "Falta src/lib/auth/panel-operador.ts: es la lista blanca de las pantallas que ve un operador externo. Sin ella no hay quien niegue por omisión.";
      if (!layout || !/rutaDeOperador/.test(layout))
        return "El layout de /caminante/admin dejó de consultar rutaDeOperador(). Sin esa comprobación, un operador externo entra a TODAS las pantallas del panel: el ledger, el CRM y la columna «Alergias / condiciones / dieta» de todos los caminantes.";
      if (!mw || !/x-ruta/.test(mw))
        return "El middleware dejó de poner la cabecera `x-ruta`. Los layouts no reciben el pathname, así que sin ella la lista blanca del panel no puede evaluarse y toda pantalla nueva nacería abierta al operador.";
      if (aprobar && /admin_whitelist/.test(aprobar.replace(/\/\/[^\n]*/g, "")))
        return "aprobarOperadorApp volvió a tocar `admin_whitelist`. Esa tabla no tiene niveles: quien está ahí es LA CASA. Ese upsert era exactamente el agujero que abría las 31 pantallas a un operador externo (24 ago 2026).";
      return null;
    },
  },
  {
    nombre: "El destino por rol vive en un solo lugar",
    comprueba() {
      if (!hay("src/lib/auth/destino.ts"))
        return "Falta src/lib/auth/destino.ts: es el único lugar donde se decide a dónde va cada rol después de autenticarse.";
      // El patrón que causó el incidente: ramificar el destino a mano, con solo
      // dos roles en mente. Se busca en las cinco puertas que lo tenían copiado.
      const puertas = [
        "src/app/caminante/entrar/route.ts",
        "src/app/caminante/login/page.tsx",
        "src/app/caminante/auth/callback/route.ts",
        "src/app/caminante/auth/confirm/route.ts",
        "src/lib/auth/actions.ts",
      ];
      for (const f of puertas) {
        const s = leer(f);
        if (!s) continue;
        if (/role\s*===\s*"admin"\s*\?/.test(s) || /rol\s*===\s*"admin"\s*\?/.test(s))
          return `${f} volvió a decidir el destino a mano con un ternario de dos roles. Eso dejó a una operadora real dando vueltas entre Google y la pantalla de login el 25 ago 2026: no entraba en ningún caso y caía al login, una y otra vez, sin un solo error. Usa destinoPorRol() de lib/auth/destino.ts.`;
        // `puertaPorRol` (23 nov 2026) vive en el mismo destino.ts y delega en
        // destinoPorRol: es la variante para salir de una navegación sin
        // recarga. Cuenta como «el destino lo decide destino.ts».
        if (!/destinoPorRol|puertaPorRol/.test(s))
          return `${f} decide a dónde mandar a alguien recién autenticado y ya no llama a destinoPorRol(). Si esa puerta se olvida de un rol, ese rol se queda fuera en silencio.`;
      }
      return null;
    },
  },
  {
    nombre: "Fusionar un deslinde nunca quita cobertura",
    comprueba() {
      const f = "src/lib/ai/fusionar-deslinde.ts";
      const s = leer(f);
      if (!s) return `Falta ${f}: es donde vive la regla de fusión del deslinde del operador.`;
      // La regla del negocio es que la fusión es una UNIÓN: el documento
      // resultante no puede cubrir menos que ninguno de los dos que entraron.
      // Un modelo que "consolida" viñetas para acortar la lista produce un
      // deslinde más corto —y más débil— sin que nadie lo note, porque el
      // resultado se ve perfectamente razonable. El candado numérico es la
      // única parte que no depende de que el modelo se porte bien.
      if (!/clausulas\.length\s*<\s*args\.clausulasActuales\.length/.test(s))
        return `${f} perdió el candado que rechaza una fusión con MENOS cláusulas de las que entraron. Sin él, un deslinde puede salir más débil que el que ya estaba y nadie se entera: la lista sigue leyéndose bien.`;
      // Y el lector único: si alguien vuelve a tratar las cláusulas como
      // cadenas sueltas, se pierde qué es obligatorio y de quién es cada una.
      if (!hay("src/lib/legal/clausulas.ts"))
        return "Falta src/lib/legal/clausulas.ts: es el único lector de las cláusulas (cadenas legadas y objetos). Con dos normalizadores las dos formas se separan.";
      return null;
    },
  },
  {
    nombre: "La vista previa del registro dice lo que el formulario pide",
    comprueba() {
      const est = leer("src/lib/registration/estructura.ts");
      const form = leer("src/app/caminante/registro/[slug]/RegistrationForm.tsx");
      if (!est) return "Falta src/lib/registration/estructura.ts: es la única definición del formulario de registro, y de ahí se dibuja la vista previa del panel.";
      if (!form) return "No encuentro RegistrationForm.tsx para comparar contra la estructura del registro.";

      // Los campos declarados (menos los que no son <input> con label propio).
      const declarados = new Set();
      for (const m of est.matchAll(/\{\s*id:\s*"([^"]+)"\s*,\s*label:\s*"[^"]*"\s*(,\s*sinInput:\s*true\s*)?\}/g)) {
        if (!m[2]) declarados.add(m[1]);
      }
      // Los que el formulario REALMENTE pide.
      const reales = new Set([...form.matchAll(/htmlFor="([^"]+)"/g)].map((m) => m[1]));

      const faltanEnEstructura = [...reales].filter((id) => !declarados.has(id));
      if (faltanEnEstructura.length)
        return `El formulario de registro pide campos que la estructura no declara: ${faltanEnEstructura.join(", ")}. La vista previa del panel se dibuja de la estructura, así que ese campo existiría en vivo sin aparecer en la revisión — que es exactamente cómo se anunció un bloque «Para tu seguro» que no existía. Agrégalos en src/lib/registration/estructura.ts.`;

      const faltanEnForm = [...declarados].filter((id) => !reales.has(id));
      if (faltanEnForm.length)
        return `La estructura del registro declara campos que el formulario ya no pide: ${faltanEnForm.join(", ")}. La vista previa los estaría prometiendo al viajero. Quítalos de src/lib/registration/estructura.ts o vuelve a ponerlos en el formulario.`;

      // Y que nadie vuelva a escribir los números a mano.
      if (/<SecHead num="\d/.test(form))
        return "RegistrationForm.tsx volvió a numerar una sección a mano. Con el bloque de seguro prendido o apagado la numeración cambia, y tres superficies dependen de ella: usa seccion(conSeguro, id) de lib/registration/estructura.ts.";
      return null;
    },
  },
  {
    nombre: "Ningún componente cliente alcanza el servidor",
    comprueba() {
      // Se sigue la cadena de imports @/… desde cada archivo con "use client".
      // Si alguno llega a next/headers, el build de Next falla con un mensaje
      // que NO nombra al componente culpable, solo al módulo del fondo.
      const src = join(raiz, "src");
      if (!existsSync(src)) return null;

      const archivos = [];
      (function barrer(d) {
        for (const e of readdirSync(d, { withFileTypes: true })) {
          const f = join(d, e.name);
          if (e.isDirectory()) barrer(f);
          else if (/\.(ts|tsx)$/.test(e.name)) archivos.push(f);
        }
      })(src);

      const rel = (f) => f.slice(raiz.length + 1);
      const resolver = (espec) => {
        const base = join(src, espec.slice(2));
        for (const cand of [base + ".ts", base + ".tsx", join(base, "index.ts")])
          if (existsSync(cand)) return cand;
        return null;
      };

      // `import type {…}` se borra al compilar: no arrastra nada.
      const importsDe = (txt) =>
        [...txt.matchAll(/^\s*import\s+(?!type\s)(?:[^"';]*?\sfrom\s+)?["'](@\/[^"']+)["']/gm)].map((m) => m[1]);

      const cache = new Map();
      const alcanza = (f, visto) => {
        if (cache.has(f)) return cache.get(f);
        if (visto.has(f)) return null;
        visto.add(f);
        const txt = readFileSync(f, "utf8");
        // Un módulo "use server" es una FRONTERA legítima: el cliente importa
        // la referencia a la acción, no su cuerpo, y nada de lo que hay dentro
        // llega al bundle. Cruzarla es correcto y no se marca.
        if (/^\s*["']use server["']/m.test(txt)) return null;
        // Dos barreras, el mismo síntoma: el build revienta nombrando el
        // módulo del fondo y nunca al componente que lo arrastró.
        if (/from\s+["']next\/headers["']/.test(txt)) return [rel(f) + " (next/headers)"];
        if (/^\s*import\s+["']server-only["']/m.test(txt)) return [rel(f) + " (server-only)"];
        for (const espec of importsDe(txt)) {
          const destino = resolver(espec);
          if (!destino) continue;
          const cadena = alcanza(destino, visto);
          if (cadena) { const r = [rel(f), ...cadena]; cache.set(f, r); return r; }
        }
        cache.set(f, null);
        return null;
      };

      for (const f of archivos) {
        const txt = readFileSync(f, "utf8");
        if (!/^\s*["']use client["']/m.test(txt)) continue;
        for (const espec of importsDe(txt)) {
          const destino = resolver(espec);
          if (!destino) continue;
          const cadena = alcanza(destino, new Set([f]));
          if (cadena)
            return [
              `${rel(f)} es un componente CLIENTE y llega al servidor: ${[rel(f), ...cadena].join(" → ")}.`,
              "Next tumba el build con «You're importing a component that needs …»,",
              "y el mensaje nombra solo el módulo del fondo, nunca al componente culpable.",
              "",
              "Pasó dos veces con lo mismo: una función pura —formatMXN, iniciales— viviendo",
              "en lib/admin/queries.ts, que llega hasta next/headers por la cadena del alcance.",
              "La salida NO es copiar la función al componente: es moverla a un módulo sin",
              "servidor, como lib/admin/formato.ts. Un `import type` sí viaja gratis.",
              "",
              "Tercera vez, ahora con server-only: volver cliente el Pipeline para que sus",
              "tarjetas abrieran el cajón arrastró lib/plataforma/operadoras.ts, que abre",
              "Supabase con la llave de servicio. Las etapas —constantes puras— se fueron a",
              "lib/plataforma/etapas.ts y operadoras.ts las reexporta.",
              "",
              "⚠️ tsc --noEmit pasa limpio en este caso. No ve la frontera servidor/cliente.",
            ].join("\n");
        }
      }
      return null;
    },
  },
  {
    nombre: "Ninguna pantalla del panel lleva el chrome del sitio público",
    comprueba() {
      const chrome = leer("src/app/caminante/SiteChrome.tsx");
      if (!chrome) return null;
      // La regla tiene que ser UNA, sobre el prefijo entero del panel. Si vuelve
      // a haber rutas de admin listadas una por una, la lista se va a quedar
      // corta otra vez.
      const generica = /pathname\.startsWith\(\s*["']\/caminante\/admin["']\s*\)/.test(chrome);
      const sueltas = [...chrome.matchAll(/pathname\.startsWith\(\s*["']\/caminante\/admin\/[^"']+["']\s*\)/g)]
        .map((m) => m[0]);
      if (!generica) {
        return [
          "SiteChrome ya no manda a inmersivo a todo /caminante/admin.",
          "Sin esa regla, las pantallas del panel salen con el encabezado del",
          "sitio público montado encima de su propio shell: dos navegaciones,",
          "dos logos, el usuario sin saber en cuál está.",
          "",
          "Pasó con una LISTA BLANCA ruta por ruta: nombraba 14 de 27 pantallas",
          "y las otras 13 se habían olvidado. Comunidad y Solicitudes salieron",
          "así a producción. La regla va sobre el prefijo, no por pantalla.",
        ].join("\n");
      }
      if (sueltas.length) {
        return [
          `SiteChrome volvió a listar rutas de admin una por una: ${sueltas.length}.`,
          "Sobran: /caminante/admin ya está cubierto por la regla general, y una",
          "lista paralela invita a que la siguiente pantalla se quede fuera.",
        ].join("\n");
      }
      return null;
    },
  },
  {
    nombre: "Ningún backtick dentro del CSS del panel",
    comprueba() {
      const css = leer("src/app/caminante/admin/ui/admin-css.ts");
      if (!css) return null;
      const abre = css.indexOf("= `");
      const cierra = css.lastIndexOf("`;");
      if (abre === -1 || cierra <= abre) return null;
      const cuerpo = css.slice(abre + 3, cierra);
      const n = (cuerpo.match(/`/g) || []).length;
      if (!n) return null;
      const linea = css.slice(0, abre + 3 + cuerpo.indexOf("`")).split("\n").length;
      return [
        `admin-css.ts tiene ${n} backtick(s) dentro del template literal (cerca de la línea ${linea}).`,
        "Cierran la cadena a media hoja y el build truena con «',' expected» en un",
        "punto que no dice nada del error real.",
        "",
        "Ya pasó TRES veces, siempre en un comentario que citaba una clase o una",
        "propiedad. En prosa no hacen falta: escribe .cmboard sin adornos.",
      ].join("\n");
    },
  },
  {
    nombre: "Esperar a Supabase nunca puede tumbar el sitio",
    comprueba() {
      const src = leer("src/lib/supabase/middleware.ts");
      if (!src) return null;
      // `getUser()` es la única espera del middleware, y el middleware corre en
      // CADA request. Si no está acotada, la latencia de un tercero se convierte
      // en 504 para todo el mundo.
      const acotada = /conLimite\s*\(\s*supabase\.auth\.getUser\(\)/.test(src);
      const suelta = /await\s+supabase\.auth\.getUser\(\)/.test(src);
      if (acotada && !suelta) return null;
      return [
        "El middleware espera a `supabase.auth.getUser()` sin límite de tiempo.",
        "",
        "Refrescar la cookie es una MEJORA, no un requisito: si no se logra, la",
        "página se sirve igual y la siguiente request lo reintenta. Pero como esto",
        "corre en cada request, una espera sin reloj convierte la lentitud de",
        "Supabase en un 504 MIDDLEWARE_INVOCATION_TIMEOUT del sitio ENTERO.",
        "",
        "Pasó el 28 de agosto de 2026: Supabase declaró «API Gateway: degraded",
        "performance» y todo el que tenía sesión —incluida la home pública— vio",
        "504 durante el incidente. Un visitante anónimo entraba perfecto y Luis no",
        "podía abrir su propio panel. La caída era de ellos; que se llevara el",
        "sitio puesto era nuestro.",
        "",
        "Envuélvelo en `conLimite(...)`. Y si se acaba el tiempo NO borres las",
        "cookies: lento no es lo mismo que muerto.",
      ].join("\n");
    },
  },
  {
    nombre: "Ninguna comisión pasa del 20%",
    comprueba() {
      const src = leer("src/lib/operadores/comision.ts");
      if (!src) return "Falta src/lib/operadores/comision.ts — es el ÚNICO lugar donde vive una tasa de comisión.";

      // Desde el 23 nov de 2026 la comisión es FIJA: dos tasas en `TASA`,
      // `venta: 0.12` y `plataforma: 0.08`. Antes era una tabla de tramos.
      const tasas = tasasDeComision(src);
      if (!tasas) return "No pude leer las dos tasas de `TASA` en comision.ts: o cambió el formato o desaparecieron. Revísalo a mano.";

      const TOPE = 0.2;
      const pasadas = Object.entries(tasas).filter(([, t]) => t > TOPE + 1e-9);
      if (pasadas.length) {
        return [
          `Hay tasa(s) por encima del 20%: ${pasadas.map(([k, t]) => `${k} ${(t * 100).toFixed(0)}%`).join(", ")}.`,
          "",
          "El tope de 20% es una decisión de Luis y una obligación del convenio",
          "(Tercera §4), no una preferencia.",
          "",
          "Ya estuvo roto entre el 18 ago y el 3 sep de 2026 sin que nadie lo viera:",
          "la tabla de entonces nació con 25% y 22% arriba, y cuando se fijó el tope",
          "nadie la corrigió.",
          "",
          "Si de verdad hay que subir el tope, cámbialo AQUÍ y en comision.ts a la vez.",
        ].join("\n");
      }
      return null;
    },
  },
  {
    nombre: "La comisión es fija, y traer al cliente nunca cuesta más",
    comprueba() {
      const src = leer("src/lib/operadores/comision.ts");
      if (!src) return null; // ya lo reporta la regla del tope
      const tasas = tasasDeComision(src);
      if (!tasas) return null; // ídem

      // 1 · La operadora que trae a su cliente nunca paga más que cuando se lo
      // trae Caminante.
      if (tasas.plataforma > tasas.venta + 1e-9) {
        return [
          `PLATAFORMA cobra ${(tasas.plataforma * 100).toFixed(0)}% y VENTA ${(tasas.venta * 100).toFixed(0)}%.`,
          "",
          "Eso está al revés. VENTA se cobra cuando Caminante ENTREGA el cliente —su",
          "audiencia, su contenido, su canal— y PLATAFORMA cuando la operadora trae",
          "al suyo y solo usa los rieles. Si la segunda cobra más, traer clientes",
          "propios se castiga.",
        ].join("\n");
      }

      // 2 · Fija quiere decir sin tramos. Un `[8_000, 0.18]` en este archivo es
      // la escala de antes volviendo por la puerta de atrás: el convenio, la
      // página de operadoras, el resumen de términos y la carátula de firma
      // dicen «8 % y 12 %», y con tramos todos mentirían a la vez.
      const sinComentarios = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      const tramos = [...sinComentarios.matchAll(/\[\s*(?:Infinity|[\d_]+)\s*,\s*0?\.\d+\s*\]/g)];
      if (tramos.length) {
        return [
          `comision.ts volvió a tener ${tramos.length} tramo(s) (${tramos[0][0]}…).`,
          "",
          "Luis, 23 nov 2026: «que no se quede la comisión escalonada y sea fija del",
          "8% para todos parejo». Si la decisión cambió, hay que cambiar a la vez el",
          "convenio (lo redacta legal), la página /caminante/operadores, el resumen",
          "de términos, la carátula de firma y este guardián.",
        ].join("\n");
      }
      return null;
    },
  },

  // ── 22 · Firmar no es mirar ────────────────────────────────────────────────
  {
    nombre: "Un acto nunca se decide con el sombrero",
    comprueba() {
      // El panel de la casa tiene una pastilla de sombreros: mirándolo por
      // Caminante se ve Caminante, por Kéntro se ve Kéntro. Eso lo resuelve
      // `operadoraQueMiro()`, que sabe de la cookie.
      //
      // `operadorDelAlcance()` contesta otra pregunta —QUIÉN SOY— y por eso no
      // sabe de la cookie. Los actos se resuelven con ésa: firmar un convenio y
      // ser dueño de una experiencia nueva.
      //
      // ⚠️ ESTO ESTUVO A UN PASO DE PASAR. Al construir el sombrero (24 sep
      // 2026) el primer plan era que `operadorDelAlcance` devolviera el
      // sombrero y ya: catorce llamadas arregladas de un golpe. Dos de esas
      // catorce eran `firmarConvenioAction` —que habría dejado a la casa
      // firmando el convenio de otra empresa con sólo traer un sombrero
      // puesto— y el dueño de una experiencia nueva, que es atribución, que es
      // dinero, y que se congela al vender. Ninguna de las dos habría fallado:
      // habrían funcionado, en silencio, a nombre de quien no era.
      const actos = [
        ["src/lib/operadores/convenio-actions.ts", "firmar el convenio"],
        ["src/app/caminante/admin/experiencias/nueva/page.tsx", "el dueño de una experiencia nueva"],
        ["src/lib/experiences/corta-actions.ts", "el dueño de una experiencia creada con el alta rápida"],
      ];
      for (const [rel, que] of actos) {
        const f = join(raiz, rel);
        if (!existsSync(f)) {
          return `No encontré ${rel}. Si se movió, este guardián tiene que apuntar a su nueva casa.`;
        }
        if (readFileSync(f, "utf8").includes("operadoraQueMiro")) {
          return [
            `${rel} usa \`operadoraQueMiro()\`, y ahí se decide ${que}.`,
            "",
            "`operadoraQueMiro()` contesta QUÉ ESTOY MIRANDO y depende de una",
            "cookie de vista. `operadorDelAlcance()` contesta QUIÉN SOY. Un acto",
            "—una firma, una atribución— se resuelve con la segunda, siempre.",
            "",
            "Con la primera, la casa con el sombrero de Caminante puesto firmaría",
            "el convenio de Caminante, o crearía experiencias a su nombre, sin que",
            "nada falle y sin que nadie lo decida. La atribución además se congela",
            "al vender y no se rellena hacia atrás (0016).",
          ].join("\n");
        }
      }
      return null;
    },
  },

  // ── 23 · Cambiar de sombrero es una navegación de verdad ───────────────────
  {
    nombre: "La pastilla de sombreros no usa <Link>",
    comprueba() {
      // Del otro lado de esos chips hay un ROUTE HANDLER, no una página: pone
      // la cookie del sombrero y redirige. `<Link>` hace navegación de cliente
      // —pide el payload RSC— y además PRECARGA al pasar el mouse.
      //
      // ⚠️ YA PASÓ EN PRODUCCIÓN, el 24 sep 2026, el mismo día que salió. El
      // clic no hacía nada visible (el router pedía RSC, recibía un redirect a
      // la ruta en la que ya estaba y se callaba) pero la PRECARGA sí ejecutaba
      // el handler. Resultado: la cookie en Kéntro y la pantalla diciendo
      // Caminante. El sombrero puesto y el sombrero escrito, distintos — que es
      // lo único que este diseño no se podía permitir, porque su única defensa
      // contra «leí un número creyendo que era de la otra» es que la etiqueta
      // diga la verdad.
      //
      // Con `<a>` pelado es navegación del navegador: la cookie se escribe, el
      // redirect aterriza y todo el servidor se vuelve a dibujar, que es lo que
      // cambiar de sombrero significa.
      const rel = "src/app/caminante/admin/ui/AdminShell.tsx";
      const f = join(raiz, rel);
      if (!existsSync(f)) {
        return `No encontré ${rel}. Si la cabecera del panel se movió, este guardián tiene que apuntar a su nueva casa.`;
      }
      const txt = readFileSync(f, "utf8");
      const AGUJA = "/caminante/admin/sombrero/";
      let i = txt.indexOf(AGUJA);
      if (i === -1) {
        return [
          `${rel} ya no enlaza a ${AGUJA}.`,
          "",
          "Si la pastilla de sombreros se quitó o se movió, este guardián sobra y",
          "se borra a mano. Si sigue ahí con otra forma, hay que reapuntarlo: la",
          "regla de fondo es que un efecto de escritura no puede colgar de un",
          "`<Link>`, porque `<Link>` precarga.",
        ].join("\n");
      }
      while (i !== -1) {
        // Hacia atrás hasta la etiqueta que abre: la primera `<` con nombre.
        const antes = txt.slice(Math.max(0, i - 400), i);
        const m = [...antes.matchAll(/<([A-Za-z][A-Za-z0-9]*)/g)].pop();
        const etiqueta = m ? m[1] : "(ninguna)";
        if (etiqueta !== "a") {
          return [
            `En ${rel} el enlace a ${AGUJA} va dentro de <${etiqueta}>, no de <a>.`,
            "",
            "Del otro lado hay un route handler que ESCRIBE una cookie. `<Link>`",
            "hace navegación de cliente y precarga al pasar el mouse: el clic no",
            "hace nada visible y la precarga sí cambia el sombrero. Eso deja la",
            "cookie en una operadora y la etiqueta de la pantalla en otra.",
            "",
            "Pasó el 24 sep 2026, el día que salió. Tiene que ser `<a>` pelado.",
          ].join("\n");
        }
        i = txt.indexOf(AGUJA, i + 1);
      }
      return null;
    },
  },

  // ── 24 · El alta cierra secciones en sus DOS puertas ───────────────────────
  {
    nombre: "El candado del alta está en el layout y en la cabecera",
    comprueba() {
      // Mientras la operadora no termina su alta, las seis secciones rebotan a
      // Mi alta (lámina v5, 24 sep 2026). Next NO vuelve a correr el layout al
      // navegar con clics entre páginas del panel: con el candado sólo en el
      // layout, escribir la URL rebotaba pero un clic entraba. Con él sólo en
      // la cabecera, las pantallas que no la dibujan quedaban abiertas.
      //
      // Por eso son dos puertas con UNA función (`rebotaDelAlta`). Si una la
      // pierde, el candado sigue pareciendo puesto y ya no lo está.
      const puertas = [
        "src/app/caminante/admin/layout.tsx",
        "src/app/caminante/admin/ui/AdminShell.tsx",
      ];
      for (const rel of puertas) {
        const f = join(raiz, rel);
        if (!existsSync(f)) return `No encontré ${rel}. Si se movió, este guardián tiene que apuntar a su nueva casa.`;
        const txt = readFileSync(f, "utf8").replace(/\/\/.*$/gm, "");
        if (!/await\s+rebotaDelAlta\(/.test(txt)) {
          return [
            `${rel} ya no llama a \`rebotaDelAlta\`.`,
            "",
            "El candado del alta necesita las dos puertas: el layout cubre la URL",
            "escrita a mano y la cabecera cubre la navegación con clics, que el",
            "layout no ve. Con una sola, la operadora entra a una sección que en",
            "el nav se ve punteada.",
          ].join("\n");
        }
      }
      return null;
    },
  },

  // ── 25 · La operadora no lee «Stripe» ─────────────────────────────────────
  {
    nombre: "Ninguna pantalla ni correo de la operadora nombra a Stripe",
    comprueba() {
      // Luis, 24 sep 2026: «No menciones Stripe en el front end, el usuario no
      // debe saber que existe una pasarela de pagos externa a Caminante». Había
      // 19 menciones que una operadora podía leer —el botón «Conectar Stripe»,
      // el candado «Stripe Connect», «tu cuenta de Stripe» en los correos—.
      //
      // ⚠️ EN EL CONVENIO SÍ VA, y no es contradicción: Stripe exige que cada
      // operadora acepte su contrato con enlace (CONVENIO-v1.md, Cuarta §7).
      // Este guardián mira pantallas y correos, no el texto legal.
      //
      // Se ignoran comentarios e identificadores (`pedirLinkStripe`,
      // `emailStripeListo`…): lo que importa es lo que se LEE.
      const archivos = [];
      const recorre = (dir) => {
        for (const e of readdirSync(join(raiz, dir), { withFileTypes: true })) {
          const rel = dir + "/" + e.name;
          if (e.isDirectory()) recorre(rel);
          else if (/\.tsx?$/.test(e.name)) archivos.push(rel);
        }
      };
      recorre("src/app/caminante/admin/mi-alta");
      archivos.push(
        "src/app/caminante/admin/ui/NavAlta.tsx",
        "src/app/caminante/admin/operadores/cobros/CobrosPanel.tsx",
        "src/lib/operadores/emails.ts",
        "src/lib/operators/listo-para-vender.ts",
        "src/lib/operadores/nav-alta.ts",
        "src/lib/operadores/pasos.ts",
      );
      const hallazgos = [];
      for (const rel of archivos) {
        const f = join(raiz, rel);
        if (!existsSync(f)) continue;
        const txt = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
        for (const m of txt.matchAll(/["'>`][^"'<`\n]*Stripe[^"'<`\n]*/g)) {
          if (/pedirLinkStripe|emailStripeListo|paraStripe|STRIPE_|stripe\./.test(m[0])) continue;
          hallazgos.push(`${rel}: ${m[0].slice(0, 90)}`);
        }
      }
      if (!hallazgos.length) return null;
      return [
        "Una pantalla o un correo que ve la operadora dice «Stripe»:",
        ...hallazgos.map((h) => "  · " + h),
        "",
        "Luis decidió que la operadora no sepa que existe una pasarela externa:",
        "se dice «tu cuenta de cobro». Stripe sólo se nombra en el convenio,",
        "porque su contrato lo exige (CONVENIO-v1.md, Cuarta §7).",
      ].join("\n");
    },
  },

  // ── 27 · El roster trae salud: lo abre sólo quien puede verla ─────────────
  {
    nombre: "El roster y su CSV pasan por la puerta de salud",
    comprueba() {
      // La facultad «Operar en campo» decía desde el 26 sep 2026 que daba «los
      // rosters completos, con los datos médicos», pero nadie la comprobaba:
      // hasta el 22 dic cualquier persona del equipo de una operadora abría la
      // lista con alergias y padecimientos de esa operadora. La pantalla se
      // veía normal; lo que faltaba era la puerta (legal, D34 punto e).
      const puerta = join(raiz, "src/lib/auth/salud.ts");
      const consulta = join(raiz, "src/lib/admin/queries.ts");
      const csv = join(raiz, "src/app/caminante/admin/roster/[slotId]/csv/route.ts");
      for (const f of [puerta, consulta, csv]) {
        if (!existsSync(f)) return `No encontré ${f}. Si se movió, este guardián tiene que apuntar a su nueva casa.`;
      }
      const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
      const p = sinComentarios(readFileSync(puerta, "utf8"));
      if (!/a\.tipo === "operador"\) return !a\.equipo \|\| tieneFacultad\(a\.equipo, "campo"\)/.test(p)) {
        return "src/lib/auth/salud.ts ya no exige la facultad `campo` al equipo de una operadora para ver salud.";
      }
      const q = sinComentarios(readFileSync(consulta, "utf8"));
      const cuerpo = q.slice(q.indexOf("export async function fetchRoster("));
      if (!/^export async function fetchRoster\([^)]*\)[^{]*\{\s*if \(!\(await veSalud\(\)\)\) return null;/.test(cuerpo)) {
        return [
          "`fetchRoster` (src/lib/admin/queries.ts) ya no empieza por `if (!(await veSalud())) return null;`.",
          "",
          "De esa consulta salen la pantalla del roster, su impresión, el CSV y el",
          "roster del panel-app. Sin esa línea, cualquier persona del equipo de una",
          "operadora vuelve a leer los datos médicos sin la facultad «Operar en campo».",
        ].join("\n");
      }
      if (!/veSalud\(\)/.test(sinComentarios(readFileSync(csv, "utf8")))) {
        return "El CSV del roster ya no comprueba `veSalud()`: es la puerta de atrás de la pantalla más sensible del panel.";
      }
      return null;
    },
  },

  // ── 28 · Un deslinde en PDF no se cambia en su lugar ───────────────────────
  {
    nombre: "Los PDF de deslinde son los registrados, byte por byte",
    comprueba() {
      // Tres experiencias publicadas enlazan un PDF fijo como deslinde, y cada
      // firma guarda la huella sha-256 de ese archivo (D35 de legal, 22 dic
      // 2026). Si alguien reemplaza el PDF bajo el mismo nombre, las firmas
      // anteriores apuntarían a un archivo que ya no existe y las nuevas
      // guardarían una huella que no es la de lo que se abre. Un PDF distinto
      // lleva OTRO NOMBRE y su renglón en la tabla.
      const tabla = join(raiz, "src/lib/legal/documentos-enlazados.ts");
      if (!existsSync(tabla)) return `No encontré ${tabla}. Si se movió, este guardián tiene que apuntar a su nueva casa.`;
      const t = readFileSync(tabla, "utf8");
      const registrados = new Map([...t.matchAll(/"(\/legal\/[^"]+)":\s*"([0-9a-f]{64})"/g)].map((m) => [m[1], m[2]]));
      if (registrados.size === 0) return "No pude leer ningún documento de src/lib/legal/documentos-enlazados.ts.";
      const malos = [];
      for (const [ruta, huella] of registrados) {
        const f = join(raiz, "public", ruta);
        if (!existsSync(f)) { malos.push(`${ruta}: el archivo no existe (no se borra: es lo que firmó quien firmó antes)`); continue; }
        const real = createHash("sha256").update(readFileSync(f)).digest("hex");
        if (real !== huella) malos.push(`${ruta}: sus bytes cambiaron (registrada ${huella.slice(0, 12)}…, real ${real.slice(0, 12)}…)`);
      }
      const dir = join(raiz, "public/legal");
      if (existsSync(dir)) {
        for (const n of readdirSync(dir)) {
          if (/^deslinde-.*\.pdf$/.test(n) && !registrados.has(`/legal/${n}`)) malos.push(`/legal/${n}: está en public/legal y no en la tabla`);
        }
      }
      if (malos.length === 0) return null;
      return [
        "Los PDF de deslinde no coinciden con src/lib/legal/documentos-enlazados.ts:",
        "",
        ...malos.map((m) => `  · ${m}`),
        "",
        "Un PDF de deslinde no se cambia en su lugar. Si el documento cambió, súbelo",
        "con otro nombre, agrégalo a la tabla con su sha-256 y apunta la experiencia a él.",
      ].join("\n");
    },
  },

  // ── 26 · El dinero de la casa no depende del sombrero ──────────────────────
  {
    nombre: "Devolver dinero se decide por quién soy, no por lo que miro",
    comprueba() {
      // El sombrero acota lo que la casa VE; nunca lo que PUEDE. Del 24 sep al
      // 17 nov 2026 Salidas decidía «es la casa» con `!operatorId`, donde
      // `operatorId` salía de `operadoraQueMiro()` (la cookie de vista). Desde
      // que hay sombrero la casa siempre trae uno puesto, así que «Reembolsar
      // o cancelar» desapareció para la propia casa. Nada falló: el botón
      // simplemente dejó de dibujarse, y pasaron ocho semanas sin que nadie
      // pudiera devolver dinero desde el panel.
      //
      // Y el reverso: la guarda de los reembolsos sólo rechazaba al operador,
      // así que el equipo de numan (alcance `equipo`) la pasaba.
      const salidas = join(raiz, "src/lib/admin/salidas.ts");
      const reembolsos = join(raiz, "src/lib/payments/reembolsos.ts");
      for (const f of [salidas, reembolsos]) {
        if (!existsSync(f)) return `No encontré ${f}. Si se movió, este guardián tiene que apuntar a su nueva casa.`;
      }
      const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
      const s = sinComentarios(readFileSync(salidas, "utf8"));
      if (/esCasa\s*=\s*!\s*operatorId/.test(s) || !/esCasa\s*=\s*\(await alcanceActual\(\)\)\?\.tipo\s*===\s*"casa"/.test(s)) {
        return [
          "src/lib/admin/salidas.ts ya no decide `esCasa` por el alcance.",
          "",
          "`esCasa` abre el dinero de Salidas (los cobros vivos y el botón",
          "«Reembolsar o cancelar»). Tiene que salir de `alcanceActual()` —QUIÉN",
          "SOY—, no de `operadoraQueMiro()` —QUÉ MIRO—: con el sombrero puesto la",
          "casa sigue siendo la casa. Con `!operatorId` el botón desaparece para",
          "ella sin un solo error (pasó del 24 sep al 17 nov 2026).",
        ].join("\n");
      }
      // QUIÉN DEVUELVE vive en un solo lugar desde el 22 dic 2026
      // (`lib/auth/devoluciones.ts`): la casa, o el equipo de una operadora de
      // la casa con la facultad `devoluciones` (0097; Luis: «quiero que
      // Catalina pueda ejecutar estas acciones»). Hasta ese día la regla era
      // «sólo la casa» y se comprobaba aquí mismo, en reembolsos.ts.
      const puerta = join(raiz, "src/lib/auth/devoluciones.ts");
      const cambio = join(raiz, "src/lib/cancelacion/cambio-fecha-actions.ts");
      for (const f of [puerta, cambio]) {
        if (!existsSync(f)) return `No encontré ${f}. Si se movió, este guardián tiene que apuntar a su nueva casa.`;
      }
      const p = sinComentarios(readFileSync(puerta, "utf8"));
      const abre =
        /alcance\.tipo\s*===\s*"casa"/.test(p) &&
        /!\s*esOperador\(alcance\)\s*\|\|\s*!\s*alcance\.equipo/.test(p) &&
        /tieneFacultad\(alcance\.equipo,\s*"devoluciones"\)/.test(p) &&
        /\.propia\s*===\s*true/.test(p);
      if (!abre || /operadoraQueMiro|COOKIE_SOMBRERO/.test(p)) {
        return [
          "src/lib/auth/devoluciones.ts ya no decide quién devuelve con las cuatro",
          "condiciones: la casa (`alcance.tipo === \"casa\"`), o un alcance de",
          "operadora CON `equipo`, con la facultad `devoluciones`, y sólo si la",
          "operadora es de la casa (`propia === true`).",
          "",
          "Sin la primera, la casa deja de poder devolver. Sin las otras, devuelve",
          "quien no debe: el equipo de numan (alcance `equipo`), la dueña de una",
          "operadora externa, o su equipo. El dinero que se devuelve sale de la",
          "cuenta de la casa.",
        ].join("\n");
      }
      for (const [f, nombre] of [[reembolsos, "src/lib/payments/reembolsos.ts"], [cambio, "src/lib/cancelacion/cambio-fecha-actions.ts"]]) {
        const t = sinComentarios(readFileSync(f, "utf8"));
        const actos = (t.match(/await quienDevuelve\(\)/g) ?? []).length;
        const alcances = (t.match(/devuelveEnSalida\(auth/g) ?? []).length;
        if (!actos || actos !== alcances || /alcanceActual\(|isCurrentUserAdmin\(/.test(t)) {
          return [
            `${nombre} ya no pasa cada acto por la puerta única de las devoluciones.`,
            "",
            "Cada acción empieza con `quienDevuelve()` (quién es y si puede) y",
            "comprueba `devuelveEnSalida(auth, …)` (que la salida sea de las suyas):",
            "el id viaja desde el navegador. Y ninguna decide por su cuenta con",
            "`alcanceActual()` o `isCurrentUserAdmin()`: con dos reglas, una se",
            "queda atrás.",
          ].join("\n");
        }
      }
      return null;
    },
  },

  // ── 29 · Quien pregunta «¿se puede publicar?» manda los tres requisitos ────
  {
    nombre: "listaParaPublicar recibe también la política de cancelación",
    comprueba() {
      // `listaParaPublicar` pide deslinde, encuesta y, desde D23 (17 nov 2026),
      // la política de cancelación. El campo es opcional en el tipo, así que
      // quien arma el objeto a mano y lo olvida compila sin un aviso, y la
      // función contesta «falta elegir la política» aunque esté elegida. Pasó
      // en dos lugares del 17 nov al 31 dic 2026: la tarjeta del catálogo decía
      // «No vende» en las 12 experiencias publicadas, y el formulario se negaba
      // a publicar. Quien pasa la experiencia entera no tiene el problema.
      const malos = [];
      const recorrer = (dir) => {
        for (const e of readdirSync(dir, { withFileTypes: true })) {
          const f = join(dir, e.name);
          if (e.isDirectory()) { recorrer(f); continue; }
          if (!/\.tsx?$/.test(e.name)) continue;
          const t = readFileSync(f, "utf8");
          for (const m of t.matchAll(/\blistaParaPublicar\(\s*\{/g)) {
            // El objeto literal de la llamada, hasta su llave de cierre.
            let i = m.index + m[0].length, hondo = 1;
            while (i < t.length && hondo > 0) { if (t[i] === "{") hondo++; else if (t[i] === "}") hondo--; i++; }
            if (!/\bpoliticaCancelacion\b/.test(t.slice(m.index, i))) {
              malos.push(`${f.slice(raiz.length + 1)}:${t.slice(0, m.index).split("\n").length}`);
            }
          }
        }
      };
      const src = join(raiz, "src");
      if (!existsSync(src)) return null;
      recorrer(src);
      if (malos.length === 0) return null;
      return [
        "Estas llamadas a `listaParaPublicar` arman el objeto sin `politicaCancelacion`:",
        "",
        ...malos.map((x) => `  · ${x}`),
        "",
        "Sin ese campo la función da la política por «sin elegir» y contesta que",
        "no se puede publicar, aunque la experiencia la tenga elegida.",
      ].join("\n");
    },
  },

  // ── 30 · La salud deja de mostrarse al terminar la salida ─────────────────
  {
    nombre: "La copia de salud bloqueada no sale por ningún lado sin motivo ni bitácora",
    comprueba() {
      // Hasta el 31 dic 2026 la lista de una salida de hace seis meses enseñaba
      // las alergias de quien fue igual que la de mañana, y ningún proceso
      // borraba nada. Legal (D34): tres días después de la salida la copia
      // firmada queda bloqueada; sólo la abre la casa, con motivo, y cada
      // apertura se escribe antes de leer. El contenido se quita en la
      // consulta, no en la pantalla: de ahí salen pantalla, impresión, CSV y
      // el roster del teléfono.
      const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
      const consulta = leer("src/lib/admin/queries.ts");
      const apertura = leer("src/lib/salud/apertura-actions.ts");
      const proceso = leer("src/lib/salud/retencion-servidor.ts");
      if (!consulta || !apertura || !proceso) {
        return "No encontré la consulta del roster, la apertura de copias o el proceso de retención de salud. Si se movieron, este guardián tiene que apuntar a su nueva casa.";
      }
      const q = sinComentarios(consulta);
      const roster = q.slice(q.indexOf("export async function fetchRoster("));
      if (
        !roster.includes("const bloqueada = copiaBloqueada({ fin, cancelada: false }, diaEnZona(new Date()));") ||
        !roster.includes("sinSalud(g.medical_snapshot)") ||
        !roster.includes("sinSalud(p.medical_snapshot)")
      ) {
        return [
          "`fetchRoster` (src/lib/admin/queries.ts) ya no quita la salud de la copia firmada",
          "cuando la salida terminó hace tres días o más (`copiaBloqueada` + `sinSalud`,",
          "del titular y de cada acompañante).",
          "",
          "Sin eso, la lista, su impresión, el CSV y el roster del teléfono vuelven a",
          "enseñar la salud de salidas que ya terminaron (D34 de legal).",
        ].join("\n");
      }
      const a = sinComentarios(apertura);
      const casa = a.indexOf('if ((await alcanceActual())?.tipo !== "casa") return');
      const bitacora = a.indexOf('from("salud_aperturas").insert(');
      const contenido = a.indexOf("medical_snapshot");
      if (casa < 0 || bitacora < 0 || contenido < 0 || !(casa < bitacora && bitacora < contenido)) {
        return [
          "`abrirCopiaBloqueada` (src/lib/salud/apertura-actions.ts) tiene que hacer, en este orden:",
          "comprobar que es la casa, escribir la apertura en `salud_aperturas`, y sólo",
          "después leer la copia. Si la bitácora no se escribió, no se enseña nada.",
        ].join("\n");
      }
      const c = sinComentarios(proceso);
      const corrida = c.slice(c.indexOf("export async function correrRetencion("));
      const puerta = corrida.indexOf("if (!(await hayMigracion(sb)))");
      if (puerta < 0 || puerta > corrida.indexOf(".update(SIN_SALUD")) {
        return "`correrRetencion` (src/lib/salud/retencion-servidor.ts) ya no se detiene antes de borrar cuando la migración 0100 no está aplicada. El borrado es irreversible.";
      }
      // Nadie más lee la copia firmada de salud.
      const permitidos = new Set(["src/lib/admin/queries.ts", "src/lib/registration/actions.ts", "src/lib/salud/apertura-actions.ts"]);
      const otros = [];
      const recorrer = (dir) => {
        for (const e of readdirSync(dir, { withFileTypes: true })) {
          const f = join(dir, e.name);
          if (e.isDirectory()) { recorrer(f); continue; }
          if (!/\.tsx?$/.test(e.name)) continue;
          const rel = f.slice(raiz.length + 1);
          if (permitidos.has(rel)) continue;
          if (/medical_snapshot/.test(sinComentarios(readFileSync(f, "utf8")))) otros.push(rel);
        }
      };
      const src = join(raiz, "src");
      if (existsSync(src)) recorrer(src);
      if (otros.length) {
        return [
          "Estos archivos leen o escriben `medical_snapshot` (la copia firmada de salud) fuera",
          "de los tres lugares que respetan el bloqueo:",
          "",
          ...otros.map((x) => `  · ${x}`),
          "",
          "La copia sale sólo por `fetchRoster` (que la quita cuando está bloqueada) y por",
          "`abrirCopiaBloqueada` (la casa, con motivo y bitácora). La escribe la firma.",
        ].join("\n");
      }
      return null;
    },
  },
];

// ── Autoprueba: comprobar que las reglas SÍ detectan lo que dicen detectar ────
// Sin esto un guardián puede quedarse callado para siempre y nadie se entera.
/**
 * Las dos tasas fijas de `comision.ts`, leídas del bloque `export const TASA`.
 * Devuelve null si no encuentra las dos: quien llama decide qué decir.
 */
function tasasDeComision(src) {
  const desde = src.indexOf("export const TASA");
  if (desde < 0) return null;
  const hasta = src.indexOf("};", desde);
  const bloque = src.slice(desde, hasta < 0 ? undefined : hasta);
  const de = (clave) => {
    const m = bloque.match(new RegExp(`\\b${clave}:\\s*(0?\\.\\d+)`));
    return m ? Number(m[1]) : null;
  };
  const venta = de("venta");
  const plataforma = de("plataforma");
  return venta == null || plataforma == null ? null : { venta, plataforma };
}

function autoprueba() {
  const casos = [
    {
      que: "middleware en la raíz con src/",
      regla: "El middleware vive donde Next lo lee",
      simula: { "src/app": true, "middleware.ts": true, "src/middleware.ts": false },
      debeFallar: true,
    },
    {
      que: "middleware correcto en src/",
      regla: "El middleware vive donde Next lo lee",
      simula: { "src/app": true, "middleware.ts": false, "src/middleware.ts": true },
      debeFallar: false,
    },
  ];

  // Se re-implementa la lógica de la regla contra el mapa simulado: probamos la
  // DECISIÓN, no el sistema de archivos.
  const decidir = (m) => {
    if (!m["src/app"]) return null;
    if (m["middleware.ts"] && !m["src/middleware.ts"]) return "raíz";
    if (m["middleware.ts"] && m["src/middleware.ts"]) return "duplicado";
    if (!m["src/middleware.ts"]) return "falta";
    return null;
  };

  let fallos = 0;
  for (const c of casos) {
    const fallo = decidir(c.simula) !== null;
    const ok = fallo === c.debeFallar;
    console.log(`  ${ok ? "ok" : "FALLA"}  ${c.que} → ${fallo ? "detecta" : "pasa"}`);
    if (!ok) fallos++;
  }
  return fallos;
}

// ── Correr ────────────────────────────────────────────────────────────────────
if (process.argv.includes("--autoprueba")) {
  console.log("Autoprueba de las reglas:");
  process.exit(autoprueba() === 0 ? 0 : 1);
}

let rotas = 0;
for (const r of REGLAS) {
  const problema = r.comprueba();
  if (problema) {
    rotas++;
    console.error(`\n  ✗ ${r.nombre}\n    ${problema}`);
  }
}

if (rotas) {
  console.error(
    `\n${rotas} invariante(s) roto(s). El build se detiene a propósito: cada una de estas` +
      `\nreglas existe porque su ausencia ya rompió el sitio en producción.\n`,
  );
  process.exit(1);
}
console.log(`Invariantes: ${REGLAS.length}/${REGLAS.length} en orden.`);
