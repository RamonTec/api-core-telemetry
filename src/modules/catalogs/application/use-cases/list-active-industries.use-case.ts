import type { Industry } from '../../domain/industry.js';
import type { IndustryRepositoryPort } from '../ports/industry-repository.port.js';

export class ListActiveIndustriesUseCase {
  constructor(private readonly industries: IndustryRepositoryPort) {}

  async execute(): Promise<Industry[]> {
    return this.industries.listActive();
  }
}
