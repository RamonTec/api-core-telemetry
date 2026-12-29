import { NoCurrentTermsError } from '../../domain/errors.js';
import { TermsVersion } from '../../domain/terms-version.js';
import { FakeTermsVersionRepository } from '../ports/__fakes__/terms-version-repository.fake.js';
import { GetCurrentTermsUseCase } from './get-current-terms.use-case.js';

describe('GetCurrentTermsUseCase', () => {
  const hash =
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const url = 'https://example.com/terms.pdf';

  it('AC-14: throws NoCurrentTermsError with code NOT_FOUND when there are no versions', async () => {
    const fakeRepo = new FakeTermsVersionRepository();
    const useCase = new GetCurrentTermsUseCase(fakeRepo);

    await expect(useCase.execute()).rejects.toThrow(NoCurrentTermsError);

    try {
      await useCase.execute();
      expect.unreachable('Should have thrown NoCurrentTermsError');
    } catch (err) {
      expect(err).toBeInstanceOf(NoCurrentTermsError);
      const termsErr = err as NoCurrentTermsError;
      expect(termsErr.code).toBe('NOT_FOUND');
    }
  });

  it('AC-13: returns the current (most recently published) terms version', async () => {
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
    const useCase = new GetCurrentTermsUseCase(fakeRepo);

    const result = await useCase.execute();
    expect(result).toEqual(v2);
  });
});
