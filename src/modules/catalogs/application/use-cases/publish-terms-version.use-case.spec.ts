import type { Actor } from '../../../../shared/application/actor.js';
import { FakeAuditLog } from '../../../../shared/application/ports/__fakes__/audit-log.fake.js';
import { FakeClock } from '../../../../shared/application/ports/__fakes__/clock.fake.js';
import { FakeIdGenerator } from '../../../../shared/application/ports/__fakes__/id-generator.fake.js';
import { ValidationError } from '../../../../shared/domain/validation.error.js';
import {
  NotPlatformOperatorError,
  TermsVersionAlreadyExistsError,
} from '../../domain/errors.js';
import { FakeTermsVersionRepository } from '../ports/__fakes__/terms-version-repository.fake.js';
import { GetCurrentTermsUseCase } from './get-current-terms.use-case.js';
import { PublishTermsVersionUseCase } from './publish-terms-version.use-case.js';

describe('PublishTermsVersionUseCase', () => {
  const hash =
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const url = 'https://example.com/terms.pdf';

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

  function setup() {
    const terms = new FakeTermsVersionRepository();
    const audit = new FakeAuditLog();
    const clock = new FakeClock(new Date('2026-03-01T12:00:00.000Z'));
    const ids = new FakeIdGenerator();
    const useCase = new PublishTermsVersionUseCase({
      terms,
      audit,
      clock,
      ids,
    });
    return { useCase, terms, audit, clock, ids };
  }

  it('AC-11: publishes version with publishedAt from clock.nowDate() and audits catalogs.terms.publish / published without tenantId', async () => {
    const { useCase, terms, audit, clock } = setup();

    const result = await useCase.execute({
      actor: operatorActor,
      version: '  1.0.0  ',
      documentUrl: url,
      contentHash: hash,
    });

    const expectedId = '00000000-0000-7000-8000-000000000001';
    expect(result.id).toBe(expectedId);
    expect(result.version).toBe('1.0.0');
    expect(result.documentUrl).toBe(url);
    expect(result.contentHash).toBe(hash);
    expect(result.publishedAt.getTime()).toBe(clock.nowDate().getTime());

    const saved = await terms.findCurrent();
    expect(saved).toEqual(result);

    expect(audit.events).toHaveLength(1);
    const event = audit.events[0]!;
    expect(event.op).toBe('catalogs.terms.publish');
    expect(event.actor).toBe('op-user-1');
    expect(event.tenantId).toBeUndefined();
    expect(event.result).toBe('published');
    expect(event.succeeded).toBe(true);
    expect(event.fields).toMatchObject({
      version: '  1.0.0  ',
      termsVersionId: expectedId,
    });
  });

  it('AC-12: duplicate version throws TermsVersionAlreadyExistsError, saves nothing and audits conflict', async () => {
    const { useCase, terms, audit } = setup();

    await useCase.execute({
      actor: operatorActor,
      version: '1.0',
      documentUrl: url,
      contentHash: hash,
    });
    audit.reset();

    await expect(
      useCase.execute({
        actor: operatorActor,
        version: '1.0',
        documentUrl: 'https://example.com/other.pdf',
        contentHash: hash,
      }),
    ).rejects.toThrow(TermsVersionAlreadyExistsError);

    expect(audit.events).toHaveLength(1);
    expect(audit.events[0]).toMatchObject({
      op: 'catalogs.terms.publish',
      result: 'conflict',
      succeeded: false,
      fields: { version: '1.0' },
    });

    expect(terms.items).toHaveLength(1);
  });

  it('AC-12: invalid URL or contentHash throws ValidationError, saves nothing and audits invalid', async () => {
    const { useCase, terms, audit } = setup();

    await expect(
      useCase.execute({
        actor: operatorActor,
        version: '1.0',
        documentUrl: 'http://insecure.example.com',
        contentHash: 'short-hash',
      }),
    ).rejects.toThrow(ValidationError);

    expect(audit.events).toHaveLength(1);
    expect(audit.events[0]).toMatchObject({
      op: 'catalogs.terms.publish',
      result: 'invalid',
      succeeded: false,
    });

    expect(terms.items).toHaveLength(0);
  });

  it('AC-13: after publishing v1 and then v2 with advanced clock, GetCurrentTermsUseCase returns v2', async () => {
    const { useCase, terms, clock } = setup();
    const getCurrentUseCase = new GetCurrentTermsUseCase(terms);

    const v1 = await useCase.execute({
      actor: operatorActor,
      version: '1.0',
      documentUrl: url,
      contentHash: hash,
    });

    clock.advance(3_600_000); // 1 hour later

    const v2 = await useCase.execute({
      actor: operatorActor,
      version: '2.0',
      documentUrl: url,
      contentHash: hash,
    });

    const current = await getCurrentUseCase.execute();
    expect(current).toEqual(v2);
    expect(current).not.toEqual(v1);
    expect(current.version).toBe('2.0');
  });

  it('AC-15: non-operator actor throws NotPlatformOperatorError and audits forbidden', async () => {
    const { useCase, terms, audit } = setup();

    await expect(
      useCase.execute({
        actor: tenantActor,
        version: '1.0',
        documentUrl: url,
        contentHash: hash,
      }),
    ).rejects.toThrow(NotPlatformOperatorError);

    expect(audit.events).toHaveLength(1);
    expect(audit.events[0]).toMatchObject({
      op: 'catalogs.terms.publish',
      result: 'forbidden',
      succeeded: false,
    });

    expect(terms.items).toHaveLength(0);
  });
});
