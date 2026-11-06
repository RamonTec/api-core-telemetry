---
id: 007-platform-catalogs
status: approved       # draft | approved | in-progress | done
requirements: [TEN-FR15, TEN-FR16]
adrs: [0002, 0004, 0005]
---

# 007 — Catálogos de plataforma

## Problema
El alta de un tenant (autoregistro y alta asistida) necesita datos de referencia comunes a toda la plataforma: la
división político-territorial de Venezuela para la dirección fiscal, el catálogo de rubros y la versión vigente de los
términos y condiciones. Hoy no existen; sin ellos no se pueden construir las specs 008 y 013–015.

## Alcance
- Incluye: catálogo geográfico estado → municipio → parroquia cargado con los datos de Venezuela; catálogo de rubros
  y su gestión por el operador de plataforma; versiones de términos y su publicación por el operador de plataforma;
  lectura pública (sin autenticación) de lo que necesita el formulario de registro.
- **No incluye**: tenants, direcciones ni rubro escrito por el usuario (008/013); aceptación de términos por un tenant
  (013/015); aviso a los tenants de una versión nueva de términos y su marca de leída (015); vendedores (012); edición
  del catálogo geográfico por API; almacenamiento del documento de términos y cálculo de su huella (core-service guarda
  la URL y la huella que aporta el operador); publicación programada de términos; rate limit y captcha de los
  endpoints públicos (api-gateway / 013).

## Comportamiento (criterios de aceptación)
**Catálogo geográfico**
- **AC-1** — CUANDO se aplican las migraciones sobre una base vacía, el sistema DEBE contener todos los estados (con su
  código ISO 3166-2:VE), municipios y parroquias de Venezuela según la división político-territorial publicada por el
  **CNE**, con sus relaciones y con los totales de esa publicación.
- **AC-2** — CUANDO cualquier cliente, sin autenticarse, pide los estados, el sistema DEBE devolverlos ordenados por
  nombre.
- **AC-3** — CUANDO se piden los municipios de un estado o las parroquias de un municipio, el sistema DEBE devolver solo
  los hijos de ese padre, ordenados por nombre.
- **AC-4** — SI el estado o municipio pedido no existe, ENTONCES el sistema DEBE responder 404 con el `ErrorBody`
  estándar.
- **AC-5** — CUANDO se consulta una parroquia por su id, el sistema DEBE devolverla junto con su municipio y su estado.

**Rubros**
- **AC-6** — CUANDO cualquier cliente, sin autenticarse, pide los rubros, el sistema DEBE devolver solo los activos,
  ordenados por nombre.
- **AC-7** — CUANDO el operador de plataforma crea un rubro con nombre y el código de la actividad económica según la
  clasificación del **SENIAT**, el sistema DEBE guardarlo activo y auditar la operación.
- **AC-8** — SI el código o el nombre (sin distinguir mayúsculas ni espacios extremos) ya existe, ENTONCES el sistema
  DEBE responder 409 sin modificar nada.
- **AC-9** — CUANDO el operador de plataforma renombra, desactiva o reactiva un rubro, el sistema DEBE aplicarlo y
  auditarlo; un rubro desactivado DEBE seguir existiendo y resolviéndose por id (nunca se borra).
- **AC-10** — SI quien gestiona rubros no tiene el rol `platform-operator`, ENTONCES el sistema DEBE responder 403 (401
  sin token).

**Términos**
- **AC-11** — CUANDO el operador de plataforma publica una versión con identificador, URL del documento y huella
  SHA-256 del contenido, el sistema DEBE guardarla con el instante actual como fecha de publicación (vigente de
  inmediato) y auditarla; las versiones publicadas son inmutables.
- **AC-12** — SI el identificador de versión ya existe, ENTONCES el sistema DEBE responder 409; SI la URL no es
  `https` o la huella no es un SHA-256 hexadecimal, ENTONCES DEBE responder 400. En ambos casos sin guardar nada.
- **AC-13** — CUANDO cualquier cliente, sin autenticarse, pide los términos vigentes, el sistema DEBE devolver la
  versión publicada más recientemente.
- **AC-14** — SI no hay ninguna versión vigente, ENTONCES el sistema DEBE responder 404 con el `ErrorBody` estándar
  (cómo reacciona el registro de tenants se define en 013).
- **AC-15** — CUANDO el operador de plataforma lista las versiones, el sistema DEBE devolverlas todas, de la más
  reciente a la más antigua, indicando cuál es la vigente.

## Contratos externos
- HTTP (se añaden a `openapi.yaml`, prefijo propuesto `/v1/catalogs`): lectura pública de estados, municipios por
  estado, parroquias por municipio, parroquia por id, rubros activos y términos vigentes; gestión de rubros y de
  versiones de términos con rol `platform-operator`. Errores con `ErrorBody` (PADR-001).
- MySQL `core`: tablas `state`, `municipality`, `parish`, `industry`, `terms_version` según el modelo lógico de la
  fase 1; migración con los datos geográficos (ADR-0002). Sin `tenant_id`: son datos de plataforma.
- Auditoría de cada escritura (spec 005).

## Decisiones (2026-11-05)
| Tema | Decisión |
|------|----------|
| Fuente geográfica | División político-territorial del CNE; la edición concreta (fecha y totales) se fija en el plan |
| Código de rubro | Clasificación de actividades económicas del SENIAT |
| Publicación de términos | Siempre inmediata; sin versiones programadas |
| Huella del documento | La aporta el operador; core-service no descarga el documento |
| Versión nueva de términos | Los tenants activos **no** la vuelven a aceptar; reciben un aviso para leerla y pueden marcarla como leída (015) |

## Preguntas abiertas
Ninguna.
