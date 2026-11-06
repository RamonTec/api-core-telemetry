# ADR-0004 — Datos de referencia de plataforma en migraciones

- Estado: aceptado
- Fecha: 2026-11-05
- Origen: spec 007-platform-catalogs.

## Contexto
La plataforma necesita catálogos fijos que no gestiona ningún usuario (división político-territorial de Venezuela; más
adelante, p. ej., tipos de vehículo). Deben existir igual en todos los entornos (local, e2e, CI, producción) desde el
primer arranque y cambiar solo por revisión de código.

## Decisión
- Los datos de referencia se cargan con **migraciones de Prisma** (ADR-0002), en una migración propia separada del DDL.
- La fuente original se commitea en `prisma/data/` con un `README.md` que dice origen, edición y fecha de descarga.
- Si el volumen lo exige, un script en `scripts/` genera el SQL de forma determinista; se commitean script, fuente y SQL
  generado.
- Las claves primarias son los **códigos oficiales** de la fuente cuando existen, para que sean estables entre entornos.
- Una actualización de la fuente es una **migración nueva** (inserta, renombra o marca inactivo), nunca la edición de una
  migración aplicada ni un borrado de filas referenciadas.

## Consecuencias
- Sin endpoints de carga ni seeds en el arranque; el catálogo está listo cuando `prisma migrate deploy` termina.
- Los tests e2e verifican los datos reales.
- Lo que gestiona un usuario (rubros, términos) **no** se siembra así: se crea por API.
