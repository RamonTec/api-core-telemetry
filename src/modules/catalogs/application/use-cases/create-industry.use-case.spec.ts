import type { Actor } from '../../../../shared/application/actor.js';
import { FakeAuditLog } from '../../../../shared/application/ports/__fakes__/audit-log.fake.js';
import { FakeClock } from '../../../../shared/application/ports/__fakes__/clock.fake.js';
import { FakeIdGenerator } from '../../../../shared/application/ports/__fakes__/id-generator.fake.js';
import { ValidationError } from '../../../../shared/domain/validation.error.js';
import {
  IndustryAlreadyExistsError,
  NotPlatformOperatorError,
} from '../../domain/errors.js';
import { FakeIndustryRepository } from '../ports/__fakes__/industry-repository.fake.js';
import { CreateIndustryUseCase } from './create-industry.use-case.js';

describe('CreateIndustryUseCase', () => {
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
    const industries = new FakeIndustryRepository();
    const audit = new FakeAuditLog();
    const clock = new FakeClock(1_000);
    const ids = new FakeIdGenerator();
    const useCase = new CreateIndustryUseCase({
      industries,
      audit,
      clock,
      ids,
    });
    return { useCase, industries, audit, clock, ids };
  }

  it('AC-7: creates active industry with generated id and audits catalogs.industry.create / created without tenantId', async () => {
    const { useCase, industries, audit } = setup();

    const result = await useCase.execute({
      actor: operatorActor,
      code: '  4923.1-A  ',
      name: '  Transporte de carga pesada  ',
    });

    const expectedId = '00000000-0000-7000-8000-000000000001';
    expect(result.id).toBe(expectedId);
    expect(result.code).toBe('4923.1-A');
    expect(result.name).toBe('Transporte de carga pesada');
    expect(result.active).toBe(true);

    const saved = await industries.findById(expectedId);
    expect(saved).toEqual(result);

    expect(audit.events).toHaveLength(1);
    const event = audit.events[0]!;
    expect(event.op).toBe('catalogs.industry.create');
    expect(event.actor).toBe('op-user-1');
    expect(event.tenantId).toBeUndefined();
    expect(event.result).toBe('created');
    expect(event.succeeded).toBe(true);
    expect(event.fields).toMatchObject({
      code: '  4923.1-A  ',
      industryId: expectedId,
    });
  });

  it('AC-8: duplicate code or name throws IndustryAlreadyExistsError, saves nothing and audits conflict', async () => {
    const { useCase, industries, audit } = setup();

    await useCase.execute({
      actor: operatorActor,
      code: '4923',
      name: 'Transporte de carga',
    });
    audit.reset();

    await expect(
      useCase.execute({
        actor: operatorActor,
        code: '4923',
        name: 'Otro nombre',
      }),
    ).rejects.toThrow(IndustryAlreadyExistsError);

    expect(audit.events).toHaveLength(1);
    const event = audit.events[0]!;
    expect(event.op).toBe('catalogs.industry.create');
    expect(event.actor).toBe('op-user-1');
    expect(event.tenantId).toBeUndefined();
    expect(event.result).toBe('conflict');
    expect(event.succeeded).toBe(false);
    expect(event.fields).toMatchObject({ code: '4923' });

    expect(industries.items).toHaveLength(1);
  });

  it('AC-10: tenant-user actor throws NotPlatformOperatorError and audits forbidden', async () => {
    const { useCase, industries, audit } = setup();

    await expect(
      useCase.execute({
        actor: tenantActor,
        code: '4923',
        name: 'Transporte de carga',
      }),
    ).rejects.toThrow(NotPlatformOperatorError);

    expect(audit.events).toHaveLength(1);
    const event = audit.events[0]!;
    expect(event.op).toBe('catalogs.industry.create');
    expect(event.actor).toBe('tenant-user-1');
    expect(event.result).toBe('forbidden');
    expect(event.succeeded).toBe(false);

    expect(industries.items).toHaveLength(0);
  });

  it('validation error on invalid code/name throws ValidationError and audits invalid', async () => {
    const { useCase, industries, audit } = setup();

    await expect(
      useCase.execute({
        actor: operatorActor,
        code: 'invalid code!',
        name: 'Transporte',
      }),
    ).rejects.toThrow(ValidationError);

    expect(audit.events).toHaveLength(1);
    const event = audit.events[0]!;
    expect(event.op).toBe('catalogs.industry.create');
    expect(event.result).toBe('invalid');
    expect(event.succeeded).toBe(false);

    expect(industries.items).toHaveLength(0);
  });
});
