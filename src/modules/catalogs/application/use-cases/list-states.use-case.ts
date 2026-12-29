import type { State } from '../../domain/geography.js';
import type { GeographyRepositoryPort } from '../ports/geography-repository.port.js';

export class ListStatesUseCase {
  constructor(private readonly geography: GeographyRepositoryPort) {}

  async execute(): Promise<State[]> {
    return this.geography.listStates();
  }
}
