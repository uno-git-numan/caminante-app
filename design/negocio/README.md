# Negocio — modelo de negocio y plan

El departamento de **negocio** trabaja dos entregables de Caminante:

1. El **Business Model Canvas**: los nueve bloques, en una página.
2. El **business plan** que sale de él.

Nació el 29 nov 2026 (Luis: «haz un nuevo worktree del business model canvas y
para hacer un business plan»). Su carpeta es `~/dev/caminante/negocio`, rama
`depto/negocio`, y su trabajo vive aquí, en `design/negocio/`.

**Estado: vacío.** Todavía no hay canvas ni plan. Este archivo sólo dice dónde
se trabaja y de dónde salen los datos.

## Cómo se trabaja

- **No escribe código ni texto legal.** Como los otros departamentos, se habla
  con código y con legal por mensajes.
- **Ningún número se inventa** (regla 4 de CLAUDE.md). Cada cifra del plan
  lleva de dónde salió; si un dato no existe, se dice y se pide.
- **Las decisiones pasan por Luis antes de escribirse**: precios, mercado
  objetivo, estructura, proyecciones. Primero el marco, después el documento.
- Los documentos van en `.md`, con las tablas adentro. PDF o presentación sólo
  si Luis lo pide.

## De dónde salen los datos

| Para | Fuente |
|---|---|
| Qué es Caminante, los dos negocios, el estado real | `CLAUDE.md` y el master plan en Notion (liga en CLAUDE.md) |
| Qué hace hoy el producto | `design/mvp/MVP.md`, `design/mvp/FEATURES.md` |
| La comisión (8 % y 12 %) y lo que deja después del cobro con tarjeta | `lib/operadores/comision.ts` y D29 en `design/legal/DECISIONES-LEGAL-FISCAL-2026-11-11.md` |
| Lo que cuesta operar la plataforma | `design/contabilidad/COSTOS-PLATAFORMA.md` |
| Cómo se cobra y se factura | `design/contabilidad/PLAN-CONNECT-MULTIEMISOR.md`, `MAPA-FACTURACION.md` |
| Ventas reales | la base (misma de producción) y Stripe; las cifras se sacan de ahí, no de memoria |
| El modelo de operadoras y su alta | `.claude/rules/operadores-connect.md`, `design/operadores/` |
| Material anterior para inversionistas | `~/numan-pitch/` (fuera del repo; revisar la fecha de cada cifra antes de reusarla) |
| Ideas guardadas sin construir | `design/IDEAS-A-FUTURO.md` |
