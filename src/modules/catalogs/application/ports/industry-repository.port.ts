import type { Industry } from '../../domain/industry.js';

export const INDUSTRY_REPOSITORY_PORT = Symbol('IndustryRepositoryPort');

export interface IndustryRepositoryPort {
  listActive(): Promise<Industry[]>;
  listAll(): Promise<Industry[]>;
  findById(id: string): Promise<Industry | null>;
  create(industry: Industry): Promise<void>;
  update(industry: Industry): Promise<void>;
}
