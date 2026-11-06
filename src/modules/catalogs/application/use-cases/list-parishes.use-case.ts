import { MunicipalityNotFoundError } from '../../domain/errors.js';
import type { Parish } from '../../domain/geography.js';
import type { GeographyRepositoryPort } from '../ports/geography-repository.port.js';

export class ListParishesUseCase {
  constructor(private readonly geography: GeographyRepositoryPort) {}

  async execute(input: { municipalityId: number }): Promise<Parish[]> {
    const parishes = await this.geography.listParishes(input.municipalityId);
    if (parishes === null) {
      throw new MunicipalityNotFoundError(input.municipalityId);
    }
    return parishes;
  }
}
