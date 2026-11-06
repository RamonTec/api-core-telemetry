import { DomainError } from '../../../shared/domain/domain-error.js';
import {
  IndustryAlreadyExistsError,
  IndustryNotFoundError,
  MunicipalityNotFoundError,
  NoCurrentTermsError,
  NotPlatformOperatorError,
  ParishNotFoundError,
  StateNotFoundError,
  TermsVersionAlreadyExistsError,
} from './errors.js';

describe('catalogs domain errors', () => {
  it('each error extends DomainError, has correct code and name equals class name', () => {
    const stateErr = new StateNotFoundError(1);
    expect(stateErr).toBeInstanceOf(DomainError);
    expect(stateErr.name).toBe('StateNotFoundError');
    expect(stateErr.code).toBe('NOT_FOUND');
    expect(stateErr.stateId).toBe(1);
    expect(stateErr.message).toContain('1');

    const munErr = new MunicipalityNotFoundError(2);
    expect(munErr).toBeInstanceOf(DomainError);
    expect(munErr.name).toBe('MunicipalityNotFoundError');
    expect(munErr.code).toBe('NOT_FOUND');
    expect(munErr.municipalityId).toBe(2);
    expect(munErr.message).toContain('2');

    const parishErr = new ParishNotFoundError(3);
    expect(parishErr).toBeInstanceOf(DomainError);
    expect(parishErr.name).toBe('ParishNotFoundError');
    expect(parishErr.code).toBe('NOT_FOUND');
    expect(parishErr.parishId).toBe(3);
    expect(parishErr.message).toContain('3');

    const indErr = new IndustryNotFoundError('ind-123');
    expect(indErr).toBeInstanceOf(DomainError);
    expect(indErr.name).toBe('IndustryNotFoundError');
    expect(indErr.code).toBe('NOT_FOUND');
    expect(indErr.industryId).toBe('ind-123');
    expect(indErr.message).toContain('ind-123');

    const termsErr = new NoCurrentTermsError();
    expect(termsErr).toBeInstanceOf(DomainError);
    expect(termsErr.name).toBe('NoCurrentTermsError');
    expect(termsErr.code).toBe('NOT_FOUND');
    expect(termsErr.message.length).toBeGreaterThan(0);

    const indExistsCode = new IndustryAlreadyExistsError('code');
    expect(indExistsCode).toBeInstanceOf(DomainError);
    expect(indExistsCode.name).toBe('IndustryAlreadyExistsError');
    expect(indExistsCode.code).toBe('CONFLICT');
    expect(indExistsCode.field).toBe('code');
    expect(indExistsCode.message).toContain('code');

    const indExistsName = new IndustryAlreadyExistsError('name');
    expect(indExistsName.field).toBe('name');

    const termsVerErr = new TermsVersionAlreadyExistsError('v1.0.0');
    expect(termsVerErr).toBeInstanceOf(DomainError);
    expect(termsVerErr.name).toBe('TermsVersionAlreadyExistsError');
    expect(termsVerErr.code).toBe('CONFLICT');
    expect(termsVerErr.version).toBe('v1.0.0');
    expect(termsVerErr.message).toContain('v1.0.0');

    const notOpErr = new NotPlatformOperatorError();
    expect(notOpErr).toBeInstanceOf(DomainError);
    expect(notOpErr.name).toBe('NotPlatformOperatorError');
    expect(notOpErr.code).toBe('FORBIDDEN');
    expect(notOpErr.message.length).toBeGreaterThan(0);
  });
});
