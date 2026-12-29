import { Controller, Get, Header, Param } from '@nestjs/common';
import { Public } from '../../../../shared/infrastructure/auth/auth.decorators.js';
import { ZodValidationPipe } from '../../../../shared/infrastructure/http/zod-validation.pipe.js';
import { GetCurrentTermsUseCase } from '../../application/use-cases/get-current-terms.use-case.js';
import { GetParishUseCase } from '../../application/use-cases/get-parish.use-case.js';
import { ListActiveIndustriesUseCase } from '../../application/use-cases/list-active-industries.use-case.js';
import { ListMunicipalitiesUseCase } from '../../application/use-cases/list-municipalities.use-case.js';
import { ListParishesUseCase } from '../../application/use-cases/list-parishes.use-case.js';
import { ListStatesUseCase } from '../../application/use-cases/list-states.use-case.js';
import {
  municipalityIdParamsSchema,
  parishIdParamsSchema,
  stateIdParamsSchema,
  toMunicipalityDto,
  toParishDetailDto,
  toParishDto,
  toStateDto,
  type MunicipalityDto,
  type MunicipalityIdParamsDto,
  type ParishDetailDto,
  type ParishDto,
  type ParishIdParamsDto,
  type StateDto,
  type StateIdParamsDto,
} from './dto/geography.dto.js';
import {
  toPublicIndustryDto,
  type PublicIndustryDto,
} from './dto/industry.dto.js';
import {
  toTermsVersionDto,
  type TermsVersionDto,
} from './dto/terms-version.dto.js';

@Public()
@Controller('v1/catalogs')
export class CatalogsController {
  constructor(
    private readonly listStates: ListStatesUseCase,
    private readonly listMunicipalities: ListMunicipalitiesUseCase,
    private readonly listParishes: ListParishesUseCase,
    private readonly getParish: GetParishUseCase,
    private readonly listActiveIndustries: ListActiveIndustriesUseCase,
    private readonly getCurrentTerms: GetCurrentTermsUseCase,
  ) {}

  @Get('states')
  @Header('Cache-Control', 'public, max-age=86400')
  async states(): Promise<{ items: StateDto[] }> {
    const states = await this.listStates.execute();
    return { items: states.map(toStateDto) };
  }

  @Get('states/:stateId/municipalities')
  @Header('Cache-Control', 'public, max-age=86400')
  async municipalities(
    @Param(new ZodValidationPipe(stateIdParamsSchema))
    params: StateIdParamsDto,
  ): Promise<{ items: MunicipalityDto[] }> {
    const municipalities = await this.listMunicipalities.execute({
      stateId: params.stateId,
    });
    return { items: municipalities.map(toMunicipalityDto) };
  }

  @Get('municipalities/:municipalityId/parishes')
  @Header('Cache-Control', 'public, max-age=86400')
  async parishes(
    @Param(new ZodValidationPipe(municipalityIdParamsSchema))
    params: MunicipalityIdParamsDto,
  ): Promise<{ items: ParishDto[] }> {
    const parishes = await this.listParishes.execute({
      municipalityId: params.municipalityId,
    });
    return { items: parishes.map(toParishDto) };
  }

  @Get('parishes/:parishId')
  @Header('Cache-Control', 'public, max-age=86400')
  async parish(
    @Param(new ZodValidationPipe(parishIdParamsSchema))
    params: ParishIdParamsDto,
  ): Promise<ParishDetailDto> {
    const detail = await this.getParish.execute({ parishId: params.parishId });
    return toParishDetailDto(detail);
  }

  @Get('industries')
  async industries(): Promise<{ items: PublicIndustryDto[] }> {
    const industries = await this.listActiveIndustries.execute();
    return { items: industries.map(toPublicIndustryDto) };
  }

  @Get('terms/current')
  async currentTerms(): Promise<TermsVersionDto> {
    const current = await this.getCurrentTerms.execute();
    return toTermsVersionDto(current);
  }
}
