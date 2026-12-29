---
id: 007-T04
status: done           # todo | doing | blocked | done
depends_on: [007-T03]
covers: [AC-3, AC-4, AC-5]
---

# 007-T04 — Casos de uso de parroquias

## Objetivo
Se pueden listar las parroquias de un municipio y consultar una parroquia con su municipio y estado.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/application/ports/geography-repository.port.ts`
- `src/modules/catalogs/application/ports/__fakes__/geography-repository.fake.ts`
- `src/modules/catalogs/application/use-cases/list-municipalities.use-case.ts` (patrón a seguir)
- `src/modules/catalogs/domain/errors.ts`

## Contrato
```ts
// src/modules/catalogs/application/use-cases/list-parishes.use-case.ts
export class ListParishesUseCase {
  constructor(private readonly geography: GeographyRepositoryPort) {}
  execute(input: { municipalityId: number }): Promise<Parish[]>;   // null → MunicipalityNotFoundError(municipalityId)
}
// src/modules/catalogs/application/use-cases/get-parish.use-case.ts
export class GetParishUseCase {
  constructor(private readonly geography: GeographyRepositoryPort) {}
  execute(input: { parishId: number }): Promise<ParishDetail>;     // null → ParishNotFoundError(parishId)
}
```

## Archivos a crear/modificar
- [x] `src/modules/catalogs/application/use-cases/list-parishes.use-case.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/application/use-cases/get-parish.use-case.ts` (nuevo) + `.spec.ts`

## Criterios de aceptación
- [x] **AC-3** — Devuelve solo las parroquias del municipio pedido, ordenadas por nombre.
- [x] **AC-4** — Municipio inexistente → `MunicipalityNotFoundError` (`NOT_FOUND`).
- [x] **AC-5** — `GetParishUseCase` devuelve parroquia, municipio y estado; parroquia inexistente → `ParishNotFoundError`.

## Fuera de alcance
- Adaptador Prisma (T11), HTTP (T15).

## Verificación
```bash
pnpm vitest run src/modules/catalogs/application
pnpm check
```

## Handoff
Casos de uso `ListParishesUseCase` y `GetParishUseCase` completados y testeados con `FakeGeographyRepository`. Habilitado T15 cuando concluyan los restantes prerrequisitos.
