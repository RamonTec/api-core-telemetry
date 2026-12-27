import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { checkHttpContract, recordResponses } from './support/http-contract.js';
import { createLogCapture } from './support/log-capture.js';
import { testConfig } from './support/test-env.js';

describe('Public catalogs (e2e)', () => {
  let app: NestExpressApplication | undefined;

  afterEach(async () => {
    await app?.close();
  });

  it('AC-2: lists states from MySQL without a token and matches OpenAPI', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.register(testConfig(), createLogCapture().stream)],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    const contract = recordResponses(app);
    await app.init();

    const response = await request(app.getHttpServer())
      .get('/v1/catalogs/states')
      .expect(200);

    expect(response.body.items).toBeInstanceOf(Array);
    expect(response.body.items.length).toBeGreaterThan(0);
    const recorded = contract.take();
    expect(recorded).toHaveLength(1);
    expect(checkHttpContract(recorded)).toEqual([]);
  });
});
