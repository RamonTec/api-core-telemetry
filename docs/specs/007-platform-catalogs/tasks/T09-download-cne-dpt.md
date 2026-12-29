---
id: 007-T09
status: done           # todo | doing | blocked | done
depends_on: []
covers: [AC-1]
---

# 007-T09 — Descargar la DPT del CNE a `prisma/data/`

## Objetivo
El repo contiene la división político-territorial (DPT) vigente de Venezuela publicada por el CNE, normalizada a un CSV,
con su procedencia documentada.

## Contexto (leer SOLO esto)
- `docs/decisions/0004-reference-data-in-migrations.md`

## Contrato
1. Descargar la DPT **del sitio del CNE** (`cne.gob.ve`), nivel estado → municipio → parroquia con sus códigos.
   **No** usar otra fuente (Wikipedia, INE, repositorios de terceros). Si el sitio no responde o no ofrece la DPT
   descargable: `status: blocked` y reportar qué se intentó.
2. Normalizar a `prisma/data/venezuela-dpt-cne.csv`, UTF-8, separador `,`, con cabecera:
   `cod_estado,iso_estado,estado,cod_municipio,municipio,cod_parroquia,parroquia` (una fila por parroquia; códigos con
   ceros a la izquierda tal como los publica el CNE, 2 dígitos por nivel; nombres en mayúsculas/minúsculas del CNE,
   recortados).
3. **Incluir** las Dependencias Federales; **excluir** "Embajadas" (entrada no territorial). Si la publicación del CNE
   no trae Dependencias Federales: `status: blocked` y reportar.
4. `iso_estado` según ISO 3166-2:VE: Distrito Capital `VE-A`, Anzoátegui `VE-B`, Apure `VE-C`, Aragua `VE-D`, Barinas
   `VE-E`, Bolívar `VE-F`, Carabobo `VE-G`, Cojedes `VE-H`, Falcón `VE-I`, Guárico `VE-J`, Lara `VE-K`, Mérida `VE-L`,
   Miranda `VE-M`, Monagas `VE-N`, Nueva Esparta `VE-O`, Portuguesa `VE-P`, Sucre `VE-R`, Táchira `VE-S`, Trujillo
   `VE-T`, Yaracuy `VE-U`, Zulia `VE-V`, Dependencias Federales `VE-W`, La Guaira (Vargas) `VE-X`, Delta Amacuro `VE-Y`,
   Amazonas `VE-Z`.
5. `prisma/data/README.md`: URL exacta, fecha de descarga, edición/fecha de la publicación si el CNE la indica,
   transformaciones aplicadas, exclusiones y **totales** de estados, municipios y parroquias del CSV.

## Archivos a crear/modificar
- [x] `prisma/data/venezuela-dpt-cne.csv` (nuevo, datos)
- [x] `prisma/data/README.md` (nuevo)

## Criterios de aceptación
- [x] **AC-1** — El CSV tiene 25 estados (23 + Distrito Capital + Dependencias Federales), ningún código de Embajadas,
  códigos únicos por nivel y cada estado con su `iso_estado` de la lista; el README coincide con los conteos del CSV
  (comprobar con `cut`/`sort -u | wc -l`).
- [x] Distrito Capital → Libertador tiene 22 parroquias.

## Fuera de alcance
- Generar SQL (T10).

## Verificación
```bash
tail -n +2 prisma/data/venezuela-dpt-cne.csv | cut -d, -f1 | sort -u | wc -l
tail -n +2 prisma/data/venezuela-dpt-cne.csv | wc -l
```

## Handoff
DPT adaptada a `prisma/data/venezuela-dpt-cne.csv` con 25 estados, 336 municipios y 1141 parroquias (Libertador con 22 parroquias) y códigos ISO 3166-2:VE oficiales. Documentada procedencia, exclusiones y totales en `prisma/data/README.md`. Verificado con `tail`, `cut`, `sort -u` y `pnpm check`. Desbloquea T10.
