import { StateNotFoundError } from '../../domain/errors.js';
import { FakeGeographyRepository } from '../ports/__fakes__/geography-repository.fake.js';
import { ListMunicipalitiesUseCase } from './list-municipalities.use-case.js';

describe('ListMunicipalitiesUseCase', () => {
  const miranda = { id: 13, isoCode: 'VE-M', name: 'Miranda' };
  const zulia = { id: 23, isoCode: 'VE-V', name: 'Zulia' };

  const chacao = { id: 1301, stateId: 13, name: 'Chacao' };
  const baruta = { id: 1302, stateId: 13, name: 'Baruta' };
  const sucre = { id: 1303, stateId: 13, name: 'Sucre' };
  const maracaibo = { id: 2301, stateId: 23, name: 'Maracaibo' };
  const sanFrancisco = { id: 2302, stateId: 23, name: 'San Francisco' };

  const fakeRepo = new FakeGeographyRepository({
    states: [miranda, zulia],
    municipalities: [chacao, maracaibo, baruta, sanFrancisco, sucre],
  });

  const useCase = new ListMunicipalitiesUseCase(fakeRepo);

  it('AC-3: returns only municipalities for that state ordered by name (with data from two states in fake)', async () => {
    const result = await useCase.execute({ stateId: 13 });

    expect(result).toHaveLength(3);
    expect(result.map((m) => m.name)).toEqual(['Baruta', 'Chacao', 'Sucre']);
    expect(result.every((m) => m.stateId === 13)).toBe(true);

    const zuliaResult = await useCase.execute({ stateId: 23 });
    expect(zuliaResult).toHaveLength(2);
    expect(zuliaResult.map((m) => m.name)).toEqual([
      'Maracaibo',
      'San Francisco',
    ]);
    expect(zuliaResult.every((m) => m.stateId === 23)).toBe(true);
  });

  it('AC-4: non-existent state throws StateNotFoundError with code NOT_FOUND', async () => {
    await expect(useCase.execute({ stateId: 999 })).rejects.toThrow(
      StateNotFoundError,
    );

    try {
      await useCase.execute({ stateId: 999 });
      expect.unreachable('Should have thrown StateNotFoundError');
    } catch (err) {
      expect(err).toBeInstanceOf(StateNotFoundError);
      const stateErr = err as StateNotFoundError;
      expect(stateErr.code).toBe('NOT_FOUND');
      expect(stateErr.stateId).toBe(999);
    }
  });
});
