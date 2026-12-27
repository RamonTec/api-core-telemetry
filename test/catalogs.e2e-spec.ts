import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/shared/infrastructure/database/prisma.service.js';
import {
  createFakeKeycloak,
  type FakeKeycloak,
} from './support/fake-keycloak.js';
import { checkHttpContract, recordResponses } from './support/http-contract.js';
import { createLogCapture } from './support/log-capture.js';
import { testConfig } from './support/test-env.js';

describe('Catalogs (e2e)', () => {
  let app: NestExpressApplication | undefined;
  let keycloak: FakeKeycloak | undefined;

  afterEach(async () => {
    try {
      await app?.close();
    } finally {
      await keycloak?.close();
      app = undefined;
      keycloak = undefined;
    }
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

  it('AC-7/AC-10/AC-15: allows a platform operator to create an industry and forbids a tenant admin', async () => {
    keycloak = await createFakeKeycloak();
    const moduleRef = await Test.createTestingModule({
      imports: [
        AppModule.register(
          testConfig({
            auth: { issuerUrl: keycloak.issuer, audience: 'core-service' },
          }),
          createLogCapture().stream,
        ),
      ],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    const contract = recordResponses(app);
    await app.init();

    const operator = await keycloak.sign({
      sub: 'catalogs-operator',
      roles: ['platform-operator'],
    });
    const tenantAdmin = await keycloak.sign({
      sub: 'catalogs-tenant-admin',
      tenant_id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      roles: ['tenant-admin'],
    });
    const code = `E2E-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`;
    const input = { code, name: `Industry ${code}` };
    const server = request(app.getHttpServer());
    const prisma = app.get(PrismaService);

    try {
      const created = await server
        .post('/v1/platform/industries')
        .auth(operator, { type: 'bearer' })
        .send(input)
        .expect(201);
      expect(created.body).toEqual({
        ...input,
        id: expect.any(String),
        active: true,
      });

      await server
        .post('/v1/platform/industries')
        .auth(tenantAdmin, { type: 'bearer' })
        .send(input)
        .expect(403);

      const recorded = contract.take();
      expect(recorded).toHaveLength(2);
      expect(checkHttpContract(recorded)).toEqual([]);
    } finally {
      await prisma.client.industry.deleteMany({ where: input });
    }
  });
});
