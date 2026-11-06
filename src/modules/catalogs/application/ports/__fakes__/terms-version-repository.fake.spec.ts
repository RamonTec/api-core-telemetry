import { TermsVersionAlreadyExistsError } from '../../../domain/errors.js';
import { TermsVersion } from '../../../domain/terms-version.js';
import { FakeTermsVersionRepository } from './terms-version-repository.fake.js';

describe('FakeTermsVersionRepository', () => {
  const hash =
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const url = 'https://example.com/terms.pdf';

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

  it('findCurrent returns null when empty', async () => {
    const fake = new FakeTermsVersionRepository();
    expect(await fake.findCurrent()).toBeNull();
  });

  it('findCurrent returns the latest published version', async () => {
    const fake = new FakeTermsVersionRepository([v1, v2]);
    const current = await fake.findCurrent();
    expect(current?.id).toBe(v2.id);
  });

  it('listAll returns versions ordered by publishedAt desc, id desc', async () => {
    const fake = new FakeTermsVersionRepository([v1, v2]);
    const list = await fake.listAll();
    expect(list.map((v) => v.id)).toEqual([v2.id, v1.id]);
  });

  it('create saves version and throws on duplicate version', async () => {
    const fake = new FakeTermsVersionRepository([v1]);

    const duplicate = TermsVersion.restore({
      id: '00000000-0000-7000-8000-000000000003',
      version: '1.0',
      documentUrl: url,
      contentHash: hash,
      publishedAt: new Date('2026-03-01T00:00:00.000Z'),
    });

    await expect(fake.create(duplicate)).rejects.toThrow(
      TermsVersionAlreadyExistsError,
    );

    await fake.create(v2);
    expect(await fake.findCurrent()).toEqual(v2);
  });
});
