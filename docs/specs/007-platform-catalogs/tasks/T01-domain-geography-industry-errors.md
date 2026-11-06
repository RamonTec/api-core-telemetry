---
id: 007-T01
status: done           # todo | doing | blocked | done
depends_on: []
covers: [AC-7, AC-8, AC-9]
---

# 007-T01 — Dominio: geografía, rubro y errores del módulo

## Objetivo
El módulo `catalogs` tiene sus tipos geográficos, la entidad `Industry` con sus invariantes y todos sus errores de dominio.

## Contexto (leer SOLO esto)
- `src/shared/domain/domain-error.ts`
- `src/shared/domain/validation.error.ts`
- `docs/standards/coding.md`
- `docs/standards/architecture.md`

## Contrato
```ts
// src/modules/catalogs/domain/geography.ts — solo tipos
export interface State { readonly id: number; readonly isoCode: string; readonly name: string }
export interface Municipality { readonly id: number; readonly stateId: number; readonly name: string }
export interface Parish { readonly id: number; readonly municipalityId: number; readonly name: string }
export interface ParishDetail { readonly parish: Parish; readonly municipality: Municipality; readonly state: State }

// src/modules/catalogs/domain/industry.ts — inmutable; los cambios devuelven otra instancia
export class Industry {
  static create(props: { id: string; code: string; name: string }): Industry;            // active = true
  static restore(props: { id: string; code: string; name: string; active: boolean }): Industry;
  readonly id: string; readonly code: string; readonly name: string; readonly active: boolean;
  rename(name: string): Industry;
  setActive(active: boolean): Industry;
}
// Invariantes (create, restore y rename) → ValidationError([{ path, message }]):
//  code: trim; 1..20; /^[0-9A-Z.-]+$/ (código de actividad económica del SENIAT)   path 'code'
//  name: trim y colapsa espacios internos a uno; 2..120                           path 'name'

// src/modules/catalogs/domain/errors.ts — todos `extends DomainError`, mensajes públicos en inglés
export class StateNotFoundError extends DomainError { readonly code = 'NOT_FOUND'; constructor(stateId: number) }
export class MunicipalityNotFoundError extends DomainError { readonly code = 'NOT_FOUND'; constructor(municipalityId: number) }
export class ParishNotFoundError extends DomainError { readonly code = 'NOT_FOUND'; constructor(parishId: number) }
export class IndustryNotFoundError extends DomainError { readonly code = 'NOT_FOUND'; constructor(industryId: string) }
export class NoCurrentTermsError extends DomainError { readonly code = 'NOT_FOUND'; constructor() }
export class IndustryAlreadyExistsError extends DomainError { readonly code = 'CONFLICT'; constructor(readonly field: 'code' | 'name') }
export class TermsVersionAlreadyExistsError extends DomainError { readonly code = 'CONFLICT'; constructor(version: string) }
export class NotPlatformOperatorError extends DomainError { readonly code = 'FORBIDDEN'; constructor() }
```

## Archivos a crear/modificar
- [x] `src/modules/catalogs/domain/geography.ts` (nuevo)
- [x] `src/modules/catalogs/domain/industry.ts` (nuevo) + `industry.spec.ts`
- [x] `src/modules/catalogs/domain/errors.ts` (nuevo) + `errors.spec.ts`

## Criterios de aceptación
- [x] **AC-7** — `Industry.create` con código y nombre válidos devuelve un rubro activo con los valores recortados.
- [x] **AC-8** — Código vacío, con minúsculas o caracteres fuera de `[0-9A-Z.-]`, o de más de 20 → `ValidationError` con path `code`; nombre de menos de 2 o más de 120 tras recortar → path `name`. `"  Transporte   de carga "` queda `"Transporte de carga"`.
- [x] **AC-9** — `rename` y `setActive` devuelven una instancia nueva con el cambio y no mutan la original; `rename` valida igual que `create`.
- [x] Cada error tiene el `code` del contrato y `name` igual a su clase.

## Fuera de alcance
- Términos (T02), ports y casos de uso.

## Verificación
```bash
pnpm vitest run src/modules/catalogs/domain
pnpm check
```

## Handoff
Tipos de geografía (`State`, `Municipality`, `Parish`, `ParishDetail`), entidad `Industry` con invariantes completas y todos los errores del módulo definidos en `src/modules/catalogs/domain/`. T02 y T03 pueden continuar directamente.
