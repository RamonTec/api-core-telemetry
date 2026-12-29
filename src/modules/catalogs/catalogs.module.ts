import { Module } from '@nestjs/common';
import {
  AUDIT_LOG_PORT,
  type AuditLogPort,
} from '../../shared/application/ports/audit-log.port.js';
import {
  CLOCK_PORT,
  type ClockPort,
} from '../../shared/application/ports/clock.port.js';
import {
  ID_GENERATOR_PORT,
  type IdGeneratorPort,
} from '../../shared/application/ports/id-generator.port.js';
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
import { CreateIndustryUseCase } from './application/use-cases/create-industry.use-case.js';
import { GetCurrentTermsUseCase } from './application/use-cases/get-current-terms.use-case.js';
import { GetParishUseCase } from './application/use-cases/get-parish.use-case.js';
import { ListActiveIndustriesUseCase } from './application/use-cases/list-active-industries.use-case.js';
import { ListIndustriesUseCase } from './application/use-cases/list-industries.use-case.js';
import { ListMunicipalitiesUseCase } from './application/use-cases/list-municipalities.use-case.js';
import { ListParishesUseCase } from './application/use-cases/list-parishes.use-case.js';
import { ListStatesUseCase } from './application/use-cases/list-states.use-case.js';
import { ListTermsVersionsUseCase } from './application/use-cases/list-terms-versions.use-case.js';
import { PublishTermsVersionUseCase } from './application/use-cases/publish-terms-version.use-case.js';
import { UpdateIndustryUseCase } from './application/use-cases/update-industry.use-case.js';
import { CatalogsController } from './infrastructure/inbound/catalogs.controller.js';
import { PlatformCatalogsController } from './infrastructure/inbound/platform-catalogs.controller.js';
import { PrismaGeographyRepository } from './infrastructure/outbound/prisma-geography.repository.js';
import { PrismaIndustryRepository } from './infrastructure/outbound/prisma-industry.repository.js';
import { PrismaTermsVersionRepository } from './infrastructure/outbound/prisma-terms-version.repository.js';

@Module({
  controllers: [CatalogsController, PlatformCatalogsController],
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
    {
      provide: ListIndustriesUseCase,
      useFactory: (industries: IndustryRepositoryPort) =>
        new ListIndustriesUseCase(industries),
      inject: [INDUSTRY_REPOSITORY_PORT],
    },
    {
      provide: CreateIndustryUseCase,
      useFactory: (
        industries: IndustryRepositoryPort,
        audit: AuditLogPort,
        clock: ClockPort,
        ids: IdGeneratorPort,
      ) => new CreateIndustryUseCase({ industries, audit, clock, ids }),
      inject: [
        INDUSTRY_REPOSITORY_PORT,
        AUDIT_LOG_PORT,
        CLOCK_PORT,
        ID_GENERATOR_PORT,
      ],
    },
    {
      provide: UpdateIndustryUseCase,
      useFactory: (
        industries: IndustryRepositoryPort,
        audit: AuditLogPort,
        clock: ClockPort,
      ) => new UpdateIndustryUseCase({ industries, audit, clock }),
      inject: [INDUSTRY_REPOSITORY_PORT, AUDIT_LOG_PORT, CLOCK_PORT],
    },
    {
      provide: ListTermsVersionsUseCase,
      useFactory: (terms: TermsVersionRepositoryPort) =>
        new ListTermsVersionsUseCase(terms),
      inject: [TERMS_VERSION_REPOSITORY_PORT],
    },
    {
      provide: PublishTermsVersionUseCase,
      useFactory: (
        terms: TermsVersionRepositoryPort,
        audit: AuditLogPort,
        clock: ClockPort,
        ids: IdGeneratorPort,
      ) => new PublishTermsVersionUseCase({ terms, audit, clock, ids }),
      inject: [
        TERMS_VERSION_REPOSITORY_PORT,
        AUDIT_LOG_PORT,
        CLOCK_PORT,
        ID_GENERATOR_PORT,
      ],
    },
  ],
})
export class CatalogsModule {}
