---
id: 007-T10
status: done           # todo | doing | blocked | done
depends_on: [007-T08, 007-T09]
covers: [AC-1]
---

# 007-T10 — Script generador y migración de datos geográficos

## Objetivo
Una migración de datos, generada de forma determinista desde el CSV del CNE, carga todos los estados, municipios y
parroquias.

## Contexto (leer SOLO esto)
- `prisma/data/README.md`
- `prisma/data/venezuela-dpt-cne.csv` (solo las primeras líneas)
- `prisma/migrations/*_platform_catalogs/migration.sql`
- `docs/decisions/0004-reference-data-in-migrations.md`

## Contrato
```ts
// scripts/generate-geography-migration.ts — solo node:* (sin dependencias); se ejecuta con Node 24 (type stripping)
export interface GeographyRows {
  states: { id: number; isoCode: string; name: string }[];
  municipalities: { id: number; stateId: number; name: string }[];
  parishes: { id: number; municipalityId: number; name: string }[];
}
export function parseDptCsv(csv: string): GeographyRows;   // lanza Error con nº de línea si falta columna,
                                                          // un código no es numérico o un estado no tiene iso
export function toInsertSql(rows: GeographyRows): string;  // INSERT multi-fila por tabla, orden por id,
                                                          // nombres escapados ('' para comillas), cabecera con origen
// CLI: node scripts/generate-geography-migration.ts <csv>  → SQL por stdout
```
Ids: estado = `cod_estado`; municipio = `cod_estado * 100 + cod_municipio`; parroquia =
`cod_estado * 10000 + cod_municipio * 100 + cod_parroquia`. Estados y municipios se deduplican.

Migración: `pnpm db:migrate:new venezuela_geography` crea la carpeta vacía; su `migration.sql` es la salida del script.
No editar a mano el SQL generado.

## Archivos a crear/modificar
- [x] `scripts/generate-geography-migration.ts` (nuevo) + `scripts/generate-geography-migration.spec.ts`
- [x] `prisma/migrations/<timestamp>_venezuela_geography/migration.sql` (nuevo, generado)

## Criterios de aceptación
- [x] **AC-1** — `parseDptCsv` sobre un CSV de prueba con 2 estados, 3 municipios y 5 parroquias devuelve los ids
  compuestos esperados y sin duplicados; CSV con columna faltante o código no numérico → error con el número de línea.
- [x] **AC-1** — `toInsertSql` escapa `'` (p. ej. un nombre con apóstrofe) y es determinista (dos ejecuciones → mismo
  texto).
- [x] **AC-1** — Tras `db:migrate:deploy`, `SELECT COUNT(*)` por tabla coincide con los totales del README.

## Fuera de alcance
- Repositorio (T11), e2e (T19).

## Verificación
```bash
pnpm vitest run scripts
node scripts/generate-geography-migration.ts prisma/data/venezuela-dpt-cne.csv | diff - prisma/migrations/*_venezuela_geography/migration.sql
pnpm test:infra:up && DATABASE_URL=mysql://root:test@127.0.0.1:3307/core_test pnpm db:migrate:deploy
pnpm check
```

## Handoff
Script determinista `scripts/generate-geography-migration.ts` con test suite unitaria y CLI. Migración de datos `20261106122558_venezuela_geography` generada y aplicada en MySQL 8.4; conteos verificados (25 estados, 336 municipios, 1141 parroquias). `pnpm check` y `pnpm test:e2e` en verde. Desbloquea T11.
