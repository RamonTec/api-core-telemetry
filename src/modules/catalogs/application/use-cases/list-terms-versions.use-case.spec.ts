import type { Actor } from '../../../../shared/application/actor.js';
import { NotPlatformOperatorError } from '../../domain/errors.js';
import { TermsVersion } from '../../domain/terms-version.js';
import { FakeTermsVersionRepository } from '../ports/__fakes__/terms-version-repository.fake.js';
import { ListTermsVersionsUseCase } from './list-terms-versions.use-case.js';

describe('ListTermsVersionsUseCase', () => {
  const hash =
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const url = 'https://example.com/terms.pdf';

  const operatorActor: Actor = {
    kind: 'platform-operator',
    userId: 'op-1',
  };

  const tenantActor: Actor = {
    kind: 'tenant-user',
    userId: 'user-1',
    tenantId: 'tenant-1',
    roles: ['tenant-admin'],
  };

  it('AC-15: lists versions from most recent to oldest with currentId of the first', async () => {
    const v1 = TermsVersion.restore({
      id: '00000000-0000-7000-8000-000000000001',
      version: '1.0',
      documentUrl: url,
      contentHash: hash,
      publishedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    const v2 = TermsVersion.restore({
      id: '00000000-0000-7000-8000-000000000002',
      version: '2.0',
      documentUrl: url,
      contentHash: hash,
      publishedAt: new Date('2026-02-01T00:00:00.000Z'),
    });

    const fakeRepo = new FakeTermsVersionRepository([v1, v2]);
    const useCase = new ListTermsVersionsUseCase(fakeRepo);

    const result = await useCase.execute({ actor: operatorActor });

    expect(result.currentId).toBe(v2.id);
    expect(result.versions.map((v) => v.id)).toEqual([v2.id, v1.id]);
  });

  it('returns empty list and currentId = null when no versions exist', async () => {
    const fakeRepo = new FakeTermsVersionRepository();
    const useCase = new ListTermsVersionsUseCase(fakeRepo);

    const result = await useCase.execute({ actor: operatorActor });

    expect(result.currentId).toBeNull();
    expect(result.versions).toHaveLength(0);
  });

  it('AC-15: tenant-user actor throws NotPlatformOperatorError with code FORBIDDEN', async () => {
    const fakeRepo = new FakeTermsVersionRepository();
    const useCase = new ListTermsVersionsUseCase(fakeRepo);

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
