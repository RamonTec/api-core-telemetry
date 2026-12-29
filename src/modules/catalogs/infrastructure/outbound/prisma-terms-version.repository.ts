import { Injectable } from '@nestjs/common';
import type { TermsVersionRepositoryPort } from '../../application/ports/terms-version-repository.port.js';
import { TermsVersionAlreadyExistsError } from '../../domain/errors.js';
import { TermsVersion } from '../../domain/terms-version.js';
import { Prisma } from '../../../../shared/infrastructure/database/generated/client.js';
import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

interface TermsVersionRow {
  id: string;
  version: string;
  documentUrl: string;
  contentHash: string;
  publishedAt: Date;
}

function toDomain(row: TermsVersionRow): TermsVersion {
  return TermsVersion.restore({
    id: row.id,
    version: row.version,
    documentUrl: row.documentUrl,
    contentHash: row.contentHash,
    publishedAt: row.publishedAt,
  });
}

@Injectable()
export class PrismaTermsVersionRepository implements TermsVersionRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findCurrent(): Promise<TermsVersion | null> {
    const row = await this.prisma.client.termsVersion.findFirst({
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
    });
    if (!row) {
      return null;
    }
    return toDomain(row);
  }

  async listAll(): Promise<TermsVersion[]> {
    const rows = await this.prisma.client.termsVersion.findMany({
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toDomain);
  }

  async create(version: TermsVersion): Promise<void> {
    try {
      await this.prisma.client.termsVersion.create({
        data: {
          id: version.id,
          version: version.version,
          documentUrl: version.documentUrl,
          contentHash: version.contentHash,
          publishedAt: version.publishedAt,
        },
      });
    } catch (error) {
      this.handlePrismaError(error, version.version);
    }
  }

  private handlePrismaError(error: unknown, version: string): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      const meta = error.meta as Record<string, unknown> | undefined;
      const constraint = this.extractConstraint(meta, error.message);

      if (
        constraint === 'terms_version_version_key' ||
        constraint === 'version'
      ) {
        throw new TermsVersionAlreadyExistsError(version);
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
    if (message.includes('terms_version_version_key')) {
      return 'terms_version_version_key';
    }
    return undefined;
  }
}
