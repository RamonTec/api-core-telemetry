import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';
import { testConfig } from '../../../../../test/support/test-env.js';
import { TermsVersionAlreadyExistsError } from '../../domain/errors.js';
import { TermsVersion } from '../../domain/terms-version.js';
import { PrismaTermsVersionRepository } from './prisma-terms-version.repository.js';

describe('PrismaTermsVersionRepository (e2e)', () => {
  let prisma: PrismaService;
  let repository: PrismaTermsVersionRepository;

  beforeAll(() => {
    prisma = new PrismaService(testConfig());
    repository = new PrismaTermsVersionRepository(prisma);
  });

  afterAll(async () => {
    await prisma.onApplicationShutdown();
  });

  beforeEach(async () => {
    await prisma.client.termsVersion.deleteMany();
  });

  describe('AC-11: create and listAll preserving milliseconds', () => {
    it('AC-11: create + listAll preserves all fields and publishedAt milliseconds', async () => {
      const publishedAt = new Date('2026-11-06T12:34:56.789Z');
      const version = TermsVersion.publish({
        id: '11111111-1111-1111-1111-111111111111',
        version: '2026.1',
        documentUrl: 'https://legal.example.com/terms/v2026.1.pdf',
        contentHash: 'a'.repeat(64),
        publishedAt,
      });

      await repository.create(version);

      const all = await repository.listAll();
      expect(all).toHaveLength(1);
      expect(all[0]).toEqual(version);
      expect(all[0]?.publishedAt.getTime()).toBe(publishedAt.getTime());
    });
  });

  describe('AC-12: unique version constraint', () => {
    it('AC-12: creating duplicate version throws TermsVersionAlreadyExistsError and table keeps 1 row', async () => {
      const v1 = TermsVersion.publish({
        id: '11111111-1111-1111-1111-111111111111',
        version: '2026.1',
        documentUrl: 'https://legal.example.com/terms/v2026.1.pdf',
        contentHash: 'a'.repeat(64),
        publishedAt: new Date('2026-01-01T00:00:00.000Z'),
      });
      const v2 = TermsVersion.publish({
        id: '22222222-2222-2222-2222-222222222222',
        version: '2026.1',
        documentUrl: 'https://legal.example.com/terms/v2026.1-other.pdf',
        contentHash: 'b'.repeat(64),
        publishedAt: new Date('2026-02-01T00:00:00.000Z'),
      });

      await repository.create(v1);

      await expect(repository.create(v2)).rejects.toThrow(
        TermsVersionAlreadyExistsError,
      );
      await expect(repository.create(v2)).rejects.toMatchObject({
        version: '2026.1',
      });

      const count = await prisma.client.termsVersion.count();
      expect(count).toBe(1);
    });
  });

  describe('AC-13: findCurrent', () => {
    it('AC-13: returns null when table is empty', async () => {
      const current = await repository.findCurrent();
      expect(current).toBeNull();
    });

    it('AC-13: returns the most recent version among distinct publishedAt dates', async () => {
      const v1 = TermsVersion.publish({
        id: '11111111-1111-1111-1111-111111111111',
        version: '2026.1',
        documentUrl: 'https://legal.example.com/terms/v2026.1.pdf',
        contentHash: 'a'.repeat(64),
        publishedAt: new Date('2026-01-01T00:00:00.000Z'),
      });
      const v2 = TermsVersion.publish({
        id: '22222222-2222-2222-2222-222222222222',
        version: '2026.2',
        documentUrl: 'https://legal.example.com/terms/v2026.2.pdf',
        contentHash: 'b'.repeat(64),
        publishedAt: new Date('2026-03-01T00:00:00.000Z'),
      });
      const v3 = TermsVersion.publish({
        id: '33333333-3333-3333-3333-333333333333',
        version: '2026.3',
        documentUrl: 'https://legal.example.com/terms/v2026.3.pdf',
        contentHash: 'c'.repeat(64),
        publishedAt: new Date('2026-02-01T00:00:00.000Z'),
      });

      await repository.create(v1);
      await repository.create(v2);
      await repository.create(v3);

      const current = await repository.findCurrent();
      expect(current).not.toBeNull();
      expect(current?.version).toBe('2026.2');
    });

    it('AC-13: tie-breaks on id desc when publishedAt dates are identical', async () => {
      const sameDate = new Date('2026-05-01T10:00:00.000Z');
      const vA = TermsVersion.publish({
        id: '11111111-1111-1111-1111-111111111111',
        version: '2026.A',
        documentUrl: 'https://legal.example.com/terms/vA.pdf',
        contentHash: 'a'.repeat(64),
        publishedAt: sameDate,
      });
      const vB = TermsVersion.publish({
        id: '22222222-2222-2222-2222-222222222222',
        version: '2026.B',
        documentUrl: 'https://legal.example.com/terms/vB.pdf',
        contentHash: 'b'.repeat(64),
        publishedAt: sameDate,
      });

      await repository.create(vA);
      await repository.create(vB);

      const current = await repository.findCurrent();
      expect(current).not.toBeNull();
      expect(current?.id).toBe('22222222-2222-2222-2222-222222222222');
      expect(current?.version).toBe('2026.B');
    });
  });

  describe('AC-15: listAll ordering', () => {
    it('AC-15: listAll orders from newest to oldest with id desc tie-breaker', async () => {
      const v1 = TermsVersion.publish({
        id: '11111111-1111-1111-1111-111111111111',
        version: '2026.1',
        documentUrl: 'https://legal.example.com/terms/v2026.1.pdf',
        contentHash: 'a'.repeat(64),
        publishedAt: new Date('2026-01-01T00:00:00.000Z'),
      });
      const v2 = TermsVersion.publish({
        id: '22222222-2222-2222-2222-222222222222',
        version: '2026.2',
        documentUrl: 'https://legal.example.com/terms/v2026.2.pdf',
        contentHash: 'b'.repeat(64),
        publishedAt: new Date('2026-03-01T00:00:00.000Z'),
      });
      const v3 = TermsVersion.publish({
        id: '33333333-3333-3333-3333-333333333333',
        version: '2026.3',
        documentUrl: 'https://legal.example.com/terms/v2026.3.pdf',
        contentHash: 'c'.repeat(64),
        publishedAt: new Date('2026-02-01T00:00:00.000Z'),
      });

      await repository.create(v1);
      await repository.create(v2);
      await repository.create(v3);

      const all = await repository.listAll();
      expect(all.map((v) => v.version)).toEqual(['2026.2', '2026.3', '2026.1']);
    });
  });
});
