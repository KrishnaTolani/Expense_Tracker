'use strict';

const request = require('supertest');
const {
  app,
  connectDb,
  disconnectDb,
  clearCollections,
  registerUser,
  createExpense
} = require('./helpers');

beforeAll(connectDb);
afterAll(disconnectDb);
beforeEach(clearCollections);

describe('POST /api/expenses', () => {
  it('creates an expense owned by the caller', async () => {
    const { auth } = await registerUser('creator');
    const res = await request(app)
      .post('/api/expenses')
      .set(auth)
      .send({ amount: 42.5, category: 'Food', date: '2026-12-18T10:00:00.000Z', note: 'Groceries' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ amount: 42.5, category: 'Food', note: 'Groceries' });
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.user).toBeUndefined();
  });

  it('rejects invalid payloads with field-level details', async () => {
    const { auth } = await registerUser('invalid');
    const res = await request(app)
      .post('/api/expenses')
      .set(auth)
      .send({ amount: -5, category: 'Nope', date: 'not-a-date' });

    expect(res.status).toBe(400);
    const details = res.body.error.details;
    expect(details.amount).toBeDefined();
    expect(details.category).toBeDefined();
    expect(details.date).toBeDefined();
  });

  it('rejects unknown fields on update', async () => {
    const { auth } = await registerUser('unknownfield');
    const expense = await createExpense(auth);
    const res = await request(app)
      .put(`/api/expenses/${expense.id}`)
      .set(auth)
      .send({ owner: 'someone-else' });

    expect(res.status).toBe(400);
    expect(Object.values(res.body.error.details).join(' ')).toMatch(/Unknown fields/);
  });
});

describe('GET /api/expenses', () => {
  it('lists only the caller expenses with pagination metadata', async () => {
    const mine = await registerUser('lista');
    const other = await registerUser('listb');
    await createExpense(mine.auth, { note: 'mine-1', amount: 10 });
    await createExpense(mine.auth, { note: 'mine-2', amount: 20 });
    await createExpense(other.auth, { note: 'theirs', amount: 999 });

    const res = await request(app).get('/api/expenses').set(mine.auth);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 10, total: 2, totalPages: 1 });
  });

  it('filters by category and date range and sorts newest first', async () => {
    const { auth } = await registerUser('filters');
    await createExpense(auth, { category: 'Food', date: '2026-10-01T00:00:00.000Z', amount: 5 });
    await createExpense(auth, { category: 'Transport', date: '2026-11-01T00:00:00.000Z', amount: 15 });
    await createExpense(auth, { category: 'Transport', date: '2026-12-01T00:00:00.000Z', amount: 25 });

    const byCategory = await request(app)
      .get('/api/expenses?category=Transport&sort=date')
      .set(auth);
    expect(byCategory.body.data.map((e) => e.amount)).toEqual([25, 15]);

    const inRange = await request(app)
      .get('/api/expenses?from=2026-11-01&to=2026-11-30')
      .set(auth);
    expect(inRange.body.data.map((e) => e.category)).toEqual(['Transport']);

    const bySearch = await request(app).get('/api/expenses?search=Lunch').set(auth);
    expect(bySearch.body.data).toHaveLength(3); // every fixture note is "Lunch"

    const noMatch = await request(app).get('/api/expenses?search=no-such-note').set(auth);
    expect(noMatch.body.data).toHaveLength(0);
  });

  it('rejects an unparseable date filter with 400', async () => {
    const { auth } = await registerUser('baddate');
    const res = await request(app).get('/api/expenses?from=yesterday').set(auth);
    expect(res.status).toBe(400);
  });
});

describe('GET/PUT/DELETE /api/expenses/:id', () => {
  it('fetches, updates and deletes an expense of the caller', async () => {
    const { auth } = await registerUser('crud');
    const created = await createExpense(auth, { amount: 10, note: 'before' });

    const fetched = await request(app).get(`/api/expenses/${created.id}`).set(auth);
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.note).toBe('before');

    const updated = await request(app)
      .put(`/api/expenses/${created.id}`)
      .set(auth)
      .send({ amount: 99, note: 'after' });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ amount: 99, note: 'after', category: 'Food' });

    const removed = await request(app).delete(`/api/expenses/${created.id}`).set(auth);
    expect(removed.status).toBe(200);

    const gone = await request(app).get(`/api/expenses/${created.id}`).set(auth);
    expect(gone.status).toBe(404);
  });

  it('hides another users expense behind 404 (ownership isolation)', async () => {
    const owner = await registerUser('owner');
    const intruder = await registerUser('intruder');
    const expense = await createExpense(owner.auth);

    const fetchAttempt = await request(app).get(`/api/expenses/${expense.id}`).set(intruder.auth);
    const updateAttempt = await request(app)
      .put(`/api/expenses/${expense.id}`)
      .set(intruder.auth)
      .send({ amount: 1 });
    const deleteAttempt = await request(app).delete(`/api/expenses/${expense.id}`).set(intruder.auth);

    expect(fetchAttempt.status).toBe(404);
    expect(updateAttempt.status).toBe(404);
    expect(deleteAttempt.status).toBe(404);

    const stillThere = await request(app).get(`/api/expenses/${expense.id}`).set(owner.auth);
    expect(stillThere.status).toBe(200);
  });

  it('returns 400 for a malformed ObjectId and 404 for an unknown well-formed id', async () => {
    const { auth } = await registerUser('badid');
    const malformed = await request(app).get('/api/expenses/not-an-objectid').set(auth);
    const unknown = await request(app)
      .get('/api/expenses/507f1f77bcf86cd799439011')
      .set(auth);

    expect(malformed.status).toBe(400);
    expect(unknown.status).toBe(404);
  });
});

describe('GET /api/expenses/summary', () => {
  it('aggregates totals, category breakdown and monthly trend', async () => {
    const { auth } = await registerUser('summary');
    await createExpense(auth, { amount: 100, category: 'Food', date: '2026-11-05T00:00:00.000Z' });
    await createExpense(auth, { amount: 50, category: 'Food', date: '2026-11-20T00:00:00.000Z' });
    await createExpense(auth, { amount: 30, category: 'Transport', date: '2026-12-10T00:00:00.000Z' });

    const res = await request(app).get('/api/expenses/summary').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(180);
    expect(res.body.data.count).toBe(3);
    expect(res.body.data.byCategory).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ category: 'Food', total: 150, count: 2 }),
        expect.objectContaining({ category: 'Transport', total: 30, count: 1 })
      ])
    );
    expect(res.body.data.monthly).toHaveLength(2);
  });

  it('returns zeroes for a user with no expenses', async () => {
    const { auth } = await registerUser('empty');
    const res = await request(app).get('/api/expenses/summary').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ total: 0, count: 0 });
    expect(res.body.data.byCategory).toEqual([]);
    expect(res.body.data.monthly).toEqual([]);
  });
});

describe('GET /api/expenses (pagination clamping)', () => {
  it('caps an oversized page size and reports accurate pagination metadata', async () => {
    const { auth } = await registerUser('clamp');
    await createExpense(auth, { amount: 1, note: 'one' });
    await createExpense(auth, { amount: 2, note: 'two' });

    const res = await request(app).get('/api/expenses?limit=5000&page=1').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.pagination.limit).toBe(100); // server clamps page size
    expect(res.body.pagination).toMatchObject({ page: 1, total: 2, totalPages: 1 });
    expect(res.body.data).toHaveLength(2);
  });
});

describe('GET /api/expenses/categories', () => {
  it('exposes the category list for form dropdowns', async () => {
    const { auth } = await registerUser('cats');
    const res = await request(app).get('/api/expenses/categories').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toContain('Food');
    expect(res.body.data).toContain('Other');
  });
});

describe('authentication guard', () => {
  it('blocks every expense route without a token', async () => {
    expect((await request(app).get('/api/expenses')).status).toBe(401);
    expect((await request(app).post('/api/expenses').send({})).status).toBe(401);
    expect((await request(app).get('/api/expenses/summary')).status).toBe(401);
  });
});
