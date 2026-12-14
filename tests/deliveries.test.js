const request = require('supertest');
process.env.JWT_SECRET = 'test-secret-for-delivery-routes-0123456789';
const app = require('../app');
const jwt = require('jsonwebtoken');

const clerkToken = jwt.sign({ id: 2, role: 'clerk', farmer_id: null }, process.env.JWT_SECRET);
const farmerToken = jwt.sign({ id: 1, role: 'farmer', farmer_id: 12 }, process.env.JWT_SECRET);

describe('POST /api/deliveries', () => {
  const valid = { farmerId: 'F001', centreId: 'C001', quantityLitres: 25.5, fatPercentage: 3.8 };

  test('creates a delivery with valid data (201)', async () => {
    const res = await request(app).post('/api/deliveries')
      .set('Authorization', `Bearer ${clerkToken}`).send(valid);
    expect(res.statusCode).toBe(201);
    expect(res.body).toMatchObject(valid);
    expect(res.body.id).toBeDefined();
  });

  test('rejects a delivery with no farmerId (400)', async () => {
    const { farmerId, ...body } = valid;
    const res = await request(app).post('/api/deliveries')
      .set('Authorization', `Bearer ${clerkToken}`).send(body);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/farmerId/);
  });

  test('rejects a negative quantity (400)', async () => {
    const res = await request(app).post('/api/deliveries')
      .set('Authorization', `Bearer ${clerkToken}`).send({ ...valid, quantityLitres: -5 });
    expect(res.statusCode).toBe(400);
  });

  test('rejects quantity sent as text (400)', async () => {
    const res = await request(app).post('/api/deliveries')
      .set('Authorization', `Bearer ${clerkToken}`).send({ ...valid, quantityLitres: 'lots' });
    expect(res.statusCode).toBe(400);
  });

  test('rejects an empty body (400)', async () => {
    const res = await request(app).post('/api/deliveries')
      .set('Authorization', `Bearer ${clerkToken}`).send({});
    expect(res.statusCode).toBe(400);
  });

  test('does not allow a farmer to record a delivery', async () => {
    const res = await request(app).post('/api/deliveries')
      .set('Authorization', `Bearer ${farmerToken}`).send(valid);

    expect(res.statusCode).toBe(403);
  });
});