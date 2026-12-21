import axios from 'axios';

export const TOKEN_KEY = 'autocare_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 45000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    // An expired or revoked session anywhere in the app sends the user back to login.
    if (status === 401 && !url.startsWith('/auth/login') && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

/**
 * Uploaded files are served by the API as /api/files/<key>. When the API lives on another
 * origin (VITE_API_URL is absolute), those paths must point at that origin.
 */
export function mediaUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const base = import.meta.env.VITE_API_URL || '';
  if (/^https?:/i.test(base) && url.startsWith('/api/')) return `${base.replace(/\/api\/?$/, '')}${url}`;
  return url;
}

/** Sends one image as multipart/form-data with optional progress reporting (0-100). */
function upload(method, url, file, onProgress) {
  const form = new FormData();
  form.append('image', file);
  return unwrap(
    api.request({
      method,
      url,
      data: form,
      timeout: 120000,
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    })
  );
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (error?.message === 'Network Error') return 'Cannot reach the server. Make sure the backend is running.';
  return fallback;
}

export function getFieldErrors(error) {
  const details = error?.response?.data?.details;
  if (!Array.isArray(details)) return {};
  return details.reduce((acc, d) => {
    if (d.field && !acc[d.field]) acc[d.field] = d.message;
    return acc;
  }, {});
}

const unwrap = (promise) => promise.then((res) => res.data);

export const authApi = {
  register: (data) => unwrap(api.post('/auth/register', data)),
  login: (data) => unwrap(api.post('/auth/login', data)),
  logout: () => unwrap(api.post('/auth/logout')),
  me: () => unwrap(api.get('/auth/me')),
};

export const profileApi = {
  get: () => unwrap(api.get('/profile')),
  update: (data) => unwrap(api.put('/profile', data)),
  changePassword: (data) => unwrap(api.put('/profile/password', data)),
  uploadAvatar: (file, onProgress) => upload('put', '/profile/avatar', file, onProgress),
  removeAvatar: () => unwrap(api.delete('/profile/avatar')),
  updateNotifications: (data) => unwrap(api.put('/profile/notifications', data)),
};

export const vehicleApi = {
  list: () => unwrap(api.get('/vehicles')),
  get: (id) => unwrap(api.get(`/vehicles/${id}`)),
  create: (data) => unwrap(api.post('/vehicles', data)),
  update: (id, data) => unwrap(api.put(`/vehicles/${id}`, data)),
  remove: (id) => unwrap(api.delete(`/vehicles/${id}`)),
  uploadImage: (id, file, onProgress) => upload('put', `/vehicles/${id}/image`, file, onProgress),
  removeImage: (id) => unwrap(api.delete(`/vehicles/${id}/image`)),
};

export const maintenanceApi = {
  list: (params) => unwrap(api.get('/maintenance', { params })),
  get: (id) => unwrap(api.get(`/maintenance/${id}`)),
  create: (data) => unwrap(api.post('/maintenance', data)),
  update: (id, data) => unwrap(api.put(`/maintenance/${id}`, data)),
  remove: (id) => unwrap(api.delete(`/maintenance/${id}`)),
};

export const expenseApi = {
  list: (params) => unwrap(api.get('/expenses', { params })),
  summary: (params) => unwrap(api.get('/expenses/summary', { params })),
  create: (data) => unwrap(api.post('/expenses', data)),
  update: (id, data) => unwrap(api.put(`/expenses/${id}`, data)),
  remove: (id) => unwrap(api.delete(`/expenses/${id}`)),
};

export const reminderApi = {
  list: (params) => unwrap(api.get('/reminders', { params })),
  create: (data) => unwrap(api.post('/reminders', data)),
  update: (id, data) => unwrap(api.put(`/reminders/${id}`, data)),
  setCompleted: (id, completed) => unwrap(api.patch(`/reminders/${id}/complete`, { completed })),
  remove: (id) => unwrap(api.delete(`/reminders/${id}`)),
};

export const dashboardApi = {
  get: () => unwrap(api.get('/dashboard')),
};

export const providerApi = {
  list: (params) => unwrap(api.get('/providers', { params })),
  get: (id) => unwrap(api.get(`/providers/${id}`)),
  review: (id, data) => unwrap(api.post(`/providers/${id}/reviews`, data)),
};

export const aiApi = {
  status: () => unwrap(api.get('/ai/status')),
  chat: (data) => unwrap(api.post('/ai/chat', data, { timeout: 90000 })),
  conversations: () => unwrap(api.get('/ai/conversations')),
  conversation: (id) => unwrap(api.get(`/ai/conversations/${id}`)),
  deleteConversation: (id) => unwrap(api.delete(`/ai/conversations/${id}`)),
  clearConversations: () => unwrap(api.delete('/ai/conversations')),
};

export const adminApi = {
  stats: () => unwrap(api.get('/admin/stats')),
  users: (params) => unwrap(api.get('/admin/users', { params })),
  user: (id) => unwrap(api.get(`/admin/users/${id}`)),
  setUserStatus: (id, isActive) => unwrap(api.patch(`/admin/users/${id}/status`, { isActive })),
  setUserRole: (id, role) => unwrap(api.patch(`/admin/users/${id}/role`, { role })),
  vehicles: (params) => unwrap(api.get('/admin/vehicles', { params })),
  activity: (params) => unwrap(api.get('/admin/activity', { params })),
  providers: (params) => unwrap(api.get('/admin/providers', { params })),
  provider: (id) => unwrap(api.get(`/admin/providers/${id}`)),
  createProvider: (data) => unwrap(api.post('/admin/providers', data)),
  updateProvider: (id, data) => unwrap(api.put(`/admin/providers/${id}`, data)),
  deleteProvider: (id) => unwrap(api.delete(`/admin/providers/${id}`)),
  deleteReview: (id, reviewId) => unwrap(api.delete(`/admin/providers/${id}/reviews/${reviewId}`)),
  uploadBranding: (asset, file, onProgress) => upload('put', `/admin/branding/${asset}`, file, onProgress),
  resetBranding: (asset) => unwrap(api.delete(`/admin/branding/${asset}`)),
  emailStatus: () => unwrap(api.get('/admin/email/status')),
  sendTestEmail: () => unwrap(api.post('/admin/email/test')),
  runReminderEmails: () => unwrap(api.post('/admin/email/run')),
};

export const brandingApi = {
  get: () => unwrap(api.get('/branding')),
};

export default api;
