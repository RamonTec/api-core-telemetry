---
id: 007-T06
status: done           # todo | doing | blocked | done
depends_on: [007-T05]
covers: [AC-9, AC-10]
---

# 007-T06 — Caso de uso de editar rubro

## Objetivo
El operador renombra, desactiva o reactiva un rubro, auditado; un rubro nunca se borra.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/application/use-cases/create-industry.use-case.ts` (patrón de auditoría a seguir)
- `src/modules/catalogs/application/ports/__fakes__/industry-repository.fake.ts`
- `src/modules/catalogs/domain/industry.ts`
- `src/modules/catalogs/domain/errors.ts`

## Contrato
```ts
// src/modules/catalogs/application/use-cases/update-industry.use-case.ts
export interface UpdateIndustryDeps {
  readonly industries: IndustryRepositoryPort; readonly audit: AuditLogPort; readonly clock: ClockPort;
}
export class UpdateIndustryUseCase {
  constructor(private readonly deps: UpdateIndustryDeps) {}
  execute(input: { actor: Actor; industryId: string; name?: string; active?: boolean }): Promise<Industry>;
}
// runAudited op 'catalogs.industry.update', fields { industryId }:
//  1. actor no operador → NotPlatformOperatorError
//  2. findById → null → IndustryNotFoundError(industryId)
//  3. name !== undefined → rename(name); active !== undefined → setActive(active)
//  4. industries.update(updated); devuelve updated
// success 'updated'; failure 'forbidden' | 'not_found' | 'invalid' | 'conflict' | 'error'
```

## Archivos a crear/modificar
- [x] `src/modules/catalogs/application/use-cases/update-industry.use-case.ts` (nuevo) + `.spec.ts`

## Criterios de aceptación
- [x] **AC-9** — Renombrar, desactivar y reactivar se aplican y auditan (`updated`); un rubro desactivado sigue apareciendo en `findById` y `listAll`.
- [x] **AC-9** — Id inexistente → `IndustryNotFoundError` (`not_found`); renombrar a un nombre de otro rubro → `IndustryAlreadyExistsError` (`conflict`) sin cambios.
- [x] **AC-10** — Actor `tenant-user` → `NotPlatformOperatorError` (`forbidden`).

## Fuera de alcance
- Cambiar el código del rubro (inmutable), HTTP (T16).

## Verificación
```bash
pnpm vitest run src/modules/catalogs/application
pnpm check
```

## Handoff
Caso de uso `UpdateIndustryUseCase` implementado y auditado con `runAudited`. Permite renombrar y alternar estado activo/inactivo validando permisos del operador. Habilitado T16 una vez implementados los demás use cases y adaptadores.
