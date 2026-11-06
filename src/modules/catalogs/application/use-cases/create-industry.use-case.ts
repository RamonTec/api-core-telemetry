import type { Actor } from '../../../../shared/application/actor.js';
import type { AuditLogPort } from '../../../../shared/application/ports/audit-log.port.js';
import type { ClockPort } from '../../../../shared/application/ports/clock.port.js';
import type { IdGeneratorPort } from '../../../../shared/application/ports/id-generator.port.js';
import { runAudited } from '../../../../shared/application/run-audited.js';
import { ValidationError } from '../../../../shared/domain/validation.error.js';
import {
  IndustryAlreadyExistsError,
  NotPlatformOperatorError,
} from '../../domain/errors.js';
import { Industry } from '../../domain/industry.js';
import type { IndustryRepositoryPort } from '../ports/industry-repository.port.js';

export interface CreateIndustryDeps {
  readonly industries: IndustryRepositoryPort;
  readonly audit: AuditLogPort;
  readonly clock: ClockPort;
  readonly ids: IdGeneratorPort;
}

export class CreateIndustryUseCase {
  constructor(private readonly deps: CreateIndustryDeps) {}

  async execute(input: {
    actor: Actor;
    code: string;
    name: string;
  }): Promise<Industry> {
    return runAudited(
      this.deps,
      {
        op: 'catalogs.industry.create',
        actor: input.actor,
        fields: { code: input.code },
        success: (industry: Industry) => ({
          result: 'created',
          fields: { industryId: industry.id },
        }),
        failure: (error: unknown) => {
          if (error instanceof NotPlatformOperatorError) {
            return { result: 'forbidden' };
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
        const id = this.deps.ids.next();
        const industry = Industry.create({
          id,
          code: input.code,
          name: input.name,
        });
        await this.deps.industries.create(industry);
        return industry;
      },
    );
  }
}
