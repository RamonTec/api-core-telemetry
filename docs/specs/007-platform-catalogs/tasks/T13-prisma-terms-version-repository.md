---
id: 007-T13
status: done           # todo | doing | blocked | done
depends_on: [007-T02, 007-T08]
covers: [AC-11, AC-12, AC-13, AC-15]
---

# 007-T13 — Repositorio Prisma de términos

## Objetivo
`TermsVersionRepositoryPort` está implementado contra MySQL: guarda versiones inmutables y resuelve la vigente.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/application/ports/terms-version-repository.port.ts`
- `src/modules/catalogs/domain/terms-version.ts`
- `src/modules/catalogs/domain/errors.ts`
- `src/shared/infrastructure/database/prisma.service.ts`
- `src/modules/catalogs/infrastructure/outbound/prisma-industry.repository.ts` (patrón de `P2002`)

## Contrato
```ts
// src/modules/catalogs/infrastructure/outbound/prisma-terms-version.repository.ts
export class PrismaTermsVersionRepository implements TermsVersionRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}   // prisma.client
  findCurrent(): Promise<TermsVersion | null>;   // orderBy [{ publishedAt: 'desc' }, { id: 'desc' }], first
  listAll(): Promise<TermsVersion[]>;            // mismo orden
  create(version: TermsVersion): Promise<void>;  // P2002 en 'terms_version_version_key' → TermsVersionAlreadyExistsError
}
// Sin update ni delete: las versiones son inmutables. Mapper: TermsVersion.restore(...)
```
Test de integración `prisma-terms-version.repository.e2e-spec.ts` junto al repositorio; limpia `terms_version` en
`beforeEach`.

## Archivos a crear/modificar
- [x] `src/modules/catalogs/infrastructure/outbound/prisma-terms-version.repository.ts` (nuevo) + `.e2e-spec.ts`

## Criterios de aceptación
- [x] **AC-11** — `create` + `listAll` conserva todos los campos y `publishedAt` con milisegundos.
- [x] **AC-12** — Misma `version` dos veces → `TermsVersionAlreadyExistsError`; una sola fila.
- [x] **AC-13** — Con tres versiones de fechas distintas, `findCurrent` devuelve la más reciente; con dos de igual
  `publishedAt`, la de id mayor. Tabla vacía → `null`.
- [x] **AC-15** — `listAll` va de más reciente a más antigua.

## Fuera de alcance
- HTTP, aviso a tenants.

## Verificación
```bash
pnpm test:infra:up
pnpm test:e2e
pnpm check
```

## Handoff
PrismaTermsVersionRepository implementa TermsVersionRepositoryPort ordenando versiones por publishedAt desc e id desc como desempate, traduciendo violaciones P2002 a TermsVersionAlreadyExistsError. Tests e2e con 6 aserciones cubren AC-11, AC-12, AC-13 y AC-15. Desbloquea T17.
