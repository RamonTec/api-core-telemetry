import { DomainError } from '../../../shared/domain/domain-error.js';

export class StateNotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';

  constructor(readonly stateId: number) {
    super(`State with id ${stateId} not found`);
  }
}

export class MunicipalityNotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';

  constructor(readonly municipalityId: number) {
    super(`Municipality with id ${municipalityId} not found`);
  }
}

export class ParishNotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';

  constructor(readonly parishId: number) {
    super(`Parish with id ${parishId} not found`);
  }
}

export class IndustryNotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';

  constructor(readonly industryId: string) {
    super(`Industry with id ${industryId} not found`);
  }
}

export class NoCurrentTermsError extends DomainError {
  readonly code = 'NOT_FOUND';

  constructor() {
    super('No current terms and conditions found');
  }
}

export class IndustryAlreadyExistsError extends DomainError {
  readonly code = 'CONFLICT';

  constructor(readonly field: 'code' | 'name') {
    super(`Industry with this ${field} already exists`);
  }
}

export class TermsVersionAlreadyExistsError extends DomainError {
  readonly code = 'CONFLICT';

  constructor(readonly version: string) {
    super(`Terms version ${version} already exists`);
  }
}

export class NotPlatformOperatorError extends DomainError {
  readonly code = 'FORBIDDEN';

  constructor() {
    super('Actor is not a platform operator');
  }
}
