---
id: 007-T02
status: done           # todo | doing | blocked | done
depends_on: [007-T01]
covers: [AC-11, AC-12]
---

# 007-T02 — Dominio de términos y ports de rubros y términos

## Objetivo
Existe la entidad `TermsVersion` con sus invariantes y las interfaces de persistencia de rubros y de términos.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/domain/industry.ts`
- `src/shared/domain/validation.error.ts`
- `docs/standards/coding.md`
- `docs/standards/architecture.md`

## Contrato
```ts
// src/modules/catalogs/domain/terms-version.ts — inmutable
export class TermsVersion {
  static publish(props: { id: string; version: string; documentUrl: string; contentHash: string; publishedAt: Date }): TermsVersion;
  static restore(props: { id: string; version: string; documentUrl: string; contentHash: string; publishedAt: Date }): TermsVersion;
  readonly id: string; readonly version: string; readonly documentUrl: string;
  readonly contentHash: string; readonly publishedAt: Date;
}
// Invariantes (publish y restore) → ValidationError([{ path, message }]):
//  version: trim; 1..20                                   path 'version'
//  documentUrl: URL absoluta con protocolo https:; ≤ 500  path 'documentUrl'
//  contentHash: /^[0-9a-f]{64}$/ (SHA-256 hex minúsculas) path 'contentHash'

// src/modules/catalogs/application/ports/industry-repository.port.ts
export const INDUSTRY_REPOSITORY_PORT = Symbol('IndustryRepositoryPort');
export interface IndustryRepositoryPort {
  listActive(): Promise<Industry[]>;                 // ordenados por nombre
  listAll(): Promise<Industry[]>;                    // activos e inactivos, por nombre
  findById(id: string): Promise<Industry | null>;    // activos e inactivos
  create(industry: Industry): Promise<void>;         // lanza IndustryAlreadyExistsError
  update(industry: Industry): Promise<void>;         // lanza IndustryAlreadyExistsError
}

// src/modules/catalogs/application/ports/terms-version-repository.port.ts
export const TERMS_VERSION_REPOSITORY_PORT = Symbol('TermsVersionRepositoryPort');
export interface TermsVersionRepositoryPort {
  findCurrent(): Promise<TermsVersion | null>;       // publishedAt desc, id desc; null si no hay
  listAll(): Promise<TermsVersion[]>;                // mismo orden
  create(version: TermsVersion): Promise<void>;      // lanza TermsVersionAlreadyExistsError
}
```

## Archivos a crear/modificar
- [x] `src/modules/catalogs/domain/terms-version.ts` (nuevo) + `terms-version.spec.ts`
- [x] `src/modules/catalogs/application/ports/industry-repository.port.ts` (nuevo)
- [x] `src/modules/catalogs/application/ports/terms-version-repository.port.ts` (nuevo)

## Criterios de aceptación
- [x] **AC-11** — `TermsVersion.publish` con datos válidos conserva `publishedAt` y los valores (versión recortada).
- [x] **AC-12** — URL `http://…`, URL relativa o de más de 500 → path `documentUrl`; huella con mayúsculas, de 63/65 caracteres o no hex → path `contentHash`; versión vacía o > 20 → path `version`.

## Fuera de alcance
- Fakes de los ports (los crea el task del caso de uso que los usa: T05, T07).

## Verificación
```bash
pnpm vitest run src/modules/catalogs/domain
pnpm check
```

## Handoff
Entidad `TermsVersion` implementada con validación de invariantes. Ports `IndustryRepositoryPort` y `TermsVersionRepositoryPort` definidos con sus tokens `Symbol`. Habilitados T05 y T07.
