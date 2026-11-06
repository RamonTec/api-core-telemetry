# ADR-0005 — Espacios de rutas por audiencia

- Estado: aceptado
- Fecha: 2026-11-05
- Origen: spec 007-platform-catalogs.

## Contexto
Algunos recursos se leen sin autenticación (catálogos para el autoregistro) y a la vez los gestiona el operador de
plataforma, que además ve elementos ocultos al público (rubros inactivos, historial de términos). Mezclar en una misma
ruta respuestas distintas según haya o no token complica el guard cerrado por defecto, el contrato (`security` y
`x-required-roles` por operación) y los tests de seguridad.

## Decisión
- `/v1/catalogs/*`: solo lecturas públicas (`@Public`) de datos de plataforma sin datos personales.
- `/v1/platform/*`: operaciones exclusivas del operador de plataforma (`@Roles('platform-operator')` a nivel de
  controller). Las que actúan sobre un tenant llevan el tenant en la ruta (`/v1/platform/tenants/{tenantId}/…`).
- El resto de rutas (`/v1/…`) son del usuario del tenant; su tenant sale del token.
- Cada ruta tiene una sola audiencia: un mismo path nunca cambia de forma según quién llama.

## Consecuencias
- api-gateway puede aplicar políticas por prefijo (rate limit en `/v1/catalogs`, restricción de red en `/v1/platform`).
- Algunos recursos tendrán dos lecturas (pública filtrada y del operador completa).
