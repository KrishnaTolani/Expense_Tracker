import client from './client.js';

export async function registerUser({ name, email, password }) {
  const { data } = await client.post('/api/auth/register', { name, email, password });
  return data; // { user, token }
}

export async function loginUser({ email, password }) {
  const { data } = await client.post('/api/auth/login', { email, password });
  return data; // { user, token }
}

export async function fetchCurrentUser() {
  const { data } = await client.get('/api/auth/me');
  return data.user;
}
