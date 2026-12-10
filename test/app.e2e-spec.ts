import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('Dogs (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /dogs ne renvoie pas les champs internes', async () => {
    const res = await request(app.getHttpServer()).get('/dogs').expect(200);
    expect(res.body[0]).toEqual({
      id: 1,
      name: 'Rex',
      age: 3,
      breed: 'Labrador',
    });
  });

  it('POST /dogs valide le body avec Zod', async () => {
    const res = await request(app.getHttpServer())
      .post('/dogs')
      .send({ name: '', age: 'old' })
      .expect(400);
    expect(res.body.message).toHaveLength(2);
  });

  it('GET /dogs/:id convertit et valide le paramètre', async () => {
    await request(app.getHttpServer()).get('/dogs/1').expect(200);
    await request(app.getHttpServer()).get('/dogs/abc').expect(400);
  });

  it('GET /dogs/99 renvoie un errorCode', async () => {
    const res = await request(app.getHttpServer()).get('/dogs/99').expect(404);
    expect(res.body.errorCode).toBe('DOG_NOT_FOUND');
  });
});
