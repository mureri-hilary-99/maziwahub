const os = require('os');
const path = require('path');
const fs = require('fs');

process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'certs-'));

const request = require('supertest');
const app = require('../app');

afterAll(() => fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true }));

const send = (buf, filename, contentType) =>
  request(app)
    .post('/api/certificates')
    .field('name', 'Bungoma Centre')
    .field('month', '2026-11')
    .attach('certificate', buf, { filename, contentType });

describe('POST /api/certificates', () => {
  test('accepts a PDF and names it from the user input', async () => {
    const res = await send(Buffer.from('%PDF-1.4 test'), 'cert.pdf', 'application/pdf');
    expect(res.statusCode).toBe(201);
    expect(res.body.savedAs).toMatch(/^Bungoma_Centre_2026-11_\d+\.pdf$/);
    expect(fs.existsSync(path.join(process.env.UPLOAD_DIR, res.body.savedAs))).toBe(true);
  });

  test('accepts a PNG', async () => {
    const res = await send(Buffer.from('png'), 'scan.png', 'image/png');
    expect(res.statusCode).toBe(201);
    expect(res.body.savedAs.endsWith('.png')).toBe(true);
  });

  test('rejects a disallowed file type (400)', async () => {
    const res = await send(Buffer.from('hello'), 'notes.txt', 'text/plain');
    expect(res.statusCode).toBe(400);
  });

  test('rejects a file larger than 2MB (413)', async () => {
    const big = Buffer.alloc(2 * 1024 * 1024 + 1, 'a');
    const res = await send(big, 'big.pdf', 'application/pdf');
    expect(res.statusCode).toBe(413);
  });

  test('rejects a request with no file (400)', async () => {
    const res = await request(app).post('/api/certificates').field('name', 'X');
    expect(res.statusCode).toBe(400);
  });
});