import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';
import { testConfig } from '../../../../../test/support/test-env.js';
import { PrismaGeographyRepository } from './prisma-geography.repository.js';

describe('PrismaGeographyRepository (e2e)', () => {
  let prisma: PrismaService;
  let repository: PrismaGeographyRepository;

  beforeAll(() => {
    prisma = new PrismaService(testConfig());
    repository = new PrismaGeographyRepository(prisma);
  });

  afterAll(async () => {
    await prisma.onApplicationShutdown();
  });

  describe('listStates', () => {
    it('AC-1: returns 25 states as specified in README, including VE-W', async () => {
      const states = await repository.listStates();

      expect(states).toHaveLength(25);
      const veW = states.find((s) => s.isoCode === 'VE-W');
      expect(veW).toBeDefined();
      expect(veW?.name).toBe('Dependencias Federales');
    });

    it('AC-2: returns states ordered by name ascending', async () => {
      const states = await repository.listStates();

      const names = states.map((s) => s.name);
      const sortedNames = [...names].sort((a, b) => a.localeCompare(b));
      expect(names).toEqual(sortedNames);
    });
  });

  describe('listMunicipalities', () => {
    it('AC-3: returns only Libertador for Distrito Capital', async () => {
      const states = await repository.listStates();
      const distritoCapital = states.find((s) => s.isoCode === 'VE-A');
      expect(distritoCapital).toBeDefined();

      const municipalities = await repository.listMunicipalities(
        distritoCapital!.id,
      );
      expect(municipalities).not.toBeNull();
      expect(municipalities).toHaveLength(1);
      expect(municipalities![0]).toEqual({
        id: 2401,
        stateId: distritoCapital!.id,
        name: 'Libertador',
      });
    });

    it('AC-3: returns null when stateId does not exist', async () => {
      const result = await repository.listMunicipalities(99999);
      expect(result).toBeNull();
    });
  });

  describe('listParishes', () => {
    it('AC-3: returns 22 parishes for Libertador ordered by name', async () => {
      const parishes = await repository.listParishes(2401);
      expect(parishes).not.toBeNull();
      expect(parishes).toHaveLength(22);

      const names = parishes!.map((p) => p.name);
      const sortedNames = [...names].sort((a, b) => a.localeCompare(b));
      expect(names).toEqual(sortedNames);
    });

    it('AC-3: returns null when municipalityId does not exist', async () => {
      const result = await repository.listParishes(99999);
      expect(result).toBeNull();
    });
  });

  describe('findParish', () => {
    it('AC-5: returns parish, municipality, and state for existing parish', async () => {
      const result = await repository.findParish(240101);
      expect(result).not.toBeNull();
      expect(result).toEqual({
        parish: {
          id: 240101,
          municipalityId: 2401,
          name: 'Altagracia',
        },
        municipality: {
          id: 2401,
          stateId: 24,
          name: 'Libertador',
        },
        state: {
          id: 24,
          isoCode: 'VE-A',
          name: 'Distrito Capital',
        },
      });
    });

    it('AC-5: returns null when parishId does not exist', async () => {
      const result = await repository.findParish(9999999);
      expect(result).toBeNull();
    });
  });
});
