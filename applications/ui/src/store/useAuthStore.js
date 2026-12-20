import { create } from 'zustand';
import api, { getApiErrorMessage, unwrapItem } from '../services/api.js';

const initialUser = (() => {
  try {
    const saved = localStorage.getItem('stokmaterial_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
})();

export const useAuthStore = create((set) => ({
  user: initialUser,
  token: localStorage.getItem('stokmaterial_token') || null,
  refreshToken: localStorage.getItem('stokmaterial_refresh_token') || null,
  isLoading: false,
  error: null,

  login: async (identifier, password) => {
    set({ isLoading: true, error: null });
    try {
      const trimmed = String(identifier || '').trim();
      const payload = trimmed.includes('@')
        ? { email: trimmed, password }
        : { username: trimmed, password };
      const res = await api.post('/auth/login', payload);
      const session = unwrapItem(res) || {};
      const token = session.accessToken || session.token || session.tokens?.accessToken;
      const refreshToken = session.refreshToken || session.tokens?.refreshToken || null;
      const user = session.user || null;

      if (token) localStorage.setItem('stokmaterial_token', token);
      if (refreshToken) localStorage.setItem('stokmaterial_refresh_token', refreshToken);
      if (user) localStorage.setItem('stokmaterial_user', JSON.stringify(user));

      set({ token, refreshToken, user, isLoading: false });
      return { success: true };
    } catch (err) {
      const message = getApiErrorMessage(err, 'Gagal masuk. Periksa email/username dan password Anda.');
      set({ error: message, isLoading: false });
      return { success: false, message };
    }
  },

  logout: () => {
    const token = localStorage.getItem('stokmaterial_token');
    if (token) {
      api
        .post('/auth/logout', {}, { headers: { Authorization: `Bearer ${token}` } })
        .catch(() => {});
    }
    localStorage.removeItem('stokmaterial_token');
    localStorage.removeItem('stokmaterial_refresh_token');
    localStorage.removeItem('stokmaterial_user');
    set({ user: null, token: null, refreshToken: null });
  },
}));
