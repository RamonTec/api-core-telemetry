import { Injectable } from '@nestjs/common';
import type { GeographyRepositoryPort } from '../../application/ports/geography-repository.port.js';
import type {
  Municipality,
  Parish,
  ParishDetail,
  State,
} from '../../domain/geography.js';
import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

interface StateRow {
  id: number;
  isoCode: string;
  name: string;
}

interface MunicipalityRow {
  id: number;
  stateId: number;
  name: string;
}

interface ParishRow {
  id: number;
  municipalityId: number;
  name: string;
}

function toState(row: StateRow): State {
  return {
    id: row.id,
    isoCode: row.isoCode,
    name: row.name,
  };
}

function toMunicipality(row: MunicipalityRow): Municipality {
  return {
    id: row.id,
    stateId: row.stateId,
    name: row.name,
  };
}

function toParish(row: ParishRow): Parish {
  return {
    id: row.id,
    municipalityId: row.municipalityId,
    name: row.name,
  };
}

@Injectable()
export class PrismaGeographyRepository implements GeographyRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async listStates(): Promise<State[]> {
    const rows = await this.prisma.client.state.findMany({
      orderBy: { name: 'asc' },
    });
    return rows.map(toState);
  }

  async listMunicipalities(stateId: number): Promise<Municipality[] | null> {
    const state = await this.prisma.client.state.findUnique({
      where: { id: stateId },
      include: {
        municipalities: {
          orderBy: { name: 'asc' },
        },
      },
    });

    if (!state) {
      return null;
    }

    return state.municipalities.map(toMunicipality);
  }

  async listParishes(municipalityId: number): Promise<Parish[] | null> {
    const municipality = await this.prisma.client.municipality.findUnique({
      where: { id: municipalityId },
      include: {
        parishes: {
          orderBy: { name: 'asc' },
        },
      },
    });

    if (!municipality) {
      return null;
    }

    return municipality.parishes.map(toParish);
  }

  async findParish(parishId: number): Promise<ParishDetail | null> {
    const row = await this.prisma.client.parish.findUnique({
      where: { id: parishId },
      include: {
        municipality: {
          include: {
            state: true,
          },
        },
      },
    });

    if (!row) {
      return null;
    }

    return {
      parish: toParish(row),
      municipality: toMunicipality(row.municipality),
      state: toState(row.municipality.state),
    };
  }
}
