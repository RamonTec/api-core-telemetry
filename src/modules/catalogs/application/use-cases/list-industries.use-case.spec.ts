import type { Actor } from '../../../../shared/application/actor.js';
import { NotPlatformOperatorError } from '../../domain/errors.js';
import { Industry } from '../../domain/industry.js';
import { FakeIndustryRepository } from '../ports/__fakes__/industry-repository.fake.js';
import { ListIndustriesUseCase } from './list-industries.use-case.js';

describe('ListIndustriesUseCase', () => {
  const activeB = Industry.restore({
    id: 'id-b',
    code: '2000',
    name: 'Minería',
    active: true,
  });
  const inactive = Industry.restore({
    id: 'id-c',
    code: '3000',
    name: 'Construcción',
    active: false,
  });
  const activeA = Industry.restore({
    id: 'id-a',
    code: '1000',
    name: 'Agricultura',
    active: true,
  });

  const fakeRepo = new FakeIndustryRepository([activeB, inactive, activeA]);
  const useCase = new ListIndustriesUseCase(fakeRepo);

  const operatorActor: Actor = {
    kind: 'platform-operator',
    userId: 'op-user-1',
  };

  const tenantActor: Actor = {
    kind: 'tenant-user',
    userId: 'tenant-user-1',
    tenantId: 'tenant-1',
    roles: ['tenant-admin'],
  };

  it('AC-6: returns all industries including inactive ones ordered by name when called by platform-operator', async () => {
    const result = await useCase.execute({ actor: operatorActor });

    expect(result).toHaveLength(3);
    expect(result.map((i) => i.name)).toEqual([
      'Agricultura',
      'Construcción',
      'Minería',
    ]);
  });

  it('AC-10: throws NotPlatformOperatorError with code FORBIDDEN when actor is tenant-user', async () => {
    await expect(useCase.execute({ actor: tenantActor })).rejects.toThrow(
      NotPlatformOperatorError,
    );

    try {
      await useCase.execute({ actor: tenantActor });
      expect.unreachable('Should have thrown NotPlatformOperatorError');
    } catch (err) {
      expect(err).toBeInstanceOf(NotPlatformOperatorError);
      const opErr = err as NotPlatformOperatorError;
      expect(opErr.code).toBe('FORBIDDEN');
    }
  });
});
