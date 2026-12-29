# core-service — Constitution (Spec Kit)

Constitución operacional de core-service para todas las fases Spec Kit (`$speckit-*` / `/speckit.*`).
Refleja las reglas duras de `AGENTS.md` (única fuente de reglas) y los PADRs de plataforma
(`../telemetry-infra/docs/platform/decisions/`). Artefactos de cada feature en `specs/<NNN-slug>/`.

## Core Principles

### I. Aislamiento por tenant (NO NEGOCIABLE)
Ninguna operación lee ni escribe datos de otro tenant. El `tenantId` sale del Actor (token), jamás
del cliente HTTP (body/query/path). Recurso de otro tenant → `404`, no `403`. Todo repositorio de un
modelo con `tenantId` tiene test de aislamiento. Un GPS jamás se mueve entre tenants; un IMEI
reutilizado es un registro nuevo. Nunca borrado físico de entidades con historial: se desactiva,
no se borra.

### II. Hexagonal estricto
`domain` ← `application` ← `infrastructure`. Prisma y NestJS solo en `infrastructure` (el lint lo
hace cumplir). El controller valida, obtiene el Actor, invoca y mapea; la lógica de negocio solo en
domain/application.

### III. Esquema + migración juntos
Cada cambio de esquema = `schema.prisma` + migración SQL revisada **en el mismo commit** (ADR-0002).
El esquema MySQL `core` es propiedad exclusiva de este servicio.

### IV. Intake por roadmap, ACs en EARS
Sin spec aprobado no hay task; sin task aprobado no hay código. Todo feature sale de una fila de
`docs/specs/ROADMAP.md` (sin fila no hay spec) y cita los IDs de requisitos de
`docs/product/planning.md` (grep por ID, nunca el archivo entero). El directorio del feature usa la
identidad del roadmap: `SPECIFY_FEATURE_DIRECTORY = specs/<NNN-slug>` (p. ej.
`specs/007a-data-provenance`). ACs en formato EARS numerados (`AC-n`: CUANDO … EL SISTEMA DEBE …;
SI … ENTONCES …), cada uno verificable por test o comando, incluyendo casos de error. Sección
"No incluye" explícita. Lo que no se pueda afirmar con lo leído va a preguntas abiertas; jamás
inventar respuestas de negocio. Idioma: español técnico en artefactos (como los specs existentes);
código, identificadores y commits en inglés.

### V. Micro-tasks autosuficientes
Cada task: un solo comportamiento observable, ≤3 archivos de producción (más sus `*.spec.ts`),
diff ≲150 líneas, ≤5 archivos de contexto listados con ruta exacta, dependencias explícitas, ACs
referenciados, y las firmas/copias inline que necesite (nunca "ver plan.md"). Quien implementa lee
solo su task. Si no cabe, se parte. Orden típico: domain → port → use case (fakes) → adapter
outbound → adapter inbound → wiring → e2e.

### VI. TDD y Definition of Done
Por cada AC: test primero (falla) → código mínimo → verde. Endpoints protegidos: los tests de
seguridad de `docs/standards/security.md`; repositorios con `tenantId`: test de aislamiento.
Definition of Done: `pnpm check` en verde (typecheck + lint + format:check + test).

### VII. Git es del humano
Ningún agente commitea, pushea ni abre PR sin autorización explícita del humano. Convención
`feat(<NNN>-<Tnn>): ...`. 1 task = 1 commit = 1 sesión nueva.

## Constraints

- Stack: NestJS 12 (ESM, imports relativos con `.js`), TypeScript strict, Prisma/MySQL (`core`),
  Vitest, oxlint, pnpm. Toda API, método o decorador usado debe existir en la versión instalada
  (verificar en `node_modules` o tipos, nunca de memoria).
- HTTP: DTOs zod `z.strictObject`, `.max()` en strings y arrays, ids `z.uuid()`. Respuestas via
  mapper — nunca entidades ni modelos Prisma serializados; sin datos internos en errores ni logs;
  errores con `ErrorBody` estándar (PADR-001). `@Roles` con el mínimo de roles o `@Public`
  justificado; el Actor llega entero al use case.
- Cada endpoint nuevo se añade a `openapi.yaml` (spec 006).
- Contratos entre servicios → ADR primero en `../telemetry-infra/docs/platform/decisions/`
  (PADR-0002 auth, PADR-0003 eventos, PADR-0004 claims), aprobado por el humano antes de
  implementar. El plan propone el ADR; no lo entierra en plan.md.
- Traccar es un buffer efímero; core-service es el source of truth del negocio.
- Presupuesto de contexto: sesiones cortas, `/clear` entre tasks; el estado vive en archivos,
  no en conversaciones.

## Workflow y rotación

- Asignación por defecto (se registra en el spec): specify=agy, clarify=agy+humano,
  plan+tasks=opencode, analyze=codex, implement=codex (por task), converge=opencode, verify=opencode.
- Invariante anti-sesgo: quien escribe un artefacto jamás lo gatea; quien implementa no verifica su
  propio código. La rotación por quota o fallo la decide el orquestador y se registra.
- Gates humanos: aprobar el spec, aprobar el plan, revisar el índice de tasks, autorizar cada commit.
- Coexistencia: `docs/specs/` es el histórico (001–007) y la sede del ROADMAP; los features nuevos
  van en `specs/`. Un solo flujo activo por feature.

## Governance

`AGENTS.md` es la única fuente de reglas; esta constitution es su reflejo para Spec Kit y se
enmienda junto con él (mismo commit, aprobación humana). Una violación de un MUST de esta
constitution es hallazgo de severidad máxima en analyze, converge y verify.

**Version**: 1.0.0 | **Ratified**: 2026-12-29 | **Last Amended**: 2026-12-29
