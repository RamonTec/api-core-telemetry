---
id: 007-T19
status: done           # todo | doing | blocked | done
depends_on: [007-T18]
covers: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15]
---

# 007-T19 — E2E de catálogos

## Objetivo
Cada AC del spec 007 tiene un test `it('AC-n: …')` de punta a punta contra la app completa y MySQL real, con todas las
respuestas conformes al contrato.

## Contexto (leer SOLO esto)
- `test/catalogs.e2e-spec.ts` (creado en T17/T18)
- `test/user-auth.e2e-spec.ts` (tokens firmados con el Keycloak falso)
- `test/support/http-contract.ts`
- `test/support/test-env.ts`
- `prisma/data/README.md` (totales del CNE)
- `docs/contracts/openapi.yaml` (contrato completo de `/v1/catalogs` y `/v1/platform`: rutas, parámetros,
  bodies `CreateIndustry`/`UpdateIndustry`/`PublishTermsVersion`, schemas de respuesta `State`, `Municipality`,
  `Parish`, `ParishDetail`, `PublicIndustry`, `Industry`, `TermsVersion`, `TermsVersionListItem`, errores)
- `src/modules/catalogs/infrastructure/inbound/dto/geography.dto.ts`, `industry.dto.ts`, `terms-version.dto.ts`
  (forma exacta de los DTO de salida, p. ej. `ParishDetailDto` con municipio y estado)

## Contrato
Escenarios (un `it` por AC, nombre `AC-n: …`; `checkHttpContract` en `afterEach`; limpiar `industry` y `terms_version`
en `beforeEach`):
1. **AC-1** — Conteos de `state`, `municipality`, `parish` = README; `VE-W` presente; ninguna "Embajada".
2. **AC-2/3/5** — Estados por nombre; municipios de Distrito Capital; 22 parroquias de Libertador; parroquia con
   ancestros.
3. **AC-4** — `states/99/municipalities` y `municipalities/9999/parishes` → 404; `states/abc/…` → 400.
4. **AC-6/7/8/9** — Operador crea dos rubros, desactiva uno: el público ve solo el activo; nombre repetido con otras
   mayúsculas/acentos → 409; reactivar → vuelve a la lista pública.
5. **AC-10** — Sin token → 401; `tenant-admin` → 403 en `POST /v1/platform/industries`.
6. **AC-11/12/13** — Publicar v1 y v2 → `terms/current` = v2; repetir v2 → 409; URL `http://` → 400.
7. **AC-14** — Sin versiones → `GET /v1/catalogs/terms/current` 404.
8. **AC-15** — Lista del operador descendente con `current` solo en v2.

## Archivos a crear/modificar
- [x] `test/catalogs.e2e-spec.ts` (modificado)

## Criterios de aceptación
- [ ] **AC-1…AC-15** — Los 15 `it('AC-n: …')` en verde con `pnpm test:e2e`.
- [ ] Ninguna respuesta incumple el contrato.

## Fuera de alcance
- Cambios en producción: si un escenario falla por un bug, `status: blocked` y reportarlo (no corregir aquí).

## Verificación
```bash
pnpm test:infra:up
pnpm test:e2e
pnpm check
pnpm test:infra:down
```

## Handoff
Implementados los 15 casos AC-1…AC-15 con validación OpenAPI en `afterEach` y limpieza de rubros y términos en `beforeEach`.
Verificación completa ejecutada por el orquestador en el host (fuera del sandbox de codex): `pnpm check` 346/346
en verde y `pnpm test:e2e` 62/62 en verde (7 archivos, +13 casos nuevos) contra MySQL 8.4 de test con las
migraciones de geografía aplicadas. Spec 007 y su fila del ROADMAP marcados `done`.
La fase roja de TDD se omitió en el sandbox por las restricciones de red.
