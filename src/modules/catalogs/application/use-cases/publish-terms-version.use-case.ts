import type { Actor } from '../../../../shared/application/actor.js';
import type { AuditLogPort } from '../../../../shared/application/ports/audit-log.port.js';
import type { ClockPort } from '../../../../shared/application/ports/clock.port.js';
import type { IdGeneratorPort } from '../../../../shared/application/ports/id-generator.port.js';
import { runAudited } from '../../../../shared/application/run-audited.js';
import { ValidationError } from '../../../../shared/domain/validation.error.js';
import {
  NotPlatformOperatorError,
  TermsVersionAlreadyExistsError,
} from '../../domain/errors.js';
import { TermsVersion } from '../../domain/terms-version.js';
import type { TermsVersionRepositoryPort } from '../ports/terms-version-repository.port.js';

export interface PublishTermsVersionDeps {
  readonly terms: TermsVersionRepositoryPort;
  readonly audit: AuditLogPort;
  readonly clock: ClockPort;
  readonly ids: IdGeneratorPort;
}

export class PublishTermsVersionUseCase {
  constructor(private readonly deps: PublishTermsVersionDeps) {}

  async execute(input: {
    actor: Actor;
    version: string;
    documentUrl: string;
    contentHash: string;
  }): Promise<TermsVersion> {
    return runAudited(
      this.deps,
      {
        op: 'catalogs.terms.publish',
        actor: input.actor,
        fields: { version: input.version },
        success: (v: TermsVersion) => ({
          result: 'published',
          fields: { termsVersionId: v.id },
        }),
        failure: (error: unknown) => {
          if (error instanceof NotPlatformOperatorError) {
            return { result: 'forbidden' };
          }
          if (error instanceof ValidationError) {
            return { result: 'invalid' };
          }
          if (error instanceof TermsVersionAlreadyExistsError) {
            return { result: 'conflict' };
          }
          return { result: 'error' };
        },
      },
      async () => {
        if (input.actor.kind !== 'platform-operator') {
          throw new NotPlatformOperatorError();
        }

        const id = this.deps.ids.next();
        const publishedAt = this.deps.clock.nowDate();
        const version = TermsVersion.publish({
          id,
          version: input.version,
          documentUrl: input.documentUrl,
          contentHash: input.contentHash,
          publishedAt,
        });

        await this.deps.terms.create(version);
        return version;
      },
    );
  }
}
