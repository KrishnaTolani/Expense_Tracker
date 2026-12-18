'use strict';

const request = require('supertest');
const {
  app,
  connectDb,
  disconnectDb,
  clearCollections,
  registerUser
} = require('./helpers');

beforeAll(connectDb);
afterAll(disconnectDb);
beforeEach(clearCollections);

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token plus safe profile', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@test.dev', password: 'Passw0rd123' });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@test.dev' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user.id).toBeDefined();
    expect(typeof res.body.token).toBe('string');
  });

  it('rejects a duplicate email with 400 and field details', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@test.dev', password: 'Passw0rd123' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice Again', email: 'alice@test.dev', password: 'Passw0rd123' });

    expect(res.status).toBe(400);
    expect(res.body.error.details.email).toBeDefined();
  });

  it('rejects a weak password and an invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    const details = res.body.error.details;
    expect(details.password).toBeDefined();
    expect(details.email).toBeDefined();
    expect(details.name).toBeDefined();
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token for valid credentials', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'bob@test.dev', password: 'Passw0rd123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bob@test.dev', password: 'Passw0rd123' });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('bob@test.dev');
    expect(typeof res.body.token).toBe('string');
  });

  it('returns 401 for wrong credentials without leaking which field failed', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'bob@test.dev', password: 'Passw0rd123' });

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bob@test.dev', password: 'WrongPass1' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@test.dev', password: 'WrongPass1' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the profile for a valid token', async () => {
    const { auth, user } = await registerUser('me');
    const res = await request(app).get('/api/auth/me').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
  });

  it('rejects missing, malformed and forged tokens with 401', async () => {
    const missing = await request(app).get('/api/auth/me');
    const malformed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Basic abc');
    const forged = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-jwt');

    expect(missing.status).toBe(401);
    expect(malformed.status).toBe(401);
    expect(forged.status).toBe(401);
  });
});

describe('error envelope', () => {
  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/Route not found/);
  });
});
