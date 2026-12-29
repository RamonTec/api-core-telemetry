import { ParishNotFoundError } from '../../domain/errors.js';
import { FakeGeographyRepository } from '../ports/__fakes__/geography-repository.fake.js';
import { GetParishUseCase } from './get-parish.use-case.js';

describe('GetParishUseCase', () => {
  const mirandaState = { id: 13, isoCode: 'VE-M', name: 'Miranda' };
  const chacaoMun = { id: 1301, stateId: 13, name: 'Chacao' };
  const chacaoParish = {
    id: 130101,
    municipalityId: 1301,
    name: 'Chacao',
  };

  const fakeRepo = new FakeGeographyRepository({
    states: [mirandaState],
    municipalities: [chacaoMun],
    parishes: [chacaoParish],
  });

  const useCase = new GetParishUseCase(fakeRepo);

  it('AC-5: returns parish, municipality and state for existing parish', async () => {
    const result = await useCase.execute({ parishId: 130101 });

    expect(result).toEqual({
      parish: chacaoParish,
      municipality: chacaoMun,
      state: mirandaState,
    });
  });

  it('AC-5: non-existent parish throws ParishNotFoundError with code NOT_FOUND', async () => {
    await expect(useCase.execute({ parishId: 999999 })).rejects.toThrow(
      ParishNotFoundError,
    );

    try {
      await useCase.execute({ parishId: 999999 });
      expect.unreachable('Should have thrown ParishNotFoundError');
    } catch (err) {
      expect(err).toBeInstanceOf(ParishNotFoundError);
      const parishErr = err as ParishNotFoundError;
      expect(parishErr.code).toBe('NOT_FOUND');
      expect(parishErr.parishId).toBe(999999);
    }
  });
});
