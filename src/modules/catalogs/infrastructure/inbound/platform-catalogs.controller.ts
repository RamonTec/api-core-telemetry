import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import type { Actor } from '../../../../shared/application/actor.js';
import {
  CurrentActor,
  Roles,
} from '../../../../shared/infrastructure/auth/auth.decorators.js';
import { ZodValidationPipe } from '../../../../shared/infrastructure/http/zod-validation.pipe.js';
import { CreateIndustryUseCase } from '../../application/use-cases/create-industry.use-case.js';
import { ListIndustriesUseCase } from '../../application/use-cases/list-industries.use-case.js';
import { ListTermsVersionsUseCase } from '../../application/use-cases/list-terms-versions.use-case.js';
import { PublishTermsVersionUseCase } from '../../application/use-cases/publish-terms-version.use-case.js';
import { UpdateIndustryUseCase } from '../../application/use-cases/update-industry.use-case.js';
import {
  createIndustrySchema,
  industryIdParamsSchema,
  toIndustryDto,
  updateIndustrySchema,
  type CreateIndustryDto,
  type IndustryDto,
  type IndustryIdParamsDto,
  type UpdateIndustryDto,
} from './dto/industry.dto.js';
import {
  publishTermsVersionSchema,
  toTermsVersionDto,
  toTermsVersionListDto,
  type PublishTermsVersionDto,
  type TermsVersionDto,
  type TermsVersionListDto,
} from './dto/terms-version.dto.js';

@Controller('v1/platform')
@Roles('platform-operator')
export class PlatformCatalogsController {
  constructor(
    private readonly listIndustries: ListIndustriesUseCase,
    private readonly createIndustry: CreateIndustryUseCase,
    private readonly updateIndustry: UpdateIndustryUseCase,
    private readonly listTermsVersions: ListTermsVersionsUseCase,
    private readonly publishTermsVersion: PublishTermsVersionUseCase,
  ) {}

  @Get('industries')
  async list(@CurrentActor() actor: Actor): Promise<{ items: IndustryDto[] }> {
    const industries = await this.listIndustries.execute({ actor });
    return { items: industries.map(toIndustryDto) };
  }

  @Post('industries')
  @HttpCode(201)
  async create(
    @Body(new ZodValidationPipe(createIndustrySchema)) dto: CreateIndustryDto,
    @CurrentActor() actor: Actor,
  ): Promise<IndustryDto> {
    const industry = await this.createIndustry.execute({ ...dto, actor });
    return toIndustryDto(industry);
  }

  @Patch('industries/:industryId')
  async update(
    @Param(new ZodValidationPipe(industryIdParamsSchema))
    params: IndustryIdParamsDto,
    @Body(new ZodValidationPipe(updateIndustrySchema)) dto: UpdateIndustryDto,
    @CurrentActor() actor: Actor,
  ): Promise<IndustryDto> {
    const industry = await this.updateIndustry.execute({
      ...dto,
      industryId: params.industryId,
      actor,
    });
    return toIndustryDto(industry);
  }

  @Get('terms-versions')
  async terms(@CurrentActor() actor: Actor): Promise<TermsVersionListDto> {
    const result = await this.listTermsVersions.execute({ actor });
    return toTermsVersionListDto(result);
  }

  @Post('terms-versions')
  @HttpCode(201)
  async publish(
    @Body(new ZodValidationPipe(publishTermsVersionSchema))
    dto: PublishTermsVersionDto,
    @CurrentActor() actor: Actor,
  ): Promise<TermsVersionDto> {
    const version = await this.publishTermsVersion.execute({ ...dto, actor });
    return toTermsVersionDto(version);
  }
}
