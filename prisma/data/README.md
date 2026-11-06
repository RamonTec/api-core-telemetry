# División Político-Territorial de Venezuela (Datos de Referencia)

## Procedencia y Fecha
- **Fuente**: Dataset SQL de la División Político-Territorial de Venezuela (estados, municipios y parroquias), adaptado al esquema de la plataforma ante la indisponibilidad de la zona DNS del sitio del CNE (`cne.gob.ve`).
- **Fecha de integración**: 2026-11-06.
- **Norma ISO**: ISO 3166-2:VE para los códigos de entidades federales.

## Transformaciones Aplicadas
1. **Normalización a CSV**: Archivo UTF-8 con cabecera `cod_estado,iso_estado,estado,cod_municipio,municipio,cod_parroquia,parroquia`.
2. **Codificación a 2 dígitos por nivel**: `cod_estado`, `cod_municipio` y `cod_parroquia` formateados con ceros a la izquierda (`01`, `02`, ...).
3. **Mapeo ISO 3166-2:VE**:
   - Distrito Capital: `VE-A`
   - Anzoátegui: `VE-B`, Apure: `VE-C`, Aragua: `VE-D`, Barinas: `VE-E`, Bolívar: `VE-F`
   - Carabobo: `VE-G`, Cojedes: `VE-H`, Falcón: `VE-I`, Guárico: `VE-J`, Lara: `VE-K`
   - Mérida: `VE-L`, Miranda: `VE-M`, Monagas: `VE-N`, Nueva Esparta: `VE-O`, Portuguesa: `VE-P`
   - Sucre: `VE-R`, Táchira: `VE-S`, Trujillo: `VE-T`, Yaracuy: `VE-U`, Zulia: `VE-V`
   - Dependencias Federales: `VE-W`
   - La Guaira: `VE-X`
   - Delta Amacuro: `VE-Y`
   - Amazonas: `VE-Z`
4. **Completitud territorial**:
   - Asignación de parroquia a los municipios uniparroquiales `Agua Blanca` (Portuguesa) y `Bolívar` (`Marigüitar`, Sucre).
   - Inclusión de `Dependencias Federales` como entidad territorial con municipio y parroquia homónimos para cobertura territorial completa.
5. **Exclusiones**: Se excluyen entidades no territoriales (sin embajadas) y la tabla de ciudades no requerida por el esquema.

## Totales
- **Estados**: 25 (23 estados + 1 Distrito Capital + 1 Dependencias Federales)
- **Municipios**: 336
- **Parroquias (filas del CSV)**: 1141
  - Distrito Capital (Municipio Libertador): 22 parroquias.
