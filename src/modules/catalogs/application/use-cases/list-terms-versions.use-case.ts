import type { Actor } from '../../../../shared/application/actor.js';
import { NotPlatformOperatorError } from '../../domain/errors.js';
import type { TermsVersion } from '../../domain/terms-version.js';
import type { TermsVersionRepositoryPort } from '../ports/terms-version-repository.port.js';

export class ListTermsVersionsUseCase {
  constructor(private readonly terms: TermsVersionRepositoryPort) {}

  async execute(input: {
    actor: Actor;
  }): Promise<{ versions: TermsVersion[]; currentId: string | null }> {
    if (input.actor.kind !== 'platform-operator') {
      throw new NotPlatformOperatorError();
    }

    const versions = await this.terms.listAll();
    const currentId = versions[0]?.id ?? null;

    return { versions, currentId };
  }
}
