import type {
  Municipality,
  Parish,
  ParishDetail,
  State,
} from '../../../domain/geography.js';
import type { GeographyRepositoryPort } from '../geography-repository.port.js';

export class FakeGeographyRepository implements GeographyRepositoryPort {
  private readonly states: State[];
  private readonly municipalities: Municipality[];
  private readonly parishes: Parish[];

  constructor(data?: {
    states?: State[];
    municipalities?: Municipality[];
    parishes?: Parish[];
  }) {
    this.states = data?.states ? [...data.states] : [];
    this.municipalities = data?.municipalities ? [...data.municipalities] : [];
    this.parishes = data?.parishes ? [...data.parishes] : [];
  }

  async listStates(): Promise<State[]> {
    return [...this.states].sort((a, b) =>
      a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }),
    );
  }

  async listMunicipalities(stateId: number): Promise<Municipality[] | null> {
    const stateExists = this.states.some((s) => s.id === stateId);
    if (!stateExists) {
      return null;
    }
    return this.municipalities
      .filter((m) => m.stateId === stateId)
      .sort((a, b) =>
        a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }),
      );
  }

  async listParishes(municipalityId: number): Promise<Parish[] | null> {
    const municipalityExists = this.municipalities.some(
      (m) => m.id === municipalityId,
    );
    if (!municipalityExists) {
      return null;
    }
    return this.parishes
      .filter((p) => p.municipalityId === municipalityId)
      .sort((a, b) =>
        a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }),
      );
  }

  async findParish(parishId: number): Promise<ParishDetail | null> {
    const parish = this.parishes.find((p) => p.id === parishId);
    if (!parish) {
      return null;
    }
    const municipality = this.municipalities.find(
      (m) => m.id === parish.municipalityId,
    );
    if (!municipality) {
      return null;
    }
    const state = this.states.find((s) => s.id === municipality.stateId);
    if (!state) {
      return null;
    }
    return { parish, municipality, state };
  }
}
