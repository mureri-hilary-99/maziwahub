const request = require('supertest');
const app = require('../app');

describe('GET /', () => {
  test('serves the farmer portal HTML homepage', async () => {
    const response = await request(app).get('/');

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/html/);
    expect(response.text).toContain('<h1>Your deliveries</h1>');
  });
});
