---
id: 007-T17
status: done           # todo | doing | blocked | done
depends_on: [007-T11, 007-T12, 007-T13, 007-T15]
covers: [AC-2, AC-3, AC-6, AC-13]
---

# 007-T17 — Wiring del módulo y contrato de las rutas públicas

## Objetivo
La aplicación expone las 6 rutas públicas de `/v1/catalogs`, documentadas en `openapi.yaml` y verificadas por el test
de rutas.

## Contexto (leer SOLO esto)
- `../traccar-adapter/src/modules/group/group.module.ts` (patrón `useFactory` + tokens)
- `src/app.module.ts`
- `src/modules/catalogs/infrastructure/inbound/catalogs.controller.ts`
- `docs/contracts/openapi.yaml`
- `docs/contracts/README.md` (guía de contratos)

## Contrato
```ts
// src/modules/catalogs/catalogs.module.ts
@Module({
  controllers: [CatalogsController],               // PlatformCatalogsController se añade en T18
  providers: [
    { provide: GEOGRAPHY_REPOSITORY_PORT, useFactory: (p: PrismaService) => new PrismaGeographyRepository(p), inject: [PrismaService] },
    { provide: INDUSTRY_REPOSITORY_PORT, useFactory: (p: PrismaService) => new PrismaIndustryRepository(p), inject: [PrismaService] },
    { provide: TERMS_VERSION_REPOSITORY_PORT, useFactory: (p: PrismaService) => new PrismaTermsVersionRepository(p), inject: [PrismaService] },
    { provide: ListStatesUseCase, useFactory: (g: GeographyRepositoryPort) => new ListStatesUseCase(g), inject: [GEOGRAPHY_REPOSITORY_PORT] },
    // … igual: ListMunicipalitiesUseCase, ListParishesUseCase, GetParishUseCase,
    //   ListActiveIndustriesUseCase (INDUSTRY_REPOSITORY_PORT), GetCurrentTermsUseCase (TERMS_VERSION_REPOSITORY_PORT)
  ],
})
export class CatalogsModule {}
// src/app.module.ts: añadir CatalogsModule a imports.
```
OpenAPI (tag `catalogs`), cada operación con `security: []`, `X-Correlation-Id` y respuestas:
- `GET /v1/catalogs/states` → 200 `{ items: State[] }`
- `GET /v1/catalogs/states/{stateId}/municipalities` → 200 `{ items: Municipality[] }`, 400, 404
- `GET /v1/catalogs/municipalities/{municipalityId}/parishes` → 200 `{ items: Parish[] }`, 400, 404
- `GET /v1/catalogs/parishes/{parishId}` → 200 `ParishDetail`, 400, 404
- `GET /v1/catalogs/industries` → 200 `{ items: PublicIndustry[] }`
- `GET /v1/catalogs/terms/current` → 200 `TermsVersion`, 404
Schemas nuevos: `State`, `Municipality`, `Parish`, `ParishDetail`, `PublicIndustry`, `TermsVersion` (campos de los DTOs
de T14, `additionalProperties: false`); respuesta reutilizable `NotFound` con `ErrorBody`. Ids geográficos
`integer, minimum 1, maximum 999999`.

## Archivos a crear/modificar
- [x] `src/modules/catalogs/catalogs.module.ts` (nuevo)
- [x] `src/app.module.ts` (modificado)
- [x] `docs/contracts/openapi.yaml` (modificado)

## Criterios de aceptación
- [x] `test/contracts/routes.spec.ts` y `test/contracts/documents.spec.ts` en verde con las 6 rutas.
- [ ] **AC-2/AC-3/AC-6/AC-13** — Con la app completa (MySQL de test), `GET /v1/catalogs/states` sin token → 200 y
  respuesta conforme al contrato (`checkHttpContract`); prueba mínima añadida a `test/catalogs.e2e-spec.ts` (nuevo).

## Fuera de alcance
- Rutas del operador (T18), batería e2e completa (T19).

## Verificación
```bash
pnpm check
pnpm test:infra:up && pnpm test:e2e
```

## Handoff

- Seis rutas públicas registradas y documentadas en OpenAPI 0.2.0 (AC-2, AC-3, AC-6, AC-13).
- Verificación completa ejecutada por el orquestador en el host (fuera del sandbox de codex):
  `pnpm check` 346/346 en verde y `pnpm test:infra:up && pnpm test:e2e` 48/48 en verde (7 archivos),
  con las migraciones `platform_catalogs` y `venezuela_geography` aplicadas sobre MySQL 8.4 de test.
- `test/catalogs.e2e-spec.ts` comprueba el 200 sin token y valida la respuesta con `checkHttpContract`.
- Rutas del operador y su contrato → T18; batería e2e completa → T19.
