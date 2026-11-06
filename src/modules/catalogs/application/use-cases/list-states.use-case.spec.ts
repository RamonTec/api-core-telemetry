import { FakeGeographyRepository } from '../ports/__fakes__/geography-repository.fake.js';
import { ListStatesUseCase } from './list-states.use-case.js';

describe('ListStatesUseCase', () => {
  it('AC-2: returns states ordered by name', async () => {
    const states = [
      { id: 23, isoCode: 'VE-V', name: 'Zulia' },
      { id: 1, isoCode: 'VE-A', name: 'Amazonas' },
      { id: 13, isoCode: 'VE-M', name: 'Miranda' },
    ];
    const fakeRepo = new FakeGeographyRepository({ states });
    const useCase = new ListStatesUseCase(fakeRepo);

    const result = await useCase.execute();

    expect(result).toHaveLength(3);
    expect(result.map((s) => s.name)).toEqual(['Amazonas', 'Miranda', 'Zulia']);
  });
});
