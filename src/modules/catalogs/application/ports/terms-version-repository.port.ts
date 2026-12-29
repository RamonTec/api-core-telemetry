import type { TermsVersion } from '../../domain/terms-version.js';

export const TERMS_VERSION_REPOSITORY_PORT = Symbol(
  'TermsVersionRepositoryPort',
);

export interface TermsVersionRepositoryPort {
  findCurrent(): Promise<TermsVersion | null>;
  listAll(): Promise<TermsVersion[]>;
  create(version: TermsVersion): Promise<void>;
}
