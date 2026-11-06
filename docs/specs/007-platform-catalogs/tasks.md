---
spec: 007-platform-catalogs
---

# 007 — Tasks

| Task | Título | Depende de | Estado |
|------|--------|-----------|--------|
| T01 | Dominio: geografía, rubro y errores del módulo | — | done |
| T02 | Dominio de términos y ports de rubros y términos | T01 | done |
| T03 | Port geográfico y casos de uso de estados y municipios | T01 | done |
| T04 | Casos de uso de parroquias | T03 | todo |
| T05 | Casos de uso de listar y crear rubros | T02 | todo |
| T06 | Caso de uso de editar rubro | T05 | todo |
| T07 | Casos de uso de términos | T02 | todo |
| T08 | Esquema Prisma y migración DDL de los catálogos | — | todo |
| T09 | Descargar la DPT del CNE a `prisma/data/` | — | todo |
| T10 | Script generador y migración de datos geográficos | T08, T09 | todo |
| T11 | Repositorio Prisma de geografía | T03, T10 | todo |
| T12 | Repositorio Prisma de rubros | T02, T08 | todo |
| T13 | Repositorio Prisma de términos | T02, T08 | todo |
| T14 | DTOs: schemas zod de entrada y mappers de salida | T01, T02 | todo |
| T15 | Controller público `/v1/catalogs` | T04, T05, T07, T14 | todo |
| T16 | Controller del operador `/v1/platform` | T06, T07, T14 | todo |
| T17 | Wiring del módulo y contrato de las rutas públicas | T11, T12, T13, T15 | todo |
| T18 | Wiring y contrato de las rutas del operador | T16, T17 | todo |
| T19 | E2E de catálogos | T18 | todo |

Paralelizables: T08 y T09 desde el inicio; T03/T04 en paralelo con T02 → T05–T07; T12 y T13 en paralelo.

## Cobertura AC → tasks
| AC | Tasks |
|----|-------|
| AC-1 | T08, T09, T10, T11, T19 |
| AC-2 | T03, T11, T15, T17, T19 |
| AC-3 | T03, T04, T11, T15, T17, T19 |
| AC-4 | T03, T04, T15, T19 |
| AC-5 | T04, T11, T15, T19 |
| AC-6 | T05, T12, T15, T17, T19 |
| AC-7 | T01, T05, T12, T16, T18, T19 |
| AC-8 | T01, T05, T08, T12, T14, T19 |
| AC-9 | T01, T06, T12, T16, T19 |
| AC-10 | T05, T06, T16, T18, T19 |
| AC-11 | T02, T07, T08, T13, T16, T19 |
| AC-12 | T02, T07, T13, T14, T16, T19 |
| AC-13 | T07, T13, T15, T17, T19 |
| AC-14 | T07, T15, T19 |
| AC-15 | T07, T13, T16, T18, T19 |

## Checklist de cierre del spec
- [ ] Todos los tasks en `done` con `## Handoff` relleno
- [ ] Cada AC del spec tiene al menos un test `it('AC-n: …')` en verde
- [ ] `pnpm check` y `pnpm test:e2e` en verde
- [ ] Variables de entorno nuevas documentadas (README) y añadidas a `test/support/test-env.ts` (no se espera ninguna)
- [ ] ADRs/skills afectados actualizados (`pnpm sdd:sync` si cambió un skill)
- [ ] `spec.md` → `status: done` y fila del `ROADMAP.md` actualizada
- [ ] PR abierto con la lista de tasks y la matriz AC → tasks
