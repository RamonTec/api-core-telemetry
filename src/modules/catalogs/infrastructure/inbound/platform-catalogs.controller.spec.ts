import type { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Logger } from 'nestjs-pino';
import request from 'supertest';
import { FakeAuditLog } from '../../../../shared/application/ports/__fakes__/audit-log.fake.js';
import { FakeClock } from '../../../../shared/application/ports/__fakes__/clock.fake.js';
import { FakeIdGenerator } from '../../../../shared/application/ports/__fakes__/id-generator.fake.js';
import {
  InvalidTokenError,
  JwtVerifier,
  type VerifiedClaims,
} from '../../../../shared/infrastructure/auth/jwt-verifier.js';
import { UserAuthGuard } from '../../../../shared/infrastructure/auth/user-auth.guard.js';
import { HttpExceptionFilter } from '../../../../shared/infrastructure/http/http-exception.filter.js';
import { LoggingModule } from '../../../../shared/infrastructure/logging/logging.module.js';
import { createLogCapture } from '../../../../../test/support/log-capture.js';
import { testConfig } from '../../../../../test/support/test-env.js';
import { FakeIndustryRepository } from '../../application/ports/__fakes__/industry-repository.fake.js';
import { FakeTermsVersionRepository } from '../../application/ports/__fakes__/terms-version-repository.fake.js';
import { CreateIndustryUseCase } from '../../application/use-cases/create-industry.use-case.js';
import { ListIndustriesUseCase } from '../../application/use-cases/list-industries.use-case.js';
import { ListTermsVersionsUseCase } from '../../application/use-cases/list-terms-versions.use-case.js';
import { PublishTermsVersionUseCase } from '../../application/use-cases/publish-terms-version.use-case.js';
import { UpdateIndustryUseCase } from '../../application/use-cases/update-industry.use-case.js';
import { PlatformCatalogsController } from './platform-catalogs.controller.js';

const INDUSTRIES = '/v1/platform/industries';
const TERMS_VERSIONS = '/v1/platform/terms-versions';
const FIRST_ID = '00000000-0000-7000-8000-000000000001';
const SECOND_ID = '00000000-0000-7000-8000-000000000002';
const PUBLISHED_AT = '2026-06-01T12:00:00.000Z';

const industry = { code: 'AGR', name: 'Agricultura' };
const industryDto = { id: FIRST_ID, ...industry, active: true };
const termsVersion = {
  version: '1.0',
  documentUrl: 'https://example.com/terms.pdf',
  contentHash: 'a'.repeat(64),
};

const operatorToken = 'Bearer test-operator';
const tenantAdminToken = 'Bearer test-tenant-admin';

class FakeJwtVerifier implements Pick<JwtVerifier, 'verify'> {
  async verify(token: string): Promise<VerifiedClaims> {
    if (token === 'test-operator') {
      return {
        sub: 'operator',
        tenantId: undefined,
        clientRoles: [],
        realmRoles: ['platform-operator'],
      };
    }

    if (token === 'test-tenant-admin') {
      return {
        sub: 'tenant-admin',
        tenantId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        clientRoles: ['tenant-admin'],
        realmRoles: [],
      };
    }

    throw new InvalidTokenError('SIGNATURE');
  }
}

async function resetLoggerState(): Promise<void> {
  const url = new URL('./rootLogger.js', import.meta.resolve('nestjs-pino'));
  const { resetRootLogger } = (await import(url.href)) as {
    resetRootLogger: () => void;
  };
  resetRootLogger();
}

describe('PlatformCatalogsController (integration)', () => {
  let app: INestApplication;
  let clock: FakeClock;

  beforeEach(async () => {
    await resetLoggerState();
    const logs = createLogCapture();
    const industries = new FakeIndustryRepository();
    const terms = new FakeTermsVersionRepository();
    const audit = new FakeAuditLog();
    const ids = new FakeIdGenerator();
    clock = new FakeClock(new Date(PUBLISHED_AT));

    const moduleRef = await Test.createTestingModule({
      imports: [
        LoggingModule.forRoot(testConfig({ logLevel: 'debug' }), logs.stream),
      ],
      controllers: [PlatformCatalogsController],
      providers: [
        {
          provide: ListIndustriesUseCase,
          useValue: new ListIndustriesUseCase(industries),
        },
        {
          provide: CreateIndustryUseCase,
          useValue: new CreateIndustryUseCase({
            industries,
            audit,
            clock,
            ids,
          }),
        },
        {
          provide: UpdateIndustryUseCase,
          useValue: new UpdateIndustryUseCase({ industries, audit, clock }),
        },
        {
          provide: ListTermsVersionsUseCase,
          useValue: new ListTermsVersionsUseCase(terms),
        },
        {
          provide: PublishTermsVersionUseCase,
          useValue: new PublishTermsVersionUseCase({
            terms,
            audit,
            clock,
            ids,
          }),
        },
        { provide: JwtVerifier, useClass: FakeJwtVerifier },
        { provide: APP_GUARD, useClass: UserAuthGuard },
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

  function asOperator(method: 'get' | 'post' | 'patch', path: string) {
    return request(app.getHttpServer())
      [method](path)
      .set('Authorization', operatorToken);
  }

  it('AC-7: creates an active industry and returns its DTO', async () => {
    const res = await asOperator('post', INDUSTRIES).send(industry).expect(201);

    expect(res.body).toEqual(industryDto);
  });

  it('AC-9: deactivates an industry and includes it in the operator list', async () => {
    await asOperator('post', INDUSTRIES).send(industry).expect(201);

    const res = await asOperator('patch', `${INDUSTRIES}/${FIRST_ID}`)
      .send({ active: false })
      .expect(200);

    const inactiveIndustry = { ...industryDto, active: false };
    expect(res.body).toEqual(inactiveIndustry);

    const list = await asOperator('get', INDUSTRIES).expect(200);
    expect(list.body).toEqual({ items: [inactiveIndustry] });
  });

  it('AC-9: returns 404 NOT_FOUND for a missing industry', async () => {
    const res = await asOperator('patch', `${INDUSTRIES}/${FIRST_ID}`)
      .send({ active: false })
      .expect(404);

    expect(res.body.code).toBe('NOT_FOUND');
  });

  it.each([
    ['get', INDUSTRIES],
    ['post', INDUSTRIES],
    ['patch', `${INDUSTRIES}/${FIRST_ID}`],
    ['get', TERMS_VERSIONS],
    ['post', TERMS_VERSIONS],
  ] as const)(
    'AC-10: %s %s requires a platform operator',
    async (method, path) => {
      const unauthenticated = await request(app.getHttpServer())
        [method](path)
        .expect(401);
      expect(unauthenticated.body.code).toBe('UNAUTHORIZED');

      const forbidden = await request(app.getHttpServer())
        [method](path)
        .set('Authorization', tenantAdminToken)
        .expect(403);
      expect(forbidden.body.code).toBe('FORBIDDEN');
    },
  );

  it.each([
    ['post', INDUSTRIES, { ...industry, active: false }],
    ['post', INDUSTRIES, { ...industry, name: 'a'.repeat(121) }],
    ['patch', `${INDUSTRIES}/${FIRST_ID}`, { active: false, code: 'MIN' }],
    ['patch', `${INDUSTRIES}/${FIRST_ID}`, { name: 'a'.repeat(121) }],
    ['patch', `${INDUSTRIES}/invalid-id`, { active: false }],
  ] as const)(
    'AC-8: %s %s rejects invalid input',
    async (method, path, body) => {
      const res = await asOperator(method, path).send(body).expect(400);

      expect(res.body.code).toBe('VALIDATION_ERROR');
    },
  );

  it('AC-8: returns 409 CONFLICT for a duplicate industry code', async () => {
    await asOperator('post', INDUSTRIES).send(industry).expect(201);

    const res = await asOperator('post', INDUSTRIES)
      .send({ ...industry, name: 'Agricultura urbana' })
      .expect(409);

    expect(res.body.code).toBe('CONFLICT');
  });

  it('AC-11: publishes terms with the timestamp from the clock', async () => {
    const res = await asOperator('post', TERMS_VERSIONS)
      .send(termsVersion)
      .expect(201);

    expect(res.body).toEqual({
      id: FIRST_ID,
      ...termsVersion,
      publishedAt: PUBLISHED_AT,
    });
  });

  it.each([
    { ...termsVersion, publishedAt: PUBLISHED_AT },
    { ...termsVersion, version: 'a'.repeat(21) },
  ])('AC-12: rejects invalid terms input', async (body) => {
    const res = await asOperator('post', TERMS_VERSIONS).send(body).expect(400);

    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('AC-12: returns 409 CONFLICT for a duplicate terms version', async () => {
    await asOperator('post', TERMS_VERSIONS).send(termsVersion).expect(201);

    const res = await asOperator('post', TERMS_VERSIONS)
      .send(termsVersion)
      .expect(409);

    expect(res.body.code).toBe('CONFLICT');
  });

  it('AC-15: lists terms in descending publication order and marks only the first current', async () => {
    await asOperator('post', TERMS_VERSIONS).send(termsVersion).expect(201);
    clock.advance(60_000);
    const newerTerms = { ...termsVersion, version: '2.0' };
    await asOperator('post', TERMS_VERSIONS).send(newerTerms).expect(201);

    const res = await asOperator('get', TERMS_VERSIONS).expect(200);

    expect(res.body).toEqual({
      items: [
        {
          id: SECOND_ID,
          ...newerTerms,
          publishedAt: clock.nowDate().toISOString(),
          current: true,
        },
        {
          id: FIRST_ID,
          ...termsVersion,
          publishedAt: PUBLISHED_AT,
          current: false,
        },
      ],
    });
  });
});
