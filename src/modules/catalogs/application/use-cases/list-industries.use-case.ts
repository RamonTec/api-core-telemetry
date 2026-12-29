import type { Actor } from '../../../../shared/application/actor.js';
import { NotPlatformOperatorError } from '../../domain/errors.js';
import type { Industry } from '../../domain/industry.js';
import type { IndustryRepositoryPort } from '../ports/industry-repository.port.js';

export class ListIndustriesUseCase {
  constructor(private readonly industries: IndustryRepositoryPort) {}

  async execute(input: { actor: Actor }): Promise<Industry[]> {
    if (input.actor.kind !== 'platform-operator') {
      throw new NotPlatformOperatorError();
    }
    return this.industries.listAll();
  }
}
