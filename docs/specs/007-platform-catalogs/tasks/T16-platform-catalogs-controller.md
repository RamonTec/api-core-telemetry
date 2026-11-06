---
id: 007-T16
status: todo           # todo | doing | blocked | done
depends_on: [007-T06, 007-T07, 007-T14]
covers: [AC-7, AC-9, AC-10, AC-11, AC-12, AC-15]
---

# 007-T16 — Controller del operador `/v1/platform`

## Objetivo
El operador de plataforma gestiona rubros y versiones de términos por HTTP; cualquier otro recibe 401/403.

## Contexto (leer SOLO esto)
- `src/modules/catalogs/infrastructure/inbound/catalogs.controller.ts` (patrón del módulo)
- `src/modules/catalogs/infrastructure/inbound/dto/industry.dto.ts` (y `terms-version.dto.ts`)
- `src/shared/infrastructure/auth/auth.decorators.ts`
- `src/shared/infrastructure/auth/user-auth.guard.spec.ts` (`FakeJwtVerifier` y montaje del guard)
- `docs/standards/security.md` (§ Tests de seguridad obligatorios)

## Contrato
```ts
// src/modules/catalogs/infrastructure/inbound/platform-catalogs.controller.ts
@Controller('v1/platform')
@Roles('platform-operator')
export class PlatformCatalogsController {
  constructor(
    private readonly listIndustries: ListIndustriesUseCase,
    private readonly createIndustry: CreateIndustryUseCase,
    private readonly updateIndustry: UpdateIndustryUseCase,
    private readonly listTermsVersions: ListTermsVersionsUseCase,
    private readonly publishTermsVersion: PublishTermsVersionUseCase,
  ) {}
  @Get('industries')                 list(@CurrentActor() actor): Promise<{ items: IndustryDto[] }>;
  @Post('industries') @HttpCode(201) create(@Body(pipe) dto, @CurrentActor() actor): Promise<IndustryDto>;
  @Patch('industries/:industryId')   update(@Param(pipe) p, @Body(pipe) dto, @CurrentActor() actor): Promise<IndustryDto>;
  @Get('terms-versions')             terms(@CurrentActor() actor): Promise<TermsVersionListDto>;
  @Post('terms-versions') @HttpCode(201) publish(@Body(pipe) dto, @CurrentActor() actor): Promise<TermsVersionDto>;
}
// Pasa el Actor completo al use case; sin auditoría ni reglas aquí (están en los use cases).
```
Test de integración: `@nestjs/testing` + supertest, guard real (`APP_GUARD` = `UserAuthGuard`) con `FakeJwtVerifier`,
`HttpExceptionFilter` y use cases reales con fakes de repositorio, auditoría, reloj e ids.

## Archivos a crear/modificar
- [ ] `src/modules/catalogs/infrastructure/inbound/platform-catalogs.controller.ts` (nuevo) + `.spec.ts`

## Criterios de aceptación
- [ ] **AC-7** — `POST /v1/platform/industries` como operador → 201 con `{ id, code, name, active: true }`.
- [ ] **AC-9** — `PATCH …/{id}` con `{ active: false }` → 200 `active: false`; id inexistente → 404.
- [ ] **AC-10** — Sin token → 401; token de `tenant-admin` → 403, en las 5 rutas.
- [ ] **AC-8/AC-12** — Campo desconocido o fuera de rango → 400 `VALIDATION_ERROR`; duplicado → 409 `CONFLICT`.
- [ ] **AC-11** — `POST /v1/platform/terms-versions` → 201 con `publishedAt` = reloj fake.
- [ ] **AC-15** — `GET /v1/platform/terms-versions` → orden descendente, `current: true` solo en la primera.

## Fuera de alcance
- Wiring y contrato OpenAPI (T18).

## Verificación
```bash
pnpm vitest run src/modules/catalogs/infrastructure/inbound
pnpm check
```

## Handoff
