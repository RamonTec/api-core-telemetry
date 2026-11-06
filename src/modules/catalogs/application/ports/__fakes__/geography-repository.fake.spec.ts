import { FakeGeographyRepository } from './geography-repository.fake.js';

describe('FakeGeographyRepository', () => {
  const miranda = { id: 13, isoCode: 'VE-M', name: 'Miranda' };
  const zulia = { id: 23, isoCode: 'VE-V', name: 'Zulia' };
  const anzoategui = { id: 2, isoCode: 'VE-B', name: 'Anzoátegui' };

  const chacao = { id: 1301, stateId: 13, name: 'Chacao' };
  const baruta = { id: 1302, stateId: 13, name: 'Baruta' };
  const maracaibo = { id: 2301, stateId: 23, name: 'Maracaibo' };

  const elRecreo = { id: 130101, municipalityId: 1301, name: 'El Recreo' };

  it('lists states ordered by name', async () => {
    const fake = new FakeGeographyRepository({
      states: [zulia, anzoategui, miranda],
    });

    const result = await fake.listStates();
    expect(result.map((s) => s.name)).toEqual([
      'Anzoátegui',
      'Miranda',
      'Zulia',
    ]);
  });

  it('lists municipalities for an existing state ordered by name', async () => {
    const fake = new FakeGeographyRepository({
      states: [miranda, zulia],
      municipalities: [chacao, maracaibo, baruta],
    });

    const result = await fake.listMunicipalities(13);
    expect(result).not.toBeNull();
    expect(result!.map((m) => m.name)).toEqual(['Baruta', 'Chacao']);
  });

  it('returns null when listing municipalities for a non-existent state', async () => {
    const fake = new FakeGeographyRepository({
      states: [miranda],
      municipalities: [chacao],
    });

    const result = await fake.listMunicipalities(999);
    expect(result).toBeNull();
  });

  it('lists parishes for an existing municipality ordered by name', async () => {
    const fake = new FakeGeographyRepository({
      municipalities: [chacao],
      parishes: [elRecreo],
    });

    const result = await fake.listParishes(1301);
    expect(result).not.toBeNull();
    expect(result!.map((p) => p.name)).toEqual(['El Recreo']);
  });

  it('returns null when listing parishes for a non-existent municipality', async () => {
    const fake = new FakeGeographyRepository({
      municipalities: [chacao],
    });

    const result = await fake.listParishes(999);
    expect(result).toBeNull();
  });

  it('finds parish detail when parish, municipality, and state exist', async () => {
    const fake = new FakeGeographyRepository({
      states: [miranda],
      municipalities: [chacao],
      parishes: [elRecreo],
    });

    const result = await fake.findParish(130101);
    expect(result).toEqual({
      parish: elRecreo,
      municipality: chacao,
      state: miranda,
    });
  });

  it('returns null when parish does not exist', async () => {
    const fake = new FakeGeographyRepository();
    const result = await fake.findParish(999);
    expect(result).toBeNull();
  });
});
