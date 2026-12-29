import { IndustryAlreadyExistsError } from '../../../domain/errors.js';
import type { Industry } from '../../../domain/industry.js';
import type { IndustryRepositoryPort } from '../industry-repository.port.js';

function equalsIgnoreCaseAndAccent(a: string, b: string): boolean {
  return a.localeCompare(b, 'es', { sensitivity: 'base' }) === 0;
}

export class FakeIndustryRepository implements IndustryRepositoryPort {
  readonly items: Industry[];

  constructor(initialItems: Industry[] = []) {
    this.items = [...initialItems];
  }

  async listActive(): Promise<Industry[]> {
    return [...this.items]
      .filter((i) => i.active)
      .sort((a, b) =>
        a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }),
      );
  }

  async listAll(): Promise<Industry[]> {
    return [...this.items].sort((a, b) =>
      a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }),
    );
  }

  async findById(id: string): Promise<Industry | null> {
    return this.items.find((i) => i.id === id) ?? null;
  }

  async create(industry: Industry): Promise<void> {
    if (
      this.items.some((i) => equalsIgnoreCaseAndAccent(i.code, industry.code))
    ) {
      throw new IndustryAlreadyExistsError('code');
    }

    if (
      this.items.some((i) => equalsIgnoreCaseAndAccent(i.name, industry.name))
    ) {
      throw new IndustryAlreadyExistsError('name');
    }

    this.items.push(industry);
  }

  async update(industry: Industry): Promise<void> {
    if (
      this.items.some(
        (i) =>
          i.id !== industry.id &&
          equalsIgnoreCaseAndAccent(i.code, industry.code),
      )
    ) {
      throw new IndustryAlreadyExistsError('code');
    }

    if (
      this.items.some(
        (i) =>
          i.id !== industry.id &&
          equalsIgnoreCaseAndAccent(i.name, industry.name),
      )
    ) {
      throw new IndustryAlreadyExistsError('name');
    }

    const idx = this.items.findIndex((i) => i.id === industry.id);
    if (idx >= 0) {
      this.items[idx] = industry;
    } else {
      this.items.push(industry);
    }
  }
}
