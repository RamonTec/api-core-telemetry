import { Module } from '@nestjs/common';
import { PrismaService } from '../../shared/infrastructure/database/prisma.service.js';
import {
  GEOGRAPHY_REPOSITORY_PORT,
  type GeographyRepositoryPort,
} from './application/ports/geography-repository.port.js';
import {
  INDUSTRY_REPOSITORY_PORT,
  type IndustryRepositoryPort,
} from './application/ports/industry-repository.port.js';
import {
  TERMS_VERSION_REPOSITORY_PORT,
  type TermsVersionRepositoryPort,
} from './application/ports/terms-version-repository.port.js';
import { GetCurrentTermsUseCase } from './application/use-cases/get-current-terms.use-case.js';
import { GetParishUseCase } from './application/use-cases/get-parish.use-case.js';
import { ListActiveIndustriesUseCase } from './application/use-cases/list-active-industries.use-case.js';
import { ListMunicipalitiesUseCase } from './application/use-cases/list-municipalities.use-case.js';
import { ListParishesUseCase } from './application/use-cases/list-parishes.use-case.js';
import { ListStatesUseCase } from './application/use-cases/list-states.use-case.js';
import { CatalogsController } from './infrastructure/inbound/catalogs.controller.js';
import { PrismaGeographyRepository } from './infrastructure/outbound/prisma-geography.repository.js';
import { PrismaIndustryRepository } from './infrastructure/outbound/prisma-industry.repository.js';
import { PrismaTermsVersionRepository } from './infrastructure/outbound/prisma-terms-version.repository.js';

@Module({
  controllers: [CatalogsController],
  providers: [
    {
      provide: GEOGRAPHY_REPOSITORY_PORT,
      useFactory: (prisma: PrismaService) =>
        new PrismaGeographyRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: INDUSTRY_REPOSITORY_PORT,
      useFactory: (prisma: PrismaService) =>
        new PrismaIndustryRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: TERMS_VERSION_REPOSITORY_PORT,
      useFactory: (prisma: PrismaService) =>
        new PrismaTermsVersionRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: ListStatesUseCase,
      useFactory: (geography: GeographyRepositoryPort) =>
        new ListStatesUseCase(geography),
      inject: [GEOGRAPHY_REPOSITORY_PORT],
    },
    {
      provide: ListMunicipalitiesUseCase,
      useFactory: (geography: GeographyRepositoryPort) =>
        new ListMunicipalitiesUseCase(geography),
      inject: [GEOGRAPHY_REPOSITORY_PORT],
    },
    {
      provide: ListParishesUseCase,
      useFactory: (geography: GeographyRepositoryPort) =>
        new ListParishesUseCase(geography),
      inject: [GEOGRAPHY_REPOSITORY_PORT],
    },
    {
      provide: GetParishUseCase,
      useFactory: (geography: GeographyRepositoryPort) =>
        new GetParishUseCase(geography),
      inject: [GEOGRAPHY_REPOSITORY_PORT],
    },
    {
      provide: ListActiveIndustriesUseCase,
      useFactory: (industries: IndustryRepositoryPort) =>
        new ListActiveIndustriesUseCase(industries),
      inject: [INDUSTRY_REPOSITORY_PORT],
    },
    {
      provide: GetCurrentTermsUseCase,
      useFactory: (terms: TermsVersionRepositoryPort) =>
        new GetCurrentTermsUseCase(terms),
      inject: [TERMS_VERSION_REPOSITORY_PORT],
    },
  ],
})
export class CatalogsModule {}
