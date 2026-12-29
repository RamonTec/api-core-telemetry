---
id: 007-T12
status: done           # todo | doing | blocked | done
depends_on: [007-T02, 007-T08]
covers: [AC-6, AC-7, AC-8, AC-9]
---

# 007-T12 — Repositorio Prisma de rubros

## Objetivo
`IndustryRepositoryPort` está implementado contra MySQL y traduce las violaciones de unicidad a errores de dominio.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/application/ports/industry-repository.port.ts`
- `src/modules/catalogs/domain/industry.ts`
- `src/modules/catalogs/domain/errors.ts`
- `src/shared/infrastructure/database/prisma.service.ts`
- `test/support/test-env.ts`

## Contrato
```ts
// src/modules/catalogs/infrastructure/outbound/prisma-industry.repository.ts
export class PrismaIndustryRepository implements IndustryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}   // prisma.client
  listActive(): Promise<Industry[]>;               // where active, orderBy name
  listAll(): Promise<Industry[]>;                  // orderBy name
  findById(id: string): Promise<Industry | null>;
  create(industry: Industry): Promise<void>;
  update(industry: Industry): Promise<void>;       // actualiza name y active; nunca code ni borra
}
// Prisma.PrismaClientKnownRequestError con code 'P2002':
//   constraint/target 'industry_code_key' → IndustryAlreadyExistsError('code')
//   constraint/target 'industry_name_key' → IndustryAlreadyExistsError('name')
//   otro error → se relanza tal cual
// Mapper: Industry.restore({ id, code, name, active })
```
Test de integración `prisma-industry.repository.e2e-spec.ts` junto al repositorio; limpia `industry` en `beforeEach`.

## Archivos a crear/modificar
- [x] `src/modules/catalogs/infrastructure/outbound/prisma-industry.repository.ts` (nuevo) + `.e2e-spec.ts`

## Criterios de aceptación
- [x] **AC-6** — `listActive` excluye inactivos y ordena por nombre; `listAll` los incluye.
- [x] **AC-7** — `create` + `findById` devuelve el mismo rubro activo.
- [x] **AC-8** — Crear `'Construcción'` y luego `'CONSTRUCCION'` → `IndustryAlreadyExistsError('name')`; mismo código →
  `('code')`; la tabla queda con una fila.
- [x] **AC-9** — `update` con `active: false` persiste y `findById` lo sigue devolviendo.

## Fuera de alcance
- Auditoría (en el caso de uso), HTTP.

## Verificación
```bash
pnpm test:infra:up
pnpm test:e2e
pnpm check
```

## Handoff
PrismaIndustryRepository implementa IndustryRepositoryPort traduciendo violaciones P2002 de MySQL/driverAdapter a IndustryAlreadyExistsError('code' | 'name') y mapeando mediante Industry.restore. Tests e2e con 7 aserciones cubren AC-6 a AC-9. Desbloquea T17.
