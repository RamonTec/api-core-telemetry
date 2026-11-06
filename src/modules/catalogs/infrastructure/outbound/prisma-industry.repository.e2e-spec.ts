import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';
import { testConfig } from '../../../../../test/support/test-env.js';
import { IndustryAlreadyExistsError } from '../../domain/errors.js';
import { Industry } from '../../domain/industry.js';
import { PrismaIndustryRepository } from './prisma-industry.repository.js';

describe('PrismaIndustryRepository (e2e)', () => {
  let prisma: PrismaService;
  let repository: PrismaIndustryRepository;

  beforeAll(() => {
    prisma = new PrismaService(testConfig());
    repository = new PrismaIndustryRepository(prisma);
  });

  afterAll(async () => {
    await prisma.onApplicationShutdown();
  });

  beforeEach(async () => {
    await prisma.client.industry.deleteMany();
  });

  describe('AC-6: listActive and listAll', () => {
    it('AC-6: listActive excludes inactive and orders by name; listAll includes all', async () => {
      const ind1 = Industry.create({
        id: '11111111-1111-1111-1111-111111111111',
        code: 'SEC-Z',
        name: 'Zootecnia',
      });
      const ind2 = Industry.create({
        id: '22222222-2222-2222-2222-222222222222',
        code: 'SEC-A',
        name: 'Agricultura',
      });
      const ind3 = Industry.create({
        id: '33333333-3333-3333-3333-333333333333',
        code: 'SEC-M',
        name: 'Minería',
      }).setActive(false);

      await repository.create(ind1);
      await repository.create(ind2);
      await repository.create(ind3);

      const active = await repository.listActive();
      expect(active).toHaveLength(2);
      expect(active.map((i) => i.name)).toEqual(['Agricultura', 'Zootecnia']);

      const all = await repository.listAll();
      expect(all).toHaveLength(3);
      expect(all.map((i) => i.name)).toEqual([
        'Agricultura',
        'Minería',
        'Zootecnia',
      ]);
    });
  });

  describe('AC-7: create and findById', () => {
    it('AC-7: create + findById returns the same active industry', async () => {
      const industry = Industry.create({
        id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        code: 'IND-01',
        name: 'Transporte',
      });

      await repository.create(industry);

      const found = await repository.findById(industry.id);
      expect(found).not.toBeNull();
      expect(found?.id).toBe(industry.id);
      expect(found?.code).toBe(industry.code);
      expect(found?.name).toBe(industry.name);
      expect(found?.active).toBe(true);
    });

    it('AC-7: findById returns null when id does not exist', async () => {
      const found = await repository.findById(
        '00000000-0000-0000-0000-000000000000',
      );
      expect(found).toBeNull();
    });
  });

  describe('AC-8: uniqueness constraint violations', () => {
    it('AC-8: creating "Construcción" then "CONSTRUCCION" throws IndustryAlreadyExistsError("name") and table keeps 1 row', async () => {
      const ind1 = Industry.create({
        id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        code: 'IND-01',
        name: 'Construcción',
      });
      const ind2 = Industry.create({
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        code: 'IND-02',
        name: 'CONSTRUCCION',
      });

      await repository.create(ind1);

      await expect(repository.create(ind2)).rejects.toThrow(
        IndustryAlreadyExistsError,
      );
      await expect(repository.create(ind2)).rejects.toMatchObject({
        field: 'name',
      });

      const count = await prisma.client.industry.count();
      expect(count).toBe(1);
    });

    it('AC-8: creating industry with duplicate code throws IndustryAlreadyExistsError("code") and table keeps 1 row', async () => {
      const ind1 = Industry.create({
        id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        code: 'SAME-CODE',
        name: 'Sector Primario',
      });
      const ind2 = Industry.create({
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        code: 'SAME-CODE',
        name: 'Sector Secundario',
      });

      await repository.create(ind1);

      await expect(repository.create(ind2)).rejects.toThrow(
        IndustryAlreadyExistsError,
      );
      await expect(repository.create(ind2)).rejects.toMatchObject({
        field: 'code',
      });

      const count = await prisma.client.industry.count();
      expect(count).toBe(1);
    });

    it('AC-8: updating to an already existing name throws IndustryAlreadyExistsError("name")', async () => {
      const ind1 = Industry.create({
        id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        code: 'CODE-1',
        name: 'Nombre Uno',
      });
      const ind2 = Industry.create({
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        code: 'CODE-2',
        name: 'Nombre Dos',
      });

      await repository.create(ind1);
      await repository.create(ind2);

      const updated = ind2.rename('Nombre Uno');
      await expect(repository.update(updated)).rejects.toThrow(
        IndustryAlreadyExistsError,
      );
      await expect(repository.update(updated)).rejects.toMatchObject({
        field: 'name',
      });
    });
  });

  describe('AC-9: update', () => {
    it('AC-9: update with active: false persists and findById still returns it', async () => {
      const industry = Industry.create({
        id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        code: 'IND-UPDATE',
        name: 'Original Name',
      });

      await repository.create(industry);

      const modified = industry.rename('Nuevo Nombre').setActive(false);
      await repository.update(modified);

      const found = await repository.findById(industry.id);
      expect(found).not.toBeNull();
      expect(found?.id).toBe(industry.id);
      expect(found?.code).toBe('IND-UPDATE');
      expect(found?.name).toBe('Nuevo Nombre');
      expect(found?.active).toBe(false);
    });
  });
});
