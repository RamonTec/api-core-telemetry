import { IndustryAlreadyExistsError } from '../../../domain/errors.js';
import { Industry } from '../../../domain/industry.js';
import { FakeIndustryRepository } from './industry-repository.fake.js';

describe('FakeIndustryRepository', () => {
  const ind1 = Industry.restore({
    id: 'id-1',
    code: '4923',
    name: 'Transporte de carga',
    active: true,
  });
  const ind2 = Industry.restore({
    id: 'id-2',
    code: '1010',
    name: 'Agricultura',
    active: false,
  });
  const ind3 = Industry.restore({
    id: 'id-3',
    code: '2020',
    name: 'Minería',
    active: true,
  });

  it('listActive returns only active industries sorted by name', async () => {
    const fake = new FakeIndustryRepository([ind1, ind2, ind3]);
    const result = await fake.listActive();

    expect(result.map((i) => i.id)).toEqual(['id-3', 'id-1']);
  });

  it('listAll returns all industries sorted by name', async () => {
    const fake = new FakeIndustryRepository([ind1, ind2, ind3]);
    const result = await fake.listAll();

    expect(result.map((i) => i.id)).toEqual(['id-2', 'id-3', 'id-1']);
  });

  it('findById finds by id and returns null if missing', async () => {
    const fake = new FakeIndustryRepository([ind1]);
    expect(await fake.findById('id-1')).toEqual(ind1);
    expect(await fake.findById('id-999')).toBeNull();
  });

  it('create adds industry when no collision', async () => {
    const fake = new FakeIndustryRepository();
    await fake.create(ind1);

    expect(await fake.findById('id-1')).toEqual(ind1);
  });

  it('create throws IndustryAlreadyExistsError on duplicate code (case/accent insensitive)', async () => {
    const fake = new FakeIndustryRepository([ind1]);
    const duplicate = Industry.restore({
      id: 'id-new',
      code: '4923',
      name: 'Otro nombre',
      active: true,
    });

    await expect(fake.create(duplicate)).rejects.toThrow(
      IndustryAlreadyExistsError,
    );
  });

  it('create throws IndustryAlreadyExistsError on duplicate name (case/accent insensitive)', async () => {
    const fake = new FakeIndustryRepository([ind1]);
    const duplicate = Industry.restore({
      id: 'id-new',
      code: '9999',
      name: 'transporte de carga',
      active: true,
    });

    await expect(fake.create(duplicate)).rejects.toThrow(
      IndustryAlreadyExistsError,
    );
  });

  it('update modifies industry and checks uniqueness against other items', async () => {
    const fake = new FakeIndustryRepository([ind1, ind2]);
    const updated = ind1.rename('Transporte terrestre');
    await fake.update(updated);

    expect(await fake.findById('id-1')).toEqual(updated);

    // collision with ind2
    const conflicting = ind1.rename('Agricultura');
    await expect(fake.update(conflicting)).rejects.toThrow(
      IndustryAlreadyExistsError,
    );
  });
});
