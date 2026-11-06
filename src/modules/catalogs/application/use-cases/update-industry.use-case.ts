import type { Actor } from '../../../../shared/application/actor.js';
import type { AuditLogPort } from '../../../../shared/application/ports/audit-log.port.js';
import type { ClockPort } from '../../../../shared/application/ports/clock.port.js';
import { runAudited } from '../../../../shared/application/run-audited.js';
import { ValidationError } from '../../../../shared/domain/validation.error.js';
import {
  IndustryAlreadyExistsError,
  IndustryNotFoundError,
  NotPlatformOperatorError,
} from '../../domain/errors.js';
import type { Industry } from '../../domain/industry.js';
import type { IndustryRepositoryPort } from '../ports/industry-repository.port.js';

export interface UpdateIndustryDeps {
  readonly industries: IndustryRepositoryPort;
  readonly audit: AuditLogPort;
  readonly clock: ClockPort;
}

export class UpdateIndustryUseCase {
  constructor(private readonly deps: UpdateIndustryDeps) {}

  async execute(input: {
    actor: Actor;
    industryId: string;
    name?: string;
    active?: boolean;
  }): Promise<Industry> {
    return runAudited(
      this.deps,
      {
        op: 'catalogs.industry.update',
        actor: input.actor,
        fields: { industryId: input.industryId },
        success: () => ({
          result: 'updated',
        }),
        failure: (error: unknown) => {
          if (error instanceof NotPlatformOperatorError) {
            return { result: 'forbidden' };
          }
          if (error instanceof IndustryNotFoundError) {
            return { result: 'not_found' };
          }
          if (error instanceof ValidationError) {
            return { result: 'invalid' };
          }
          if (error instanceof IndustryAlreadyExistsError) {
            return { result: 'conflict' };
          }
          return { result: 'error' };
        },
      },
      async () => {
        if (input.actor.kind !== 'platform-operator') {
          throw new NotPlatformOperatorError();
        }

        const existing = await this.deps.industries.findById(input.industryId);
        if (!existing) {
          throw new IndustryNotFoundError(input.industryId);
        }

        let updated = existing;
        if (input.name !== undefined) {
          updated = updated.rename(input.name);
        }
        if (input.active !== undefined) {
          updated = updated.setActive(input.active);
        }

        await this.deps.industries.update(updated);
        return updated;
      },
    );
  }
}
