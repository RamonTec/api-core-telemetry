---
id: 007-T03
status: done           # todo | doing | blocked | done
depends_on: [007-T01]
covers: [AC-2, AC-3, AC-4]
---

# 007-T03 — Port geográfico y casos de uso de estados y municipios

## Objetivo
Se pueden listar los estados y los municipios de un estado; un estado inexistente da `StateNotFoundError`.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/domain/geography.ts`
- `src/modules/catalogs/domain/errors.ts`
- `src/shared/application/ports/__fakes__/clock.fake.ts` (estilo de fake escrito a mano)
- `docs/standards/testing.md`

## Contrato
```ts
// src/modules/catalogs/application/ports/geography-repository.port.ts
export const GEOGRAPHY_REPOSITORY_PORT = Symbol('GeographyRepositoryPort');
export interface GeographyRepositoryPort {
  listStates(): Promise<State[]>;                                      // por nombre
  listMunicipalities(stateId: number): Promise<Municipality[] | null>; // null = estado inexistente
  listParishes(municipalityId: number): Promise<Parish[] | null>;      // null = municipio inexistente
  findParish(parishId: number): Promise<ParishDetail | null>;
}

// src/modules/catalogs/application/use-cases/list-states.use-case.ts
export class ListStatesUseCase {
  constructor(private readonly geography: GeographyRepositoryPort) {}
  execute(): Promise<State[]>;
}
// src/modules/catalogs/application/use-cases/list-municipalities.use-case.ts
export class ListMunicipalitiesUseCase {
  constructor(private readonly geography: GeographyRepositoryPort) {}
  execute(input: { stateId: number }): Promise<Municipality[]>;        // null → throw new StateNotFoundError(stateId)
}

// src/modules/catalogs/application/ports/__fakes__/geography-repository.fake.ts
export class FakeGeographyRepository implements GeographyRepositoryPort {
  constructor(data?: { states?: State[]; municipalities?: Municipality[]; parishes?: Parish[] });
  // ordena por nombre igual que el adaptador real
}
```
Casos de uso: clases TS planas, sin decoradores ni auditoría (solo lectura).

## Archivos a crear/modificar
- [x] `src/modules/catalogs/application/ports/geography-repository.port.ts` (nuevo)
- [x] `src/modules/catalogs/application/use-cases/list-states.use-case.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/application/use-cases/list-municipalities.use-case.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/application/ports/__fakes__/geography-repository.fake.ts` (nuevo, soporte de test) + `.spec.ts`

## Criterios de aceptación
- [x] **AC-2** — `ListStatesUseCase` devuelve los estados ordenados por nombre.
- [x] **AC-3** — `ListMunicipalitiesUseCase` devuelve solo los municipios de ese estado, ordenados por nombre (con datos de dos estados en el fake).
- [x] **AC-4** — Estado inexistente → `StateNotFoundError` (código `NOT_FOUND`).

## Fuera de alcance
- Parroquias (T04), adaptador Prisma (T11).

## Verificación
```bash
pnpm vitest run src/modules/catalogs/application
pnpm check
```

## Handoff
Port `GeographyRepositoryPort`, fake `FakeGeographyRepository` y use cases `ListStatesUseCase` y `ListMunicipalitiesUseCase` implementados con ordenamiento y manejo de `StateNotFoundError`. Habilitado T04.
