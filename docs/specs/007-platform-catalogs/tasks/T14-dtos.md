---
id: 007-T14
status: done           # todo | doing | blocked | done
depends_on: [007-T01, 007-T02]
covers: [AC-8, AC-12]
---

# 007-T14 — DTOs: schemas zod de entrada y mappers de salida

## Objetivo
Toda entrada HTTP del módulo se valida con zod estricto y toda salida se construye con un mapper explícito.

## Contexto (leer SOLO esto)
- `docs/standards/security.md` (§ Validación de entrada, § Salida y errores)
- `src/modules/catalogs/domain/geography.ts`
- `src/modules/catalogs/domain/industry.ts`
- `src/modules/catalogs/domain/terms-version.ts`
- `../traccar-adapter/src/modules/group/infrastructure/inbound/dto/` (estilo de DTO)

## Contrato
```ts
// dto/geography.dto.ts
export const stateIdParamsSchema = z.strictObject({ stateId: geoId });
export const municipalityIdParamsSchema = z.strictObject({ municipalityId: geoId });
export const parishIdParamsSchema = z.strictObject({ parishId: geoId });
// geoId = z.coerce.number().int().min(1).max(999999)
export interface StateDto { id: number; isoCode: string; name: string }
export interface MunicipalityDto { id: number; stateId: number; name: string }
export interface ParishDto { id: number; municipalityId: number; name: string }
export interface ParishDetailDto extends ParishDto { municipality: MunicipalityDto; state: StateDto }
export function toStateDto(s: State): StateDto;          // + toMunicipalityDto, toParishDto, toParishDetailDto

// dto/industry.dto.ts
export const industryIdParamsSchema = z.strictObject({ industryId: z.uuid() });
export const createIndustrySchema = z.strictObject({
  code: z.string().trim().min(1).max(20).regex(/^[0-9A-Z.-]+$/),
  name: z.string().trim().min(2).max(120),
});
export const updateIndustrySchema = z.strictObject({
  name: z.string().trim().min(2).max(120).optional(),
  active: z.boolean().optional(),
}).refine((v) => v.name !== undefined || v.active !== undefined, { message: 'name or active is required' });
export interface PublicIndustryDto { id: string; code: string; name: string }           // lectura pública
export interface IndustryDto extends PublicIndustryDto { active: boolean }              // operador
export function toPublicIndustryDto(i: Industry): PublicIndustryDto;
export function toIndustryDto(i: Industry): IndustryDto;

// dto/terms-version.dto.ts
export const publishTermsVersionSchema = z.strictObject({
  version: z.string().trim().min(1).max(20),
  documentUrl: z.url({ protocol: /^https$/ }).max(500),
  contentHash: z.string().regex(/^[0-9a-f]{64}$/),
});
export interface TermsVersionDto { id: string; version: string; documentUrl: string; contentHash: string; publishedAt: string } // ISO 8601 UTC
export interface TermsVersionListDto { items: (TermsVersionDto & { current: boolean })[] }
export function toTermsVersionDto(v: TermsVersion): TermsVersionDto;
export function toTermsVersionListDto(r: { versions: TermsVersion[]; currentId: string | null }): TermsVersionListDto;
```
Cada schema exporta su tipo (`export type CreateIndustryDto = z.infer<typeof createIndustrySchema>`). Verificar la API
de `z.url` en `node_modules/zod` (no de memoria).

## Archivos a crear/modificar
- [x] `src/modules/catalogs/infrastructure/inbound/dto/geography.dto.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/infrastructure/inbound/dto/industry.dto.ts` (nuevo) + `.spec.ts`
- [x] `src/modules/catalogs/infrastructure/inbound/dto/terms-version.dto.ts` (nuevo) + `.spec.ts`

## Criterios de aceptación
- [x] **AC-8** — `createIndustrySchema` rechaza campo desconocido (p. ej. `active`, `id`), código en minúsculas y nombre
  de 1 carácter; recorta espacios.
- [x] **AC-12** — `publishTermsVersionSchema` rechaza `http://`, URL > 500, huella no hex/mayúsculas/longitud ≠ 64 y
  campos desconocidos (`publishedAt`).
- [x] `updateIndustrySchema` rechaza `{}` y `code`; ids geográficos `'0'`, `'abc'`, `'1000000'` rechazados; `'101'` →
  `101`.
- [x] Los mappers no exponen campos extra (comparación con `toEqual` exacto).

## Fuera de alcance
- Controllers (T15/T16).

## Verificación
```bash
pnpm vitest run src/modules/catalogs/infrastructure/inbound/dto
pnpm check
```

## Handoff
Schemas zod estrictos de entrada (con coercion en ids geográficos y validación https/sha256/uuid) y mappers de salida para geografía, rubros y términos. 29 tests unitarios cubren AC-8, AC-12 y validaciones adicionales. Desbloquea T15 y T16.
