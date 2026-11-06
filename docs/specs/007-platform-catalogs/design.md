---
spec: 007-platform-catalogs
status: approved       # draft | approved
---

# 007 — Diseño

Primer módulo de negocio: `src/modules/catalogs/`. Datos de plataforma (sin `tenantId`): los repositorios usan
`PrismaService.client`, no `forTenant`. Propone **ADR-0004** (datos de referencia en migraciones) y **ADR-0005**
(espacios de rutas `/v1/catalogs` público y `/v1/platform` del operador).

## Componentes
Rutas relativas a `src/modules/catalogs/` salvo las que empiezan por `prisma/`, `scripts/`, `src/`, `test/` o `docs/`.

| Capa | Archivo | N/M | Responsabilidad | ACs |
|------|---------|-----|-----------------|-----|
| datos | `prisma/data/venezuela-dpt-cne.csv` + `prisma/data/README.md` | N | DPT del CNE (fuente, edición, fecha de descarga, totales) | 1 |
| script | `scripts/generate-geography-migration.ts` | N | CSV → SQL de inserts determinista (ids = códigos CNE) | 1 |
| esquema | `prisma/schema.prisma` | M | Modelos `State`, `Municipality`, `Parish`, `Industry`, `TermsVersion` | 1, 6–15 |
| migración | `prisma/migrations/<ts>_platform_catalogs/migration.sql` | N | DDL de las 5 tablas | 1, 8, 11 |
| migración | `prisma/migrations/<ts>_venezuela_geography/migration.sql` | N | Datos geográficos generados por el script | 1 |
| domain | `domain/geography.ts` | N | Tipos `State`, `Municipality`, `Parish`, `ParishDetail` | 2–5 |
| domain | `domain/industry.ts` | N | Entidad `Industry` + VOs `IndustryCode`, `IndustryName` | 7–9 |
| domain | `domain/terms-version.ts` | N | Entidad `TermsVersion` | 11, 13 |
| domain | `domain/errors.ts` | N | Errores del módulo | 4, 8, 10, 12, 14 |
| application | `application/ports/geography-repository.port.ts` | N | Lectura del catálogo geográfico | 2–5 |
| application | `application/ports/industry-repository.port.ts` | N | Persistencia de rubros | 6–9 |
| application | `application/ports/terms-version-repository.port.ts` | N | Persistencia de términos | 11–15 |
| application | `application/use-cases/*.use-case.ts` (11, ver abajo) | N | Un caso de uso por operación; las escrituras con `runAudited` | 2–15 |
| outbound | `infrastructure/outbound/prisma-{geography,industry,terms-version}.repository.ts` | N | Prisma ↔ dominio; `P2002` → error de conflicto | 1–15 |
| inbound | `infrastructure/inbound/catalogs.controller.ts` | N | `@Public()` lecturas de `/v1/catalogs` | 2–6, 13, 14 |
| inbound | `infrastructure/inbound/platform-catalogs.controller.ts` | N | `@Roles('platform-operator')` en `/v1/platform` | 7–12, 15 |
| inbound | `infrastructure/inbound/dto/{geography,industry,terms-version}.dto.ts` | N | Schemas zod de entrada + mappers de salida | 4, 8, 12 |
| wiring | `catalogs.module.ts`; `src/app.module.ts` | N; M | DI con `useFactory` + tokens; importar el módulo | — |
| contrato | `docs/contracts/openapi.yaml` | M | 11 operaciones, schemas y respuestas `NotFound`/`Conflict` | todos |
| e2e | `test/catalogs.e2e-spec.ts` | N | Migraciones reales, totales CNE, flujo HTTP completo | 1–15 |

## Endpoints
| Endpoint | Roles | Caso de uso |
|----------|-------|-------------|
| `GET /v1/catalogs/states` | `@Public` | `ListStatesUseCase` |
| `GET /v1/catalogs/states/{stateId}/municipalities` | `@Public` | `ListMunicipalitiesUseCase` |
| `GET /v1/catalogs/municipalities/{municipalityId}/parishes` | `@Public` | `ListParishesUseCase` |
| `GET /v1/catalogs/parishes/{parishId}` | `@Public` | `GetParishUseCase` |
| `GET /v1/catalogs/industries` | `@Public` | `ListActiveIndustriesUseCase` |
| `GET /v1/catalogs/terms/current` | `@Public` | `GetCurrentTermsUseCase` |
| `GET /v1/platform/industries` | `platform-operator` | `ListIndustriesUseCase` (incluye inactivos) |
| `POST /v1/platform/industries` | `platform-operator` | `CreateIndustryUseCase` → 201 |
| `PATCH /v1/platform/industries/{industryId}` | `platform-operator` | `UpdateIndustryUseCase` |
| `GET /v1/platform/terms-versions` | `platform-operator` | `ListTermsVersionsUseCase` |
| `POST /v1/platform/terms-versions` | `platform-operator` | `PublishTermsVersionUseCase` → 201 |

**Justificación de `@Public`** (`security.md`): los consume el formulario de autoregistro antes de que exista una
cuenta; son de solo lectura, sin datos personales ni de ningún tenant, y acotados (≤ ~1 200 filas por respuesta). Rate
limit pendiente en api-gateway. Las respuestas geográficas llevan `Cache-Control: public, max-age=86400`.

Entrada (zod, `z.strictObject`): ids geográficos `z.coerce.number().int().min(1).max(999999)`; `industryId` `z.uuid()`;
`code` `trim().min(1).max(20)` con `/^[0-9A-Z.-]+$/`; `name` `trim().min(2).max(120)`; PATCH con al menos uno de
`name`/`active`; `version` `trim().min(1).max(20)`; `documentUrl` `z.url()` `https` `.max(500)`; `contentHash`
`/^[0-9a-f]{64}$/`. Fallo → `400 VALIDATION_ERROR` (AC-12).

## Contratos internos
```ts
// domain/geography.ts
export interface State { readonly id: number; readonly isoCode: string; readonly name: string }
export interface Municipality { readonly id: number; readonly stateId: number; readonly name: string }
export interface Parish { readonly id: number; readonly municipalityId: number; readonly name: string }
export interface ParishDetail { readonly parish: Parish; readonly municipality: Municipality; readonly state: State }

// domain/industry.ts
export class Industry {
  static create(props: { id: string; code: string; name: string }): Industry; // activa; valida VOs
  static restore(props: { id: string; code: string; name: string; active: boolean }): Industry;
  readonly id: string; readonly code: string; readonly name: string; readonly active: boolean;
  rename(name: string): Industry;
  setActive(active: boolean): Industry;
}

// domain/terms-version.ts
export class TermsVersion {
  static publish(props: { id: string; version: string; documentUrl: string; contentHash: string; publishedAt: Date }): TermsVersion;
  readonly id: string; readonly version: string; readonly documentUrl: string;
  readonly contentHash: string; readonly publishedAt: Date;
}

// domain/errors.ts — todos extienden DomainError; códigos genéricos ya mapeados en error-http-status
export class StateNotFoundError        { code = 'NOT_FOUND' }   // (stateId: number)
export class MunicipalityNotFoundError { code = 'NOT_FOUND' }   // (municipalityId: number)
export class ParishNotFoundError       { code = 'NOT_FOUND' }   // (parishId: number)
export class IndustryNotFoundError     { code = 'NOT_FOUND' }   // (industryId: string)
export class NoCurrentTermsError       { code = 'NOT_FOUND' }   // ()
export class IndustryAlreadyExistsError     { code = 'CONFLICT' } // (field: 'code' | 'name')
export class TermsVersionAlreadyExistsError { code = 'CONFLICT' } // (version: string)
export class NotPlatformOperatorError       { code = 'FORBIDDEN' } // ()

// application/ports/*.port.ts
export const GEOGRAPHY_REPOSITORY_PORT = Symbol('GeographyRepositoryPort');
export interface GeographyRepositoryPort {
  listStates(): Promise<State[]>;                                   // por nombre
  listMunicipalities(stateId: number): Promise<Municipality[] | null>; // null = estado inexistente
  listParishes(municipalityId: number): Promise<Parish[] | null>;   // null = municipio inexistente
  findParish(parishId: number): Promise<ParishDetail | null>;
}
export const INDUSTRY_REPOSITORY_PORT = Symbol('IndustryRepositoryPort');
export interface IndustryRepositoryPort {
  listActive(): Promise<Industry[]>;                                // por nombre
  listAll(): Promise<Industry[]>;                                   // por nombre
  findById(id: string): Promise<Industry | null>;                   // activos e inactivos
  create(industry: Industry): Promise<void>;                        // lanza IndustryAlreadyExistsError
  update(industry: Industry): Promise<void>;                        // lanza IndustryAlreadyExistsError
}
export const TERMS_VERSION_REPOSITORY_PORT = Symbol('TermsVersionRepositoryPort');
export interface TermsVersionRepositoryPort {
  findCurrent(): Promise<TermsVersion | null>;                      // publishedAt desc, id desc
  listAll(): Promise<TermsVersion[]>;                               // mismo orden
  create(version: TermsVersion): Promise<void>;                     // lanza TermsVersionAlreadyExistsError
}

// application/use-cases — input → output
ListStatesUseCase.execute(): Promise<State[]>
ListMunicipalitiesUseCase.execute(i: { stateId: number }): Promise<Municipality[]>
ListParishesUseCase.execute(i: { municipalityId: number }): Promise<Parish[]>
GetParishUseCase.execute(i: { parishId: number }): Promise<ParishDetail>
ListActiveIndustriesUseCase.execute(): Promise<Industry[]>
ListIndustriesUseCase.execute(i: { actor: Actor }): Promise<Industry[]>
CreateIndustryUseCase.execute(i: { actor: Actor; code: string; name: string }): Promise<Industry>
UpdateIndustryUseCase.execute(i: { actor: Actor; industryId: string; name?: string; active?: boolean }): Promise<Industry>
GetCurrentTermsUseCase.execute(): Promise<TermsVersion>
ListTermsVersionsUseCase.execute(i: { actor: Actor }): Promise<{ versions: TermsVersion[]; currentId: string | null }>
PublishTermsVersionUseCase.execute(i: { actor: Actor; version: string; documentUrl: string; contentHash: string }): Promise<TermsVersion>
```
Escrituras: deps `{ repo, audit: AuditLogPort, clock: ClockPort, ids: IdGeneratorPort }`; ops de auditoría
`catalogs.industry.create`, `catalogs.industry.update`, `catalogs.terms.publish` (sin `tenantId`). Los casos con `actor`
lanzan `NotPlatformOperatorError` si `actor.kind !== 'platform-operator'` (defensa en profundidad tras `@Roles`).

## Esquema
- `state(id INT PK, iso_code CHAR(4) UQ, name UQ)`, `municipality(id INT PK, state_id FK, name, UQ(state_id,name))`,
  `parish(id INT PK, municipality_id FK, name, UQ(municipality_id,name))`. Ids = códigos CNE: estado `EE`, municipio
  `EEMM`, parroquia `EEMMPP` (estables entre entornos y reimportaciones).
- `industry(id CHAR(36) PK, code VARCHAR(20) UQ, name VARCHAR(120) UQ, active BOOL, created_at, updated_at)`. La
  intercalación `utf8mb4_0900_ai_ci` hace el UQ de `name` insensible a mayúsculas y acentos (AC-8); el VO recorta.
- `terms_version(id CHAR(36) PK, version VARCHAR(20) UQ, document_url VARCHAR(500), content_hash CHAR(64),
  published_at DATETIME(3), INDEX(published_at))`. Sin `updated_at`: inmutable.

## Flujo
1. Publicar términos: controller valida → use case comprueba actor → `TermsVersion.publish({ id: ids.next(), …,
   publishedAt: clock.nowDate() })` → `repo.create` dentro de `runAudited` → 201 con la versión.
2. Error: `version` repetida → `P2002` → `TermsVersionAlreadyExistsError` → `runAudited` registra el fallo y relanza →
   filtro → `409 CONFLICT`.

## Decisiones
- Geografía como datos de migración, no endpoint de carga ni seed en arranque → ADR-0004.
- Operador en `/v1/platform/*` y lecturas públicas en `/v1/catalogs/*`, en vez de mezclar roles en una ruta → ADR-0005.
- Unicidad por constraint de BD (traducido a dominio), no solo comprobación previa: evita carreras.
- Sin paginación: catálogos acotados. Sin dependencias nuevas (el script usa `node:fs` y un parser CSV mínimo).

## Fuente geográfica (decidido 2026-11-05)
- El task de datos **descarga la DPT vigente del sitio del CNE** y la normaliza a `prisma/data/venezuela-dpt-cne.csv`
  (columnas `cod_estado, estado, cod_municipio, municipio, cod_parroquia, parroquia`); el `README.md` anota URL, fecha
  de descarga y totales por nivel.
- **Se incluyen las Dependencias Federales** (`VE-W`) y **se excluyen las Embajadas** (entrada no territorial del CNE).
- AC-1 verifica los totales del `README.md` y casos conocidos (p. ej. Distrito Capital → Libertador → 22 parroquias).

## Riesgos / preguntas abiertas
1. Si el sitio del CNE no responde o no ofrece un archivo descargable, el task **para** y lo reporta (no se usan
   fuentes de terceros sin aprobación).
2. Si el catálogo de rubros del SENIAT crece a miles de entradas, `GET /v1/catalogs/industries` necesitará búsqueda.
