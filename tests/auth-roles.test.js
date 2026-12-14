process.env.JWT_SECRET = 'test-secret-for-auth-roles-0123456789-abcdefgh';

jest.mock('../db', () => ({
  query: jest.fn()
}));

const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const app = require('../app');

describe('registration and login', () => {
  beforeEach(() => db.query.mockReset());

  test('registers farmers with bcrypt hashes and never returns the hash', async () => {
    db.query
      .mockResolvedValueOnce([[{ farmer_id: 12 }], []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([{ insertId: 5 }, []]);

    const response = await request(app).post('/api/register')
      .send({ phone: 'F012-phone', password: 'secure-password' });

    expect(response.statusCode).toBe(201);
    expect(response.body.user).toMatchObject({ phone: 'F012-phone', role: 'farmer', farmer_id: 12 });
    expect(response.body.user).not.toHaveProperty('password_hash');
    const [insertSql, insertParams] = db.query.mock.calls[2];
    expect(insertSql).toContain('INSERT INTO users (phone, password_hash, role, farmer_id)');
    expect(insertParams[1]).not.toBe('secure-password');
    expect(await bcrypt.compare('secure-password', insertParams[1])).toBe(true);
  });

  test('uses parameterized phone lookup and issues a token expiring in one hour', async () => {
    const passwordHash = await bcrypt.hash('secure-password', 4);
    db.query.mockImplementationOnce((sql, params) => Promise.resolve(
      params[0] === 'F012-phone'
        ? [[{ user_id: 5, phone: 'F012-phone', password_hash: passwordHash, role: 'farmer', farmer_id: 12 }], []]
        : [[], []]
    ));

    const injectionAttempt = await request(app).post('/api/login')
      .send({ phone: "F012-phone' OR '1'='1", password: 'secure-password' });

    expect(injectionAttempt.statusCode).toBe(401);
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('WHERE phone = ?');
    expect(params).toEqual(["F012-phone' OR '1'='1"]);

    db.query.mockResolvedValueOnce([[
      { user_id: 5, phone: 'F012-phone', password_hash: passwordHash, role: 'farmer', farmer_id: 12 }
    ], []]);
    const successfulLogin = await request(app).post('/api/login')
      .send({ phone: 'F012-phone', password: 'secure-password' });

    expect(successfulLogin.statusCode).toBe(200);
    const claims = jwt.verify(successfulLogin.body.token, process.env.JWT_SECRET);
    expect(claims.exp - claims.iat).toBe(3600);
    expect(successfulLogin.body.user).not.toHaveProperty('password_hash');
  });
});

describe('farmer and staff permissions', () => {
  beforeEach(() => db.query.mockReset());

  function token(role, farmerId, id) {
    return jwt.sign({ id, role, farmer_id: farmerId }, process.env.JWT_SECRET);
  }

  test('farmer F012 receives 403 when requesting farmer F047 payments', async () => {
    const response = await request(app).get('/api/farmers/47/payments')
      .set('Authorization', `Bearer ${token('farmer', 12, 1)}`);

    expect(response.statusCode).toBe(403);
    expect(response.body.error).toMatch(/own farmer data/);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('farmer can read own payments and staff can read another farmer payments', async () => {
    db.query.mockResolvedValue([[{ month: '2026-12', litres: 20, amount: 1040 }], []]);

    const ownPayments = await request(app).get('/api/farmers/12/payments')
      .set('Authorization', `Bearer ${token('farmer', 12, 1)}`);
    expect(ownPayments.statusCode).toBe(200);

    const staffPayments = await request(app).get('/api/farmers/47/payments')
      .set('Authorization', `Bearer ${token('clerk', null, 2)}`);
    expect(staffPayments.statusCode).toBe(200);
  });

  test('farmers cannot list another farmer deliveries or use staff-only buttons', async () => {
    const farmer = token('farmer', 12, 1);
    const listResponse = await request(app).get('/api/farmers/47/deliveries')
      .set('Authorization', `Bearer ${farmer}`);
    const addFarmerResponse = await request(app).post('/api/farmers')
      .set('Authorization', `Bearer ${farmer}`).send({ farmer_no: 'F048', name: 'Test', phone: '123' });

    expect(listResponse.statusCode).toBe(403);
    expect(addFarmerResponse.statusCode).toBe(403);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('manager-only payout approval rejects a clerk', async () => {
    const response = await request(app).post('/api/payouts/approve')
      .set('Authorization', `Bearer ${token('clerk', null, 2)}`);

    expect(response.statusCode).toBe(403);
  });

  test('manager can approve a payout, while farmers cannot edit or delete deliveries', async () => {
    const approval = await request(app).post('/api/payouts/approve')
      .set('Authorization', `Bearer ${token('manager', null, 3)}`);
    const farmer = token('farmer', 12, 1);
    const correction = await request(app).patch('/api/deliveries/100')
      .set('Authorization', `Bearer ${farmer}`).send({ litres: 25 });
    const deletion = await request(app).delete('/api/deliveries/100')
      .set('Authorization', `Bearer ${farmer}`);

    expect(approval.statusCode).toBe(200);
    expect(correction.statusCode).toBe(403);
    expect(deletion.statusCode).toBe(403);
    expect(db.query).not.toHaveBeenCalled();
  });
});
