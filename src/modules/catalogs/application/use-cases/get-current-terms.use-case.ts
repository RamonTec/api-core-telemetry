import { NoCurrentTermsError } from '../../domain/errors.js';
import type { TermsVersion } from '../../domain/terms-version.js';
import type { TermsVersionRepositoryPort } from '../ports/terms-version-repository.port.js';

export class GetCurrentTermsUseCase {
  constructor(private readonly terms: TermsVersionRepositoryPort) {}

  async execute(): Promise<TermsVersion> {
    const current = await this.terms.findCurrent();
    if (!current) {
      throw new NoCurrentTermsError();
    }
    return current;
  }
}
