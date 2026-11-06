import type {
  Municipality,
  Parish,
  ParishDetail,
  State,
} from '../../domain/geography.js';

export const GEOGRAPHY_REPOSITORY_PORT = Symbol('GeographyRepositoryPort');

export interface GeographyRepositoryPort {
  listStates(): Promise<State[]>;
  listMunicipalities(stateId: number): Promise<Municipality[] | null>;
  listParishes(municipalityId: number): Promise<Parish[] | null>;
  findParish(parishId: number): Promise<ParishDetail | null>;
}
