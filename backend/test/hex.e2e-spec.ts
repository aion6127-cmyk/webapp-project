import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Hex E2E', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.listen(0);
  });

  afterAll(async () => {
    await app.close();
  });

  it('health', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('up');
  });

  it('summary & claim', async () => {
    const base = '/api/v1/hex';
    const s1 = await request(app.getHttpServer()).get(`${base}/summary`).expect(200);
    const before = s1.body?.data?.totalCount ?? 0;
    const claim = await request(app.getHttpServer())
      .post(`${base}/claim`)
      .send({ lat: 54.70001, lon: 25.20001, value: 2 })
      .expect(201).catch(() => request(app.getHttpServer())
      .post(`${base}/claim`)
      .send({ lat: 54.70001, lon: 25.20001, value: 2 })
      .expect(200));
    expect(claim.body?.data?.controlScore).toBeDefined();
    const s2 = await request(app.getHttpServer()).get(`${base}/summary?bbox=25.10,54.60,25.40,54.80`).expect(200);
    expect(s2.body?.data?.totalCount).toBeGreaterThanOrEqual(1);
  });
});










