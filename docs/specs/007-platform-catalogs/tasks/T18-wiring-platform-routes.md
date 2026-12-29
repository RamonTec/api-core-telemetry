---
id: 007-T18
status: done           # todo | doing | blocked | done
depends_on: [007-T16, 007-T17]
covers: [AC-7, AC-10, AC-15]
---

# 007-T18 — Wiring y contrato de las rutas del operador

## Objetivo
La aplicación expone las 5 rutas de `/v1/platform` solo al operador de plataforma, documentadas en `openapi.yaml`.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/catalogs.module.ts`
- `src/modules/catalogs/infrastructure/inbound/platform-catalogs.controller.ts`
- `docs/contracts/openapi.yaml`
- `docs/contracts/README.md`

## Contrato
```ts
// catalogs.module.ts: controllers += PlatformCatalogsController; providers +=
{ provide: ListIndustriesUseCase, useFactory: (r) => new ListIndustriesUseCase(r), inject: [INDUSTRY_REPOSITORY_PORT] },
{ provide: CreateIndustryUseCase, useFactory: (r, a, c, i) => new CreateIndustryUseCase({ industries: r, audit: a, clock: c, ids: i }),
  inject: [INDUSTRY_REPOSITORY_PORT, AUDIT_LOG_PORT, CLOCK_PORT, ID_GENERATOR_PORT] },
{ provide: UpdateIndustryUseCase, useFactory: (r, a, c) => new UpdateIndustryUseCase({ industries: r, audit: a, clock: c }),
  inject: [INDUSTRY_REPOSITORY_PORT, AUDIT_LOG_PORT, CLOCK_PORT] },
{ provide: ListTermsVersionsUseCase, useFactory: (t) => new ListTermsVersionsUseCase(t), inject: [TERMS_VERSION_REPOSITORY_PORT] },
{ provide: PublishTermsVersionUseCase, useFactory: (t, a, c, i) => new PublishTermsVersionUseCase({ terms: t, audit: a, clock: c, ids: i }),
  inject: [TERMS_VERSION_REPOSITORY_PORT, AUDIT_LOG_PORT, CLOCK_PORT, ID_GENERATOR_PORT] },
// AUDIT_LOG_PORT, CLOCK_PORT, ID_GENERATOR_PORT vienen de AuditModule (@Global), en src/shared/application/ports/.
```
OpenAPI (tag `platform`), cada operación con `security: [keycloak: []]`, `x-required-roles: [platform-operator]`,
respuestas 401 y 403 reutilizables:
- `GET /v1/platform/industries` → 200 `{ items: Industry[] }`
- `POST /v1/platform/industries` body `CreateIndustry` → 201 `Industry`, 400, 409
- `PATCH /v1/platform/industries/{industryId}` body `UpdateIndustry` (`minProperties: 1`) → 200 `Industry`, 400, 404, 409
- `GET /v1/platform/terms-versions` → 200 `{ items: (TermsVersion & { current: boolean })[] }`
- `POST /v1/platform/terms-versions` body `PublishTermsVersion` → 201 `TermsVersion`, 400, 409
Schemas nuevos: `Industry` (`PublicIndustry` + `active`), `CreateIndustry`, `UpdateIndustry`, `PublishTermsVersion`,
`TermsVersionListItem`; respuesta reutilizable `Conflict` con `ErrorBody`. Límites iguales a los zod de T14.

## Archivos a crear/modificar
- [x] `src/modules/catalogs/catalogs.module.ts` (modificado)
- [x] `docs/contracts/openapi.yaml` (modificado)

## Criterios de aceptación
- [x] `test/contracts/routes.spec.ts` verifica las 5 rutas con `x-required-roles: [platform-operator]`.
- [ ] **AC-7/AC-10/AC-15** — Con la app completa, en `test/catalogs.e2e-spec.ts`: operador crea un rubro → 201 conforme
  al contrato; `tenant-admin` → 403.

## Fuera de alcance
- Batería e2e completa (T19).

## Verificación
```bash
pnpm check
pnpm test:infra:up && pnpm test:e2e
```

## Handoff
Las cinco operaciones están conectadas y el contrato OpenAPI 0.3.0 coincide con las rutas y sus roles.
Se amplió `test/catalogs.e2e-spec.ts`, citado en los criterios de aceptación, con el caso 201/403 y la validación de ambas respuestas.
Verificación completa ejecutada por el orquestador en el host (fuera del sandbox de codex): `pnpm check` 346/346
en verde y `pnpm test:e2e` 49/49 en verde (7 archivos) contra MySQL 8.4 de test. Sin desviaciones.
Batería e2e completa de los 15 AC → T19.
