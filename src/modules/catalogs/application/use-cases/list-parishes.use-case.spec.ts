import { MunicipalityNotFoundError } from '../../domain/errors.js';
import { FakeGeographyRepository } from '../ports/__fakes__/geography-repository.fake.js';
import { ListParishesUseCase } from './list-parishes.use-case.js';

describe('ListParishesUseCase', () => {
  const chacaoMun = { id: 1301, stateId: 13, name: 'Chacao' };
  const barutaMun = { id: 1302, stateId: 13, name: 'Baruta' };

  const chacaoParish = {
    id: 130101,
    municipalityId: 1301,
    name: 'Chacao',
  };
  const barutaParish = {
    id: 130201,
    municipalityId: 1302,
    name: 'Nuestra Señora del Rosario de Baruta',
  };
  const elCafetal = {
    id: 130202,
    municipalityId: 1302,
    name: 'El Cafetal',
  };
  const lasMinas = {
    id: 130203,
    municipalityId: 1302,
    name: 'Las Minas de Baruta',
  };

  const fakeRepo = new FakeGeographyRepository({
    municipalities: [chacaoMun, barutaMun],
    parishes: [lasMinas, chacaoParish, elCafetal, barutaParish],
  });

  const useCase = new ListParishesUseCase(fakeRepo);

  it('AC-3: returns only parishes for the requested municipality ordered by name', async () => {
    const result = await useCase.execute({ municipalityId: 1302 });

    expect(result).toHaveLength(3);
    expect(result.map((p) => p.name)).toEqual([
      'El Cafetal',
      'Las Minas de Baruta',
      'Nuestra Señora del Rosario de Baruta',
    ]);
    expect(result.every((p) => p.municipalityId === 1302)).toBe(true);

    const chacaoResult = await useCase.execute({ municipalityId: 1301 });
    expect(chacaoResult).toHaveLength(1);
    expect(chacaoResult[0]?.name).toBe('Chacao');
  });

  it('AC-4: non-existent municipality throws MunicipalityNotFoundError with code NOT_FOUND', async () => {
    await expect(useCase.execute({ municipalityId: 9999 })).rejects.toThrow(
      MunicipalityNotFoundError,
    );

    try {
      await useCase.execute({ municipalityId: 9999 });
      expect.unreachable('Should have thrown MunicipalityNotFoundError');
    } catch (err) {
      expect(err).toBeInstanceOf(MunicipalityNotFoundError);
      const munErr = err as MunicipalityNotFoundError;
      expect(munErr.code).toBe('NOT_FOUND');
      expect(munErr.municipalityId).toBe(9999);
    }
  });
});
