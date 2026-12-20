import axios from 'axios';

const baseURL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) ||
  '/api/v1';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function unwrapItem(responseOrEnvelope) {
  const body = responseOrEnvelope?.data !== undefined && 'status' in responseOrEnvelope
    ? responseOrEnvelope.data
    : responseOrEnvelope;
  if (body && typeof body === 'object' && 'data' in body) {
    return body.data;
  }
  return body ?? null;
}

export function unwrapList(responseOrEnvelope) {
  const data = unwrapItem(responseOrEnvelope);
  return Array.isArray(data) ? data : [];
}

export function unwrapPage(responseOrEnvelope) {
  const body = responseOrEnvelope?.data !== undefined && 'status' in responseOrEnvelope
    ? responseOrEnvelope.data
    : responseOrEnvelope;
  const items = Array.isArray(body?.data) ? body.data : [];
  const pagination = body?.meta?.pagination || {
    page: 1,
    limit: items.length || 20,
    total: items.length,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };
  return {
    items,
    pagination,
    meta: body?.meta || null,
    requestId: body?.requestId || null,
  };
}

export function getApiErrorMessage(err, fallback = 'Terjadi kesalahan saat menghubungi server.') {
  const payload = err?.response?.data;
  if (payload?.message) return payload.message;
  if (err?.code === 'ERR_NETWORK' || !err?.response) {
    return 'Gagal terhubung ke Server API (Pastikan server backend di port 5000 sudah berjalan).';
  }
  return err?.message || fallback;
}

api.interceptors.request.use((config) => {
  if (typeof localStorage !== 'undefined') {
    const token = localStorage.getItem('stokmaterial_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof localStorage !== 'undefined') {
      localStorage.removeItem('stokmaterial_token');
      localStorage.removeItem('stokmaterial_refresh_token');
      localStorage.removeItem('stokmaterial_user');
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        window.dispatchEvent(new Event('auth_expired'));
      }
    }
    return Promise.reject(error);
  },
);

export default api;
