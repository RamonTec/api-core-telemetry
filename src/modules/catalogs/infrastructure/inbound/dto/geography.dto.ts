import { z } from 'zod';
import type {
  Municipality,
  Parish,
  ParishDetail,
  State,
} from '../../../domain/geography.js';

export const geoId = z.coerce.number().int().min(1).max(999999);

export const stateIdParamsSchema = z.strictObject({
  stateId: geoId,
});
export type StateIdParamsDto = z.infer<typeof stateIdParamsSchema>;

export const municipalityIdParamsSchema = z.strictObject({
  municipalityId: geoId,
});
export type MunicipalityIdParamsDto = z.infer<
  typeof municipalityIdParamsSchema
>;

export const parishIdParamsSchema = z.strictObject({
  parishId: geoId,
});
export type ParishIdParamsDto = z.infer<typeof parishIdParamsSchema>;

export interface StateDto {
  readonly id: number;
  readonly isoCode: string;
  readonly name: string;
}

export interface MunicipalityDto {
  readonly id: number;
  readonly stateId: number;
  readonly name: string;
}

export interface ParishDto {
  readonly id: number;
  readonly municipalityId: number;
  readonly name: string;
}

export interface ParishDetailDto extends ParishDto {
  readonly municipality: MunicipalityDto;
  readonly state: StateDto;
}

export function toStateDto(s: State): StateDto {
  return {
    id: s.id,
    isoCode: s.isoCode,
    name: s.name,
  };
}

export function toMunicipalityDto(m: Municipality): MunicipalityDto {
  return {
    id: m.id,
    stateId: m.stateId,
    name: m.name,
  };
}

export function toParishDto(p: Parish): ParishDto {
  return {
    id: p.id,
    municipalityId: p.municipalityId,
    name: p.name,
  };
}

export function toParishDetailDto(d: ParishDetail): ParishDetailDto {
  return {
    id: d.parish.id,
    municipalityId: d.parish.municipalityId,
    name: d.parish.name,
    municipality: toMunicipalityDto(d.municipality),
    state: toStateDto(d.state),
  };
}
