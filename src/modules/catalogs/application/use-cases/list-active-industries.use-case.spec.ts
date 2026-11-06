import { Industry } from '../../domain/industry.js';
import { FakeIndustryRepository } from '../ports/__fakes__/industry-repository.fake.js';
import { ListActiveIndustriesUseCase } from './list-active-industries.use-case.js';

describe('ListActiveIndustriesUseCase', () => {
  const activeB = Industry.restore({
    id: 'id-b',
    code: '2000',
    name: 'Minería',
    active: true,
  });
  const inactive = Industry.restore({
    id: 'id-c',
    code: '3000',
    name: 'Construcción',
    active: false,
  });
  const activeA = Industry.restore({
    id: 'id-a',
    code: '1000',
    name: 'Agricultura',
    active: true,
  });

  it('AC-6: returns only active industries ordered by name', async () => {
    const fakeRepo = new FakeIndustryRepository([activeB, inactive, activeA]);
    const useCase = new ListActiveIndustriesUseCase(fakeRepo);

    const result = await useCase.execute();

    expect(result).toHaveLength(2);
    expect(result.map((i) => i.name)).toEqual(['Agricultura', 'Minería']);
    expect(result.every((i) => i.active)).toBe(true);
  });
});
