const request = require('supertest');
const app = require('../app');

describe('POST /api/deliveries', () => {
  const valid = { farmerId: 'F001', centreId: 'C001', quantityLitres: 25.5, fatPercentage: 3.8 };

  test('creates a delivery with valid data (201)', async () => {
    const res = await request(app).post('/api/deliveries').send(valid);
    expect(res.statusCode).toBe(201);
    expect(res.body).toMatchObject(valid);
    expect(res.body.id).toBeDefined();
  });

  test('rejects a delivery with no farmerId (400)', async () => {
    const { farmerId, ...body } = valid;
    const res = await request(app).post('/api/deliveries').send(body);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/farmerId/);
  });

  test('rejects a negative quantity (400)', async () => {
    const res = await request(app).post('/api/deliveries').send({ ...valid, quantityLitres: -5 });
    expect(res.statusCode).toBe(400);
  });

  test('rejects quantity sent as text (400)', async () => {
    const res = await request(app).post('/api/deliveries').send({ ...valid, quantityLitres: 'lots' });
    expect(res.statusCode).toBe(400);
  });

  test('rejects an empty body (400)', async () => {
    const res = await request(app).post('/api/deliveries').send({});
    expect(res.statusCode).toBe(400);
  });
});