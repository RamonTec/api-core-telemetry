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

const firstIndustry = { code: 'LOG', name: 'Logística' };
const secondIndustry = { code: 'AGR', name: 'Agricultura' };
const firstTerms = {
  version: 'v1',
  documentUrl: 'https://example.com/terms/v1',
  contentHash: 'a'.repeat(64),
};
const secondTerms = {
  version: 'v2',
  documentUrl: 'https://example.com/terms/v2',
  contentHash: 'b'.repeat(64),
};

describe('Catalogs (e2e)', () => {
  let app: NestExpressApplication;
  let keycloak: FakeKeycloak;
  let contract: ReturnType<typeof recordResponses>;
  let server: ReturnType<typeof request>;
  let prisma: PrismaService['client'];
  let operator: string;
  let tenantAdmin: string;

  async function clearWritableCatalogs() {
    await prisma.industry.deleteMany();
    await prisma.termsVersion.deleteMany();
  }

  function createIndustry(input: typeof firstIndustry) {
    return server
      .post('/v1/platform/industries')
      .auth(operator, { type: 'bearer' })
      .send(input);
  }

  function setIndustryActive(id: string, active: boolean) {
    return server
      .patch(`/v1/platform/industries/${id}`)
      .auth(operator, { type: 'bearer' })
      .send({ active })
      .expect(200);
  }

  function publishTerms(input: typeof firstTerms) {
    return server
      .post('/v1/platform/terms-versions')
      .auth(operator, { type: 'bearer' })
      .send(input);
  }

  async function publishTwoVersions() {
    const v1 = await publishTerms(firstTerms).expect(201);
    // Give sequential publications distinct timestamps for the ordering assertions.
    const afterFirstPublication = Date.now();
    await vi.waitFor(
      () => expect(Date.now()).toBeGreaterThan(afterFirstPublication),
      {
        interval: 1,
      },
    );
    const v2 = await publishTerms(secondTerms).expect(201);
    return { v1: v1.body, v2: v2.body };
  }

  beforeAll(async () => {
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
    contract = recordResponses(app);
    await app.init();
    server = request(app.getHttpServer());
    prisma = app.get(PrismaService).client;

    operator = await keycloak.sign({
      sub: 'catalogs-operator',
      roles: ['platform-operator'],
    });
    tenantAdmin = await keycloak.sign({
      sub: 'catalogs-tenant-admin',
      tenant_id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      roles: ['tenant-admin'],
    });
  });

  beforeEach(async () => {
    await clearWritableCatalogs();
  });

  afterEach(() => {
    if (contract) {
      expect(checkHttpContract(contract.take())).toEqual([]);
    }
  });

  afterAll(async () => {
    try {
      if (prisma) await clearWritableCatalogs();
    } finally {
      try {
        await app?.close();
      } finally {
        await keycloak?.close();
      }
    }
  });

  it('AC-1: seeds the CNE totals, including Dependencias Federales and excluding embassies', async () => {
    const counts = await Promise.all([
      prisma.state.count(),
      prisma.municipality.count(),
      prisma.parish.count(),
    ]);
    expect(counts).toEqual([25, 336, 1141]);
    expect(
      await prisma.state.findFirst({ where: { isoCode: 'VE-W' } }),
    ).toMatchObject({
      name: 'Dependencias Federales',
    });

    const embassy = { name: { contains: 'Embajada' } };
    const embassyCounts = await Promise.all([
      prisma.state.count({ where: embassy }),
      prisma.municipality.count({ where: embassy }),
      prisma.parish.count({ where: embassy }),
    ]);
    expect(embassyCounts).toEqual([0, 0, 0]);
  });

  it('AC-2: lists states ordered by name without a token', async () => {
    const response = await server.get('/v1/catalogs/states').expect(200);
    const items: { name: string }[] = response.body.items;
    const names = items.map((state) => state.name);
    expect(names).toHaveLength(25);
    expect(names).toContain('Distrito Capital');
    expect(names).toEqual(names.toSorted(new Intl.Collator('es').compare));
  });

  it('AC-3: lists the municipalities of Distrito Capital and the 22 parishes of Libertador', async () => {
    const capital = await prisma.state.findFirstOrThrow({
      where: { isoCode: 'VE-A' },
    });
    const municipalities = await server
      .get(`/v1/catalogs/states/${capital.id}/municipalities`)
      .expect(200);
    expect(municipalities.body.items).toEqual([
      { id: expect.any(Number), stateId: capital.id, name: 'Libertador' },
    ]);

    const [libertador] = municipalities.body.items;
    const parishes = await server
      .get(`/v1/catalogs/municipalities/${libertador.id}/parishes`)
      .expect(200);
    const items: { id: number; municipalityId: number }[] = parishes.body.items;
    expect(items).toHaveLength(22);
    expect(new Set(items.map((parish) => parish.id)).size).toBe(22);
    expect(new Set(items.map((parish) => parish.municipalityId))).toEqual(
      new Set([libertador.id]),
    );
  });

  it('AC-4: returns 404 for missing geographic parents and 400 for a malformed ID', async () => {
    await server
      .get('/v1/catalogs/states/99/municipalities')
      .expect('Content-Type', /application\/json/)
      .expect(404);
    await server
      .get('/v1/catalogs/municipalities/9999/parishes')
      .expect('Content-Type', /application\/json/)
      .expect(404);
    await server
      .get('/v1/catalogs/states/abc/municipalities')
      .expect('Content-Type', /application\/json/)
      .expect(400);
  });

  it('AC-5: returns a parish with its municipality and state', async () => {
    const {
      id: stateId,
      isoCode,
      name: stateName,
    } = await prisma.state.findFirstOrThrow({
      where: { isoCode: 'VE-A' },
    });
    const { id: municipalityId, name: municipalityName } =
      await prisma.municipality.findFirstOrThrow({
        where: { stateId, name: 'Libertador' },
      });
    const { id, name } = await prisma.parish.findFirstOrThrow({
      where: { municipalityId },
      orderBy: { id: 'asc' },
    });

    const response = await server
      .get(`/v1/catalogs/parishes/${id}`)
      .expect(200);
    expect(response.body).toEqual({
      id,
      name,
      municipalityId,
      municipality: { id: municipalityId, stateId, name: municipalityName },
      state: { id: stateId, isoCode, name: stateName },
    });
  });

  it('AC-6: lists only active industries in the public catalog', async () => {
    const first = await createIndustry(firstIndustry).expect(201);
    const second = await createIndustry(secondIndustry).expect(201);
    await setIndustryActive(second.body.id, false);

    const response = await server.get('/v1/catalogs/industries').expect(200);
    expect(response.body).toEqual({
      items: [{ id: first.body.id, ...firstIndustry }],
    });
  });

  it('AC-7: allows a platform operator to create an active industry', async () => {
    const response = await createIndustry(firstIndustry).expect(201);
    expect(response.body).toEqual({
      ...firstIndustry,
      id: expect.any(String),
      active: true,
    });
  });

  it('AC-8: rejects a duplicate industry name with different case and accents', async () => {
    await createIndustry(firstIndustry).expect(201);
    await createIndustry({ ...secondIndustry, name: 'LOGISTICA' })
      .expect('Content-Type', /application\/json/)
      .expect(409);
  });

  it('AC-9: hides a deactivated industry and restores it when reactivated', async () => {
    const created = await createIndustry(firstIndustry).expect(201);
    const id: string = created.body.id;
    const inactive = await setIndustryActive(id, false);
    expect(inactive.body).toEqual({ ...firstIndustry, id, active: false });

    const publicBefore = await server
      .get('/v1/catalogs/industries')
      .expect(200);
    expect(publicBefore.body).toEqual({ items: [] });
    const platform = await server
      .get('/v1/platform/industries')
      .auth(operator, { type: 'bearer' })
      .expect(200);
    expect(platform.body).toEqual({ items: [inactive.body] });

    const active = await setIndustryActive(id, true);
    expect(active.body).toEqual({ ...firstIndustry, id, active: true });
    const publicAfter = await server.get('/v1/catalogs/industries').expect(200);
    expect(publicAfter.body).toEqual({ items: [{ ...firstIndustry, id }] });
  });

  it('AC-10: denies industry creation without a token or with a tenant-admin token', async () => {
    await server
      .post('/v1/platform/industries')
      .send(firstIndustry)
      .expect('Content-Type', /application\/json/)
      .expect(401);
    await server
      .post('/v1/platform/industries')
      .auth(tenantAdmin, { type: 'bearer' })
      .send(firstIndustry)
      .expect('Content-Type', /application\/json/)
      .expect(403);
  });

  it('AC-11: allows a platform operator to publish two terms versions', async () => {
    const { v1, v2 } = await publishTwoVersions();
    expect(v1).toEqual({
      ...firstTerms,
      id: expect.any(String),
      publishedAt: expect.any(String),
    });
    expect(v2).toEqual({
      ...secondTerms,
      id: expect.any(String),
      publishedAt: expect.any(String),
    });
    expect(v2.id).not.toBe(v1.id);
  });

  it('AC-12: rejects duplicate terms versions and non-HTTPS document URLs', async () => {
    await publishTerms(secondTerms).expect(201);
    await publishTerms(secondTerms)
      .expect('Content-Type', /application\/json/)
      .expect(409);
    await publishTerms({
      ...firstTerms,
      documentUrl: 'http://example.com/terms/v1',
    })
      .expect('Content-Type', /application\/json/)
      .expect(400);
  });

  it('AC-13: exposes v2 as the current terms after publishing v1 and v2', async () => {
    const { v2 } = await publishTwoVersions();
    const response = await server.get('/v1/catalogs/terms/current').expect(200);
    expect(response.body).toEqual({ ...v2, ...secondTerms });
  });

  it('AC-14: returns 404 when no terms have been published', async () => {
    await server
      .get('/v1/catalogs/terms/current')
      .expect('Content-Type', /application\/json/)
      .expect(404);
  });

  it('AC-15: lists terms versions newest first and marks only v2 as current', async () => {
    const { v1, v2 } = await publishTwoVersions();
    const response = await server
      .get('/v1/platform/terms-versions')
      .auth(operator, { type: 'bearer' })
      .expect(200);
    expect(response.body).toEqual({
      items: [
        { ...v2, ...secondTerms, current: true },
        { ...v1, ...firstTerms, current: false },
      ],
    });
  });
});
