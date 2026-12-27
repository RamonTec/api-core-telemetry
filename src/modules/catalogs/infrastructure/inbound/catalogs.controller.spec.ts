import { type INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Logger } from 'nestjs-pino';
import request from 'supertest';
import { PUBLIC_KEY } from '../../../../shared/infrastructure/auth/auth.decorators.js';
import { HttpExceptionFilter } from '../../../../shared/infrastructure/http/http-exception.filter.js';
import { LoggingModule } from '../../../../shared/infrastructure/logging/logging.module.js';
import {
  createLogCapture,
  type LogCapture,
} from '../../../../../test/support/log-capture.js';
import { testConfig } from '../../../../../test/support/test-env.js';
import { FakeGeographyRepository } from '../../application/ports/__fakes__/geography-repository.fake.js';
import { FakeIndustryRepository } from '../../application/ports/__fakes__/industry-repository.fake.js';
import { FakeTermsVersionRepository } from '../../application/ports/__fakes__/terms-version-repository.fake.js';
import { GetCurrentTermsUseCase } from '../../application/use-cases/get-current-terms.use-case.js';
import { GetParishUseCase } from '../../application/use-cases/get-parish.use-case.js';
import { ListActiveIndustriesUseCase } from '../../application/use-cases/list-active-industries.use-case.js';
import { ListMunicipalitiesUseCase } from '../../application/use-cases/list-municipalities.use-case.js';
import { ListParishesUseCase } from '../../application/use-cases/list-parishes.use-case.js';
import { ListStatesUseCase } from '../../application/use-cases/list-states.use-case.js';
import { Industry } from '../../domain/industry.js';
import { TermsVersion } from '../../domain/terms-version.js';
import { CatalogsController } from './catalogs.controller.js';

const CACHE_CONTROL = 'public, max-age=86400';

const miranda = { id: 13, isoCode: 'VE-M', name: 'Miranda' };
const amazonas = { id: 24, isoCode: 'VE-A', name: 'Amazonas' };
const chacao = { id: 1301, stateId: 13, name: 'Chacao' };
const baruta = { id: 1302, stateId: 13, name: 'Baruta' };
const aturesMun = { id: 2401, stateId: 24, name: 'Atures' };
const chacaoParish = { id: 130101, municipalityId: 1301, name: 'Chacao' };
const barutaParish = { id: 130201, municipalityId: 1302, name: 'Baruta' };
const aturesParish = { id: 240101, municipalityId: 2401, name: 'Atures' };

const activeIndustry = Industry.restore({
  id: '11111111-1111-4111-8111-111111111111',
  code: 'AGR',
  name: 'Agricultura',
  active: true,
});
const inactiveIndustry = Industry.restore({
  id: '22222222-2222-4222-8222-222222222222',
  code: 'MIN',
  name: 'Minería',
  active: false,
});

const hashA = 'a'.repeat(64);
const hashB = 'b'.repeat(64);
const olderTerms = TermsVersion.restore({
  id: '33333333-3333-4333-8333-333333333333',
  version: '1.0',
  documentUrl: 'https://example.com/terms-v1.pdf',
  contentHash: hashA,
  publishedAt: new Date('2026-01-01T00:00:00.000Z'),
});
const currentTerms = TermsVersion.restore({
  id: '44444444-4444-4444-8444-444444444444',
  version: '2.0',
  documentUrl: 'https://example.com/terms-v2.pdf',
  contentHash: hashB,
  publishedAt: new Date('2026-06-01T00:00:00.000Z'),
});

async function resetLoggerState(): Promise<void> {
  const url = new URL('./rootLogger.js', import.meta.resolve('nestjs-pino'));
  const { resetRootLogger } = (await import(url.href)) as {
    resetRootLogger: () => void;
  };
  resetRootLogger();
}

describe('CatalogsController (integration)', () => {
  let app: INestApplication;
  let logs: LogCapture;
  let geography: FakeGeographyRepository;
  let industries: FakeIndustryRepository;
  let terms: FakeTermsVersionRepository;

  beforeEach(async () => {
    await resetLoggerState();
    logs = createLogCapture();
    geography = new FakeGeographyRepository({
      states: [miranda, amazonas],
      municipalities: [chacao, baruta, aturesMun],
      parishes: [chacaoParish, barutaParish, aturesParish],
    });
    industries = new FakeIndustryRepository([inactiveIndustry, activeIndustry]);
    terms = new FakeTermsVersionRepository([olderTerms, currentTerms]);

    const moduleRef = await Test.createTestingModule({
      imports: [
        LoggingModule.forRoot(testConfig({ logLevel: 'debug' }), logs.stream),
      ],
      controllers: [CatalogsController],
      providers: [
        {
          provide: ListStatesUseCase,
          useValue: new ListStatesUseCase(geography),
        },
        {
          provide: ListMunicipalitiesUseCase,
          useValue: new ListMunicipalitiesUseCase(geography),
        },
        {
          provide: ListParishesUseCase,
          useValue: new ListParishesUseCase(geography),
        },
        {
          provide: GetParishUseCase,
          useValue: new GetParishUseCase(geography),
        },
        {
          provide: ListActiveIndustriesUseCase,
          useValue: new ListActiveIndustriesUseCase(industries),
        },
        {
          provide: GetCurrentTermsUseCase,
          useValue: new GetCurrentTermsUseCase(terms),
        },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
      ],
    }).compile();

    app = moduleRef.createNestApplication({ bufferLogs: true });
    app.useLogger(app.get(Logger));
    await app.init();
  });

  afterEach(async () => {
    if (app) await app.close();
    await resetLoggerState();
  });

  function get(path: string) {
    return request(app.getHttpServer())
      .get(path)
      .set('x-correlation-id', 'cid-1');
  }

  it('AC-2: GET /v1/catalogs/states returns items sorted by name with public cache header', async () => {
    const res = await get('/v1/catalogs/states').expect(200);

    expect(res.headers['cache-control']).toBe(CACHE_CONTROL);
    expect(res.body).toEqual({
      items: [
        { id: 24, isoCode: 'VE-A', name: 'Amazonas' },
        { id: 13, isoCode: 'VE-M', name: 'Miranda' },
      ],
    });
  });

  it('AC-3: municipalities returns only children of the state', async () => {
    const res = await get('/v1/catalogs/states/13/municipalities').expect(200);

    expect(res.headers['cache-control']).toBe(CACHE_CONTROL);
    expect(res.body).toEqual({
      items: [
        { id: 1302, stateId: 13, name: 'Baruta' },
        { id: 1301, stateId: 13, name: 'Chacao' },
      ],
    });
  });

  it('AC-3: parishes returns only children of the municipality', async () => {
    const res = await get('/v1/catalogs/municipalities/1301/parishes').expect(
      200,
    );

    expect(res.headers['cache-control']).toBe(CACHE_CONTROL);
    expect(res.body).toEqual({
      items: [{ id: 130101, municipalityId: 1301, name: 'Chacao' }],
    });
  });

  it('AC-4: missing parent ids return 404 ErrorBody NOT_FOUND', async () => {
    const resState = await get('/v1/catalogs/states/999/municipalities').expect(
      404,
    );
    expect(resState.body).toMatchObject({
      code: 'NOT_FOUND',
      correlationId: 'cid-1',
    });

    const resMunicipality = await get(
      '/v1/catalogs/municipalities/9999/parishes',
    ).expect(404);
    expect(resMunicipality.body).toMatchObject({
      code: 'NOT_FOUND',
      correlationId: 'cid-1',
    });

    const resParish = await get('/v1/catalogs/parishes/999999').expect(404);
    expect(resParish.body).toMatchObject({
      code: 'NOT_FOUND',
      correlationId: 'cid-1',
    });
  });

  it.each([
    '/v1/catalogs/states/abc/municipalities',
    '/v1/catalogs/municipalities/abc/parishes',
    '/v1/catalogs/parishes/abc',
  ])(
    'AC-4: non-numeric id %s returns 400 VALIDATION_ERROR with details',
    async (path) => {
      const res = await get(path).expect(400);

      expect(res.body).toMatchObject({
        code: 'VALIDATION_ERROR',
        correlationId: 'cid-1',
      });
      expect(
        (res.body as { details: unknown[] }).details.length,
      ).toBeGreaterThan(0);
    },
  );

  it('AC-5: GET /v1/catalogs/parishes/{id} returns parish with municipality and state', async () => {
    const res = await get('/v1/catalogs/parishes/130101').expect(200);

    expect(res.headers['cache-control']).toBe(CACHE_CONTROL);
    expect(res.body).toEqual({
      id: 130101,
      municipalityId: 1301,
      name: 'Chacao',
      municipality: { id: 1301, stateId: 13, name: 'Chacao' },
      state: { id: 13, isoCode: 'VE-M', name: 'Miranda' },
    });
  });

  it('AC-6: GET /v1/catalogs/industries returns only active industries without active field', async () => {
    const res = await get('/v1/catalogs/industries').expect(200);

    expect(res.headers['cache-control']).toBeUndefined();
    expect(res.body).toEqual({
      items: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          code: 'AGR',
          name: 'Agricultura',
        },
      ],
    });
    expect(res.body.items[0]).not.toHaveProperty('active');
  });

  it('AC-13: GET /v1/catalogs/terms/current returns the current terms version', async () => {
    const res = await get('/v1/catalogs/terms/current').expect(200);

    expect(res.headers['cache-control']).toBeUndefined();
    expect(res.body).toEqual({
      id: '44444444-4444-4444-8444-444444444444',
      version: '2.0',
      documentUrl: 'https://example.com/terms-v2.pdf',
      contentHash: hashB,
      publishedAt: '2026-06-01T00:00:00.000Z',
    });
  });

  it('AC-14: GET /v1/catalogs/terms/current returns 404 NOT_FOUND when no versions exist', async () => {
    terms.items.length = 0;

    const res = await get('/v1/catalogs/terms/current').expect(404);

    expect(res.body).toMatchObject({
      code: 'NOT_FOUND',
      correlationId: 'cid-1',
    });
  });

  it('the whole controller is public (no authentication required)', () => {
    expect(Reflect.getMetadata(PUBLIC_KEY, CatalogsController) as unknown).toBe(
      true,
    );
  });
});
