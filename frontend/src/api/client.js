import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'spendwise_token';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  timeout: 15000
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Normalises Axios/network failures into an Error whose message comes from
 * the API when available and whose `details` field carries the field -> msg
 * map returned by the backend validation layer.
 */
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const body = error.response?.data?.error;
    const normalised = new Error(body?.message || error.message || 'Request failed');
    normalised.status = error.response?.status;
    normalised.details = body?.details || null;
    return Promise.reject(normalised);
  }
);

export default client;
