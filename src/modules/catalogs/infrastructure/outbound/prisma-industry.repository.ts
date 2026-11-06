import { Injectable } from '@nestjs/common';
import type { IndustryRepositoryPort } from '../../application/ports/industry-repository.port.js';
import { IndustryAlreadyExistsError } from '../../domain/errors.js';
import { Industry } from '../../domain/industry.js';
import { Prisma } from '../../../../shared/infrastructure/database/generated/client.js';
import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

interface IndustryRow {
  id: string;
  code: string;
  name: string;
  active: boolean;
}

function toDomain(row: IndustryRow): Industry {
  return Industry.restore({
    id: row.id,
    code: row.code,
    name: row.name,
    active: row.active,
  });
}

@Injectable()
export class PrismaIndustryRepository implements IndustryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async listActive(): Promise<Industry[]> {
    const rows = await this.prisma.client.industry.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
    });
    return rows.map(toDomain);
  }

  async listAll(): Promise<Industry[]> {
    const rows = await this.prisma.client.industry.findMany({
      orderBy: { name: 'asc' },
    });
    return rows.map(toDomain);
  }

  async findById(id: string): Promise<Industry | null> {
    const row = await this.prisma.client.industry.findUnique({
      where: { id },
    });
    if (!row) {
      return null;
    }
    return toDomain(row);
  }

  async create(industry: Industry): Promise<void> {
    try {
      await this.prisma.client.industry.create({
        data: {
          id: industry.id,
          code: industry.code,
          name: industry.name,
          active: industry.active,
        },
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async update(industry: Industry): Promise<void> {
    try {
      await this.prisma.client.industry.update({
        where: { id: industry.id },
        data: {
          name: industry.name,
          active: industry.active,
        },
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  private handlePrismaError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      const meta = error.meta as Record<string, unknown> | undefined;
      const constraint = this.extractConstraint(meta, error.message);

      if (constraint === 'industry_code_key' || constraint === 'code') {
        throw new IndustryAlreadyExistsError('code');
      }

      if (constraint === 'industry_name_key' || constraint === 'name') {
        throw new IndustryAlreadyExistsError('name');
      }
    }
    throw error;
  }

  private extractConstraint(
    meta: Record<string, unknown> | undefined,
    message: string,
  ): string | undefined {
    if (typeof meta?.['constraint'] === 'string') {
      return meta['constraint'];
    }
    if (typeof meta?.['target'] === 'string') {
      return meta['target'];
    }
    if (
      Array.isArray(meta?.['target']) &&
      typeof meta['target'][0] === 'string'
    ) {
      return meta['target'][0];
    }
    const driverAdapter = meta?.['driverAdapterError'] as
      { cause?: { constraint?: { index?: string } } } | undefined;
    if (typeof driverAdapter?.cause?.constraint?.index === 'string') {
      return driverAdapter.cause.constraint.index;
    }
    if (message.includes('industry_code_key')) {
      return 'industry_code_key';
    }
    if (message.includes('industry_name_key')) {
      return 'industry_name_key';
    }
    return undefined;
  }
}
