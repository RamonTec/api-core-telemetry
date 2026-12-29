---
id: 007-T15
status: done           # todo | doing | blocked | done
depends_on: [007-T04, 007-T05, 007-T07, 007-T14]
covers: [AC-2, AC-3, AC-4, AC-5, AC-6, AC-13, AC-14]
---

# 007-T15 — Controller público `/v1/catalogs`

## Objetivo
Las lecturas de catálogos para el formulario de registro responden sin autenticación.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/infrastructure/inbound/dto/geography.dto.ts` (y `industry.dto.ts`, `terms-version.dto.ts` en la misma carpeta)
- `src/shared/infrastructure/auth/auth.decorators.ts`
- `src/shared/infrastructure/http/zod-validation.pipe.ts`
- `../traccar-adapter/src/modules/group/infrastructure/inbound/group.controller.ts` (+ su `.spec.ts`: patrón de test)
- `src/shared/infrastructure/http/http-exception.filter.ts`

## Contrato
```ts
// src/modules/catalogs/infrastructure/inbound/catalogs.controller.ts
// @Public() en la clase: datos de plataforma, solo lectura, sin datos personales; los usa el autoregistro (design 007).
@Controller('v1/catalogs')
export class CatalogsController {
  constructor(
    private readonly listStates: ListStatesUseCase,
    private readonly listMunicipalities: ListMunicipalitiesUseCase,
    private readonly listParishes: ListParishesUseCase,
    private readonly getParish: GetParishUseCase,
    private readonly listActiveIndustries: ListActiveIndustriesUseCase,
    private readonly getCurrentTerms: GetCurrentTermsUseCase,
  ) {}
  @Get('states')                                    states(): Promise<{ items: StateDto[] }>;
  @Get('states/:stateId/municipalities')            municipalities(@Param(pipe) p): Promise<{ items: MunicipalityDto[] }>;
  @Get('municipalities/:municipalityId/parishes')   parishes(@Param(pipe) p): Promise<{ items: ParishDto[] }>;
  @Get('parishes/:parishId')                        parish(@Param(pipe) p): Promise<ParishDetailDto>;
  @Get('industries')                                industries(): Promise<{ items: PublicIndustryDto[] }>;
  @Get('terms/current')                             currentTerms(): Promise<TermsVersionDto>;
}
// Las 4 rutas geográficas: @Header('Cache-Control', 'public, max-age=86400').
// Errores de dominio (NOT_FOUND) los traduce el filtro global; el controller no los captura.
```
Test de integración con `@nestjs/testing` + supertest: use cases reemplazados por fakes (los de
`application/ports/__fakes__/` detrás de los use cases reales) y `HttpExceptionFilter` registrado. Sin guard (la ruta es
pública; el guard global se prueba en T17/T19).

## Archivos a crear/modificar
- [ ] `src/modules/catalogs/infrastructure/inbound/catalogs.controller.ts` (nuevo) + `.spec.ts`

## Criterios de aceptación
- [ ] **AC-2** — `GET /v1/catalogs/states` → 200 `{ items }` por nombre, con `Cache-Control: public, max-age=86400`.
- [ ] **AC-3** — Municipios y parroquias devuelven solo los hijos del padre.
- [ ] **AC-4** — Padre inexistente → 404 `ErrorBody` `NOT_FOUND`; id `abc` → 400 `VALIDATION_ERROR`.
- [ ] **AC-5** — `GET /v1/catalogs/parishes/{id}` → parroquia con `municipality` y `state`.
- [ ] **AC-6** — `GET /v1/catalogs/industries` → solo activos, sin campo `active`.
- [ ] **AC-13/AC-14** — `GET /v1/catalogs/terms/current` → la vigente; sin versiones → 404 `NOT_FOUND`.

## Fuera de alcance
- Wiring en `AppModule` y contrato OpenAPI (T17).

## Verificación
```bash
pnpm vitest run src/modules/catalogs/infrastructure/inbound
pnpm check
```

## Handoff
- `CatalogsController` público (`@Public`) con las 6 rutas y `Cache-Control` en las 4 geográficas.
- Test de integración con use cases reales sobre fakes de ports + `HttpExceptionFilter`.
- Sin desviaciones; `pnpm check` en verde (45 archivos, 327 tests).
- Pendiente: wiring en `AppModule` y OpenAPI (T17).
