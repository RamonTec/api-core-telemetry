import { ParishNotFoundError } from '../../domain/errors.js';
import type { ParishDetail } from '../../domain/geography.js';
import type { GeographyRepositoryPort } from '../ports/geography-repository.port.js';

export class GetParishUseCase {
  constructor(private readonly geography: GeographyRepositoryPort) {}

  async execute(input: { parishId: number }): Promise<ParishDetail> {
    const detail = await this.geography.findParish(input.parishId);
    if (detail === null) {
      throw new ParishNotFoundError(input.parishId);
    }
    return detail;
  }
}
