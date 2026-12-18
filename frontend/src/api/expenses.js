import client from './client.js';

/** Lists expenses with optional filters: category, from, to, search, page, limit, sort. */
export async function listExpenses(params = {}) {
  const { data } = await client.get('/api/expenses', { params });
  return data; // { data, pagination }
}

export async function fetchExpenseSummary() {
  const { data } = await client.get('/api/expenses/summary');
  return data.data;
}

export async function fetchCategories() {
  const { data } = await client.get('/api/expenses/categories');
  return data.data;
}

export async function createExpense(payload) {
  const { data } = await client.post('/api/expenses', payload);
  return data.data;
}

export async function updateExpense(id, payload) {
  const { data } = await client.put(`/api/expenses/${id}`, payload);
  return data.data;
}

export async function deleteExpense(id) {
  await client.delete(`/api/expenses/${id}`);
  return true;
}
