---
id: 007-T05
status: done           # todo | doing | blocked | done
depends_on: [007-T02]
covers: [AC-6, AC-7, AC-8, AC-10]
---

# 007-T05 — Casos de uso de listar y crear rubros

## Objetivo
Se listan los rubros activos (público) y todos (operador), y el operador crea rubros auditados.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/application/ports/industry-repository.port.ts`
- `src/modules/catalogs/domain/industry.ts`
- `src/modules/catalogs/domain/errors.ts`
- `src/shared/application/run-audited.ts`
- `src/shared/application/ports/__fakes__/audit-log.fake.ts` (y en la misma carpeta `clock.fake.ts`, `id-generator.fake.ts`: mismo estilo)

## Contrato
```ts
import type { Actor } from '../../../../shared/application/actor.js';
// Actor = { kind: 'tenant-user'; userId; tenantId; roles } | { kind: 'platform-operator'; userId }

// list-active-industries.use-case.ts
export class ListActiveIndustriesUseCase {
  constructor(private readonly industries: IndustryRepositoryPort) {}
  execute(): Promise<Industry[]>;
}
// list-industries.use-case.ts
export class ListIndustriesUseCase {
  constructor(private readonly industries: IndustryRepositoryPort) {}
  execute(input: { actor: Actor }): Promise<Industry[]>;   // actor.kind !== 'platform-operator' → NotPlatformOperatorError
}
// create-industry.use-case.ts
export interface CreateIndustryDeps {
  readonly industries: IndustryRepositoryPort;
  readonly audit: AuditLogPort; readonly clock: ClockPort; readonly ids: IdGeneratorPort;
}
export class CreateIndustryUseCase {
  constructor(private readonly deps: CreateIndustryDeps) {}
  execute(input: { actor: Actor; code: string; name: string }): Promise<Industry>;
}
// Dentro de runAudited(deps, { op: 'catalogs.industry.create', actor, fields: { code }, success, failure }, run):
//  1. actor no operador → NotPlatformOperatorError
//  2. Industry.create({ id: ids.next(), code, name })
//  3. industries.create(industry); devuelve industry
// success → { result: 'created', fields: { industryId } }
// failure → 'forbidden' | 'invalid' (ValidationError) | 'conflict' (IndustryAlreadyExistsError) | 'error'

// src/modules/catalogs/application/ports/__fakes__/industry-repository.fake.ts
export class FakeIndustryRepository implements IndustryRepositoryPort {
  readonly items: Industry[];   // create/update lanzan IndustryAlreadyExistsError si code o name
                                // (sin distinguir mayúsculas ni acentos) chocan con otro id
}
```

## Archivos a crear/modificar
- [x] `src/modules/catalogs/application/use-cases/list-active-industries.use-case.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/application/use-cases/list-industries.use-case.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/application/use-cases/create-industry.use-case.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/application/ports/__fakes__/industry-repository.fake.ts` (nuevo, soporte de test) + `.spec.ts`

## Criterios de aceptación
- [x] **AC-6** — `ListActiveIndustriesUseCase` devuelve solo activos ordenados por nombre; `ListIndustriesUseCase` incluye inactivos.
- [x] **AC-7** — Crear con datos válidos guarda un rubro activo con id del generador y registra un evento `catalogs.industry.create` / `created` con `actor` = userId del operador y sin `tenantId`.
- [x] **AC-8** — Código o nombre repetido → `IndustryAlreadyExistsError`, nada guardado y evento con `conflict`.
- [x] **AC-10** — Actor `tenant-user` → `NotPlatformOperatorError` en listar todos y en crear (evento `forbidden`).

## Fuera de alcance
- Editar (T06), Prisma (T12), HTTP (T15/T16).

## Verificación
```bash
pnpm vitest run src/modules/catalogs/application
pnpm check
```

## Handoff
Casos de uso `ListActiveIndustriesUseCase`, `ListIndustriesUseCase` y `CreateIndustryUseCase` (auditado con `runAudited`) implementados con `FakeIndustryRepository`. Habilitado T06.
