---
id: 007-T08
status: done           # todo | doing | blocked | done
depends_on: []
covers: [AC-1, AC-8, AC-11]
---

# 007-T08 — Esquema Prisma y migración DDL de los catálogos

## Objetivo
`prisma migrate deploy` sobre una base vacía crea las tablas `state`, `municipality`, `parish`, `industry` y
`terms_version` con sus claves y restricciones.

## Contexto (leer SOLO esto)
- `prisma/schema.prisma`
- `docs/decisions/0002-prisma-schema-first.md`
- `docs/product/phases/01-tenancy.md` (solo § "Modelo lógico" → "Catálogos de plataforma", líneas 161–191)

## Contrato
Modelos (nombres de tabla y columna en snake_case con `@@map`/`@map`; sin `tenantId`: datos de plataforma):

| Tabla | Columnas | Claves |
|-------|----------|--------|
| `state` | `id INT` (sin autoincremento: código CNE `EE`), `iso_code CHAR(4)`, `name VARCHAR(80)` | PK `id`; UQ `iso_code`; UQ `name` |
| `municipality` | `id INT` (código `EEMM`), `state_id INT`, `name VARCHAR(80)` | FK `state` (RESTRICT); UQ (`state_id`, `name`) |
| `parish` | `id INT` (código `EEMMPP`), `municipality_id INT`, `name VARCHAR(80)` | FK `municipality` (RESTRICT); UQ (`municipality_id`, `name`) |
| `industry` | `id CHAR(36)`, `code VARCHAR(20)`, `name VARCHAR(120)`, `active BOOLEAN DEFAULT true`, `created_at DATETIME(3)`, `updated_at DATETIME(3)` | PK `id`; UQ `code`; UQ `name` |
| `terms_version` | `id CHAR(36)`, `version VARCHAR(20)`, `document_url VARCHAR(500)`, `content_hash CHAR(64)`, `published_at DATETIME(3)`, `created_at DATETIME(3)` | PK `id`; UQ `version`; INDEX `published_at` |

- Sin `updated_at` en `terms_version` (inmutable) ni timestamps en las tablas geográficas (datos de referencia).
- Nombres de constraint estables: `industry_code_key`, `industry_name_key`, `terms_version_version_key` (los usa el
  repositorio para saber qué campo chocó en `P2002`).
- La intercalación de `industry.name` debe ser `_ci` y sin acentos (`utf8mb4_unicode_ci` o `utf8mb4_0900_ai_ci`): UQ
  insensible a mayúsculas y acentos. Revisar en el SQL.

## Archivos a crear/modificar
- [x] `prisma/schema.prisma` (modificado)
- [x] `prisma/migrations/<timestamp>_platform_catalogs/migration.sql` (nuevo, generado con `pnpm db:migrate:new platform_catalogs` y revisado)

## Criterios de aceptación
- [x] **AC-1** — Las 3 tablas geográficas existen con las FK y UQ de la tabla.
- [x] **AC-8** — Insertar a mano dos `industry` con `name` `'Construcción'` y `'construccion'` falla por `industry_name_key`.
- [x] **AC-11** — `terms_version` no tiene `updated_at`; `version` es única.
- [x] `pnpm db:generate` compila y `pnpm check` en verde.

## Fuera de alcance
- Datos geográficos (T10), repositorios.

## Verificación
```bash
pnpm test:infra:up
DATABASE_URL=mysql://root:test@127.0.0.1:3307/core_test pnpm db:migrate:deploy
pnpm check
pnpm test:e2e
pnpm test:infra:down
```

## Handoff
Modelos `State`, `Municipality`, `Parish`, `Industry`, `TermsVersion` creados en `schema.prisma`. Migración `20261106115520_platform_catalogs` generada y probada sobre MySQL 8.4; verificado rechazo por `industry_name_key` insensible a acentos/mayúsculas (AC-8) y unicidad en `terms_version.version` (AC-11). Todo verde en `pnpm check` y `pnpm test:e2e`. Desbloquea T10, T12 y T13.
