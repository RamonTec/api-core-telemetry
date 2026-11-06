---
id: 007-T11
status: done           # todo | doing | blocked | done
depends_on: [007-T03, 007-T10]
covers: [AC-1, AC-2, AC-3, AC-5]
---

# 007-T11 — Repositorio Prisma de geografía

## Objetivo
`GeographyRepositoryPort` está implementado contra MySQL con los datos reales del CNE.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/application/ports/geography-repository.port.ts`
- `src/modules/catalogs/domain/geography.ts`
- `src/shared/infrastructure/database/prisma.service.ts`
- `prisma/data/README.md` (totales)
- `test/support/test-env.ts`

## Contrato
```ts
// src/modules/catalogs/infrastructure/outbound/prisma-geography.repository.ts
export class PrismaGeographyRepository implements GeographyRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}   // usa prisma.client (sin tenant: datos de plataforma)
  listStates(): Promise<State[]>;                                      // orderBy name asc
  listMunicipalities(stateId: number): Promise<Municipality[] | null>; // null si el estado no existe
  listParishes(municipalityId: number): Promise<Parish[] | null>;      // null si el municipio no existe
  findParish(parishId: number): Promise<ParishDetail | null>;          // include municipality → state
}
```
Mapper en el propio archivo: modelos Prisma → tipos de dominio (nunca devolver tipos de Prisma).

Test de integración contra MySQL: `prisma-geography.repository.e2e-spec.ts` junto al repositorio (lo recoge
`vitest.config.e2e.ts`, cuya global setup aplica las migraciones). Solo lectura: no limpia tablas.

## Archivos a crear/modificar
- [x] `src/modules/catalogs/infrastructure/outbound/prisma-geography.repository.ts` (nuevo) + `.e2e-spec.ts`

## Criterios de aceptación
- [x] **AC-1** — `listStates()` devuelve tantos estados como dice el README, incluido `VE-W`.
- [x] **AC-2** — Los estados vienen ordenados por nombre.
- [x] **AC-3** — `listMunicipalities` del Distrito Capital → solo Libertador; `listParishes(Libertador)` → 22, por
  nombre; ids inexistentes → `null`.
- [x] **AC-5** — `findParish` devuelve parroquia, municipio y estado correctos; id inexistente → `null`.

## Fuera de alcance
- HTTP, caché.

## Verificación
```bash
pnpm test:infra:up
pnpm test:e2e
pnpm check
```

## Handoff
PrismaGeographyRepository implementa GeographyRepositoryPort mapeando modelos Prisma a tipos de dominio sobre MySQL real sin tenant (datos de plataforma). Tests e2e con 8 aserciones cubren AC-1, AC-2, AC-3 y AC-5. Desbloquea T17.
