---
id: 007-T07
status: done           # todo | doing | blocked | done
depends_on: [007-T02]
covers: [AC-11, AC-12, AC-13, AC-14, AC-15]
---

# 007-T07 — Casos de uso de términos

## Objetivo
El operador publica versiones de términos (vigentes de inmediato) y las lista; cualquiera obtiene la vigente.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/application/ports/terms-version-repository.port.ts`
- `src/modules/catalogs/domain/terms-version.ts`
- `src/modules/catalogs/domain/errors.ts`
- `src/shared/application/run-audited.ts`
- `src/shared/application/ports/__fakes__/clock.fake.ts` (y `audit-log.fake.ts`, `id-generator.fake.ts` en la misma carpeta)

## Contrato
```ts
// get-current-terms.use-case.ts
export class GetCurrentTermsUseCase {
  constructor(private readonly terms: TermsVersionRepositoryPort) {}
  execute(): Promise<TermsVersion>;                       // null → NoCurrentTermsError
}
// list-terms-versions.use-case.ts
export class ListTermsVersionsUseCase {
  constructor(private readonly terms: TermsVersionRepositoryPort) {}
  execute(input: { actor: Actor }): Promise<{ versions: TermsVersion[]; currentId: string | null }>;
  // no operador → NotPlatformOperatorError; currentId = versions[0]?.id ?? null
}
// publish-terms-version.use-case.ts
export interface PublishTermsVersionDeps {
  readonly terms: TermsVersionRepositoryPort;
  readonly audit: AuditLogPort; readonly clock: ClockPort; readonly ids: IdGeneratorPort;
}
export class PublishTermsVersionUseCase {
  constructor(private readonly deps: PublishTermsVersionDeps) {}
  execute(input: { actor: Actor; version: string; documentUrl: string; contentHash: string }): Promise<TermsVersion>;
}
// runAudited op 'catalogs.terms.publish', fields { version }:
//  1. no operador → NotPlatformOperatorError
//  2. TermsVersion.publish({ id: ids.next(), version, documentUrl, contentHash, publishedAt: clock.nowDate() })
//  3. terms.create(v); devuelve v
// success { result: 'published', fields: { termsVersionId } }; failure 'forbidden' | 'invalid' | 'conflict' | 'error'

// src/modules/catalogs/application/ports/__fakes__/terms-version-repository.fake.ts
export class FakeTermsVersionRepository implements TermsVersionRepositoryPort {
  readonly items: TermsVersion[];   // create lanza TermsVersionAlreadyExistsError si version ya existe
}
```

## Archivos a crear/modificar
- [x] `src/modules/catalogs/application/use-cases/get-current-terms.use-case.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/application/use-cases/list-terms-versions.use-case.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/application/use-cases/publish-terms-version.use-case.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/application/ports/__fakes__/terms-version-repository.fake.ts` (nuevo, soporte de test) + `.spec.ts`

## Criterios de aceptación
- [x] **AC-11** — Publicar guarda la versión con `publishedAt` = `clock.nowDate()` y la audita (`published`, sin `tenantId`).
- [x] **AC-12** — Versión repetida → `TermsVersionAlreadyExistsError` (`conflict`); URL/huella inválidas → `ValidationError` (`invalid`); nada guardado.
- [x] **AC-13** — Tras publicar v1 y luego v2 (reloj avanzado), `GetCurrentTermsUseCase` devuelve v2.
- [x] **AC-14** — Sin versiones → `NoCurrentTermsError` (`NOT_FOUND`).
- [x] **AC-15** — Lista de más reciente a más antigua con `currentId` de la primera; actor `tenant-user` → `NotPlatformOperatorError`.

## Fuera de alcance
- Aviso a tenants de una versión nueva (spec 015), Prisma (T13), HTTP.

## Verificación
```bash
pnpm vitest run src/modules/catalogs/application
pnpm check
```

## Handoff
Casos de uso `GetCurrentTermsUseCase`, `ListTermsVersionsUseCase` y `PublishTermsVersionUseCase` (con auditoría `runAudited`) implementados con `FakeTermsVersionRepository`. Habilitados T15 y T16 cuando concluyan sus restantes prerrequisitos.
