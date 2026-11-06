import { TermsVersionAlreadyExistsError } from '../../../domain/errors.js';
import type { TermsVersion } from '../../../domain/terms-version.js';
import type { TermsVersionRepositoryPort } from '../terms-version-repository.port.js';

function sortByPublishedAtDesc(a: TermsVersion, b: TermsVersion): number {
  const diff = b.publishedAt.getTime() - a.publishedAt.getTime();
  if (diff !== 0) {
    return diff;
  }
  return b.id.localeCompare(a.id);
}

export class FakeTermsVersionRepository implements TermsVersionRepositoryPort {
  readonly items: TermsVersion[];

  constructor(initialItems: TermsVersion[] = []) {
    this.items = [...initialItems];
  }

  async findCurrent(): Promise<TermsVersion | null> {
    const sorted = [...this.items].sort(sortByPublishedAtDesc);
    return sorted[0] ?? null;
  }

  async listAll(): Promise<TermsVersion[]> {
    return [...this.items].sort(sortByPublishedAtDesc);
  }

  async create(version: TermsVersion): Promise<void> {
    const exists = this.items.some(
      (item) =>
        item.version.localeCompare(version.version, 'es', {
          sensitivity: 'base',
        }) === 0,
    );

    if (exists) {
      throw new TermsVersionAlreadyExistsError(version.version);
    }

    this.items.push(version);
  }
}
