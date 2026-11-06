import { StateNotFoundError } from '../../domain/errors.js';
import type { Municipality } from '../../domain/geography.js';
import type { GeographyRepositoryPort } from '../ports/geography-repository.port.js';

export class ListMunicipalitiesUseCase {
  constructor(private readonly geography: GeographyRepositoryPort) {}

  async execute(input: { stateId: number }): Promise<Municipality[]> {
    const municipalities = await this.geography.listMunicipalities(
      input.stateId,
    );
    if (municipalities === null) {
      throw new StateNotFoundError(input.stateId);
    }
    return municipalities;
  }
}
