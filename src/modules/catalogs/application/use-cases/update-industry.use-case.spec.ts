import type { Actor } from '../../../../shared/application/actor.js';
import { FakeAuditLog } from '../../../../shared/application/ports/__fakes__/audit-log.fake.js';
import { FakeClock } from '../../../../shared/application/ports/__fakes__/clock.fake.js';
import { ValidationError } from '../../../../shared/domain/validation.error.js';
import {
  IndustryAlreadyExistsError,
  IndustryNotFoundError,
  NotPlatformOperatorError,
} from '../../domain/errors.js';
import { Industry } from '../../domain/industry.js';
import { FakeIndustryRepository } from '../ports/__fakes__/industry-repository.fake.js';
import { UpdateIndustryUseCase } from './update-industry.use-case.js';

describe('UpdateIndustryUseCase', () => {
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

  const initialIndustry = Industry.create({
    id: '00000000-0000-7000-8000-000000000001',
    code: '4923',
    name: 'Transporte de carga',
  });

  const secondIndustry = Industry.create({
    id: '00000000-0000-7000-8000-000000000002',
    code: '1010',
    name: 'Agricultura',
  });

  function setup() {
    const industries = new FakeIndustryRepository([
      initialIndustry,
      secondIndustry,
    ]);
    const audit = new FakeAuditLog();
    const clock = new FakeClock(1_000);
    const useCase = new UpdateIndustryUseCase({
      industries,
      audit,
      clock,
    });
    return { useCase, industries, audit, clock };
  }

  it('AC-9: renames, deactivates, and reactivates an industry and audits updated; inactive item appears in findById and listAll', async () => {
    const { useCase, industries, audit } = setup();

    // 1. Rename
    const renamed = await useCase.execute({
      actor: operatorActor,
      industryId: initialIndustry.id,
      name: '  Transporte de carga pesada  ',
    });

    expect(renamed.name).toBe('Transporte de carga pesada');
    expect(renamed.active).toBe(true);
    expect(audit.events).toHaveLength(1);
    expect(audit.events[0]).toMatchObject({
      op: 'catalogs.industry.update',
      actor: 'op-user-1',
      tenantId: undefined,
      result: 'updated',
      succeeded: true,
      fields: { industryId: initialIndustry.id },
    });
    audit.reset();

    // 2. Deactivate
    const deactivated = await useCase.execute({
      actor: operatorActor,
      industryId: initialIndustry.id,
      active: false,
    });
    expect(deactivated.active).toBe(false);
    expect(audit.events[0]?.result).toBe('updated');
    audit.reset();

    // Check deactivated item appears in findById and listAll, but not in listActive
    const found = await industries.findById(initialIndustry.id);
    expect(found?.active).toBe(false);
    const all = await industries.listAll();
    expect(all.some((i) => i.id === initialIndustry.id)).toBe(true);
    const activeOnly = await industries.listActive();
    expect(activeOnly.some((i) => i.id === initialIndustry.id)).toBe(false);

    // 3. Reactivate
    const reactivated = await useCase.execute({
      actor: operatorActor,
      industryId: initialIndustry.id,
      active: true,
    });
    expect(reactivated.active).toBe(true);
    expect(audit.events[0]?.result).toBe('updated');
  });

  it('AC-9: non-existent id throws IndustryNotFoundError and audits not_found', async () => {
    const { useCase, audit } = setup();

    await expect(
      useCase.execute({
        actor: operatorActor,
        industryId: 'non-existent-id',
        name: 'Nuevo nombre',
      }),
    ).rejects.toThrow(IndustryNotFoundError);

    expect(audit.events).toHaveLength(1);
    expect(audit.events[0]).toMatchObject({
      op: 'catalogs.industry.update',
      result: 'not_found',
      succeeded: false,
      fields: { industryId: 'non-existent-id' },
    });
  });

  it('AC-9: renaming to duplicate name of another industry throws IndustryAlreadyExistsError and audits conflict', async () => {
    const { useCase, industries, audit } = setup();

    await expect(
      useCase.execute({
        actor: operatorActor,
        industryId: initialIndustry.id,
        name: 'Agricultura',
      }),
    ).rejects.toThrow(IndustryAlreadyExistsError);

    expect(audit.events).toHaveLength(1);
    expect(audit.events[0]).toMatchObject({
      op: 'catalogs.industry.update',
      result: 'conflict',
      succeeded: false,
      fields: { industryId: initialIndustry.id },
    });

    const unChanged = await industries.findById(initialIndustry.id);
    expect(unChanged?.name).toBe('Transporte de carga');
  });

  it('AC-10: tenant-user actor throws NotPlatformOperatorError and audits forbidden', async () => {
    const { useCase, audit } = setup();

    await expect(
      useCase.execute({
        actor: tenantActor,
        industryId: initialIndustry.id,
        name: 'Nuevo nombre',
      }),
    ).rejects.toThrow(NotPlatformOperatorError);

    expect(audit.events).toHaveLength(1);
    expect(audit.events[0]).toMatchObject({
      op: 'catalogs.industry.update',
      result: 'forbidden',
      succeeded: false,
    });
  });

  it('invalid name throws ValidationError and audits invalid', async () => {
    const { useCase, audit } = setup();

    await expect(
      useCase.execute({
        actor: operatorActor,
        industryId: initialIndustry.id,
        name: 'X',
      }),
    ).rejects.toThrow(ValidationError);

    expect(audit.events).toHaveLength(1);
    expect(audit.events[0]).toMatchObject({
      op: 'catalogs.industry.update',
      result: 'invalid',
      succeeded: false,
    });
  });
});
