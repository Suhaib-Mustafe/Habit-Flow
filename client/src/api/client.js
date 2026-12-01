const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').trim().replace(/\/+$/, '');

export async function request(path, options = {}) {
  const apiPath = `/${path.replace(/^\/+/, '')}`;
  const response = await fetch(`${baseUrl}${apiPath}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.error?.message || `Request failed (${response.status})`);
    error.code = payload?.error?.code;
    error.status = response.status;
    throw error;
  }
  return payload;
}

export const api = {
  habits: {
    list: (params = {}) => request(`/habits?${new URLSearchParams(Object.entries(params).filter(([, value]) => value))}`),
    get: (id) => request(`/habits/${id}`),
    create: (body) => request('/habits', { method: 'POST', body }),
    update: (id, body) => request(`/habits/${id}`, { method: 'PUT', body }),
    remove: (id) => request(`/habits/${id}`, { method: 'DELETE' }),
    status: (id, status) => request(`/habits/${id}/status`, { method: 'PATCH', body: { status } }),
    complete: (id, date, completed) => request(`/habits/${id}/completions/${date}`, { method: completed ? 'PUT' : 'DELETE', body: completed ? {} : undefined }),
  },
  today: (date) => request(`/today${date ? `?date=${date}` : ''}`),
  calendar: (from, to) => request(`/calendar?${new URLSearchParams({ from, to })}`),
  stats: (from, to, allTime = false) => request(`/stats?${new URLSearchParams({
    ...(allTime ? { all: 'true' } : { from }),
    to,
  })}`),
  categories: {
    list: () => request('/categories'),
    create: (body) => request('/categories', { method: 'POST', body }),
    update: (id, body) => request(`/categories/${id}`, { method: 'PUT', body }),
    remove: (id) => request(`/categories/${id}`, { method: 'DELETE' }),
  },
  settings: {
    get: () => request('/settings'),
    update: (body) => request('/settings', { method: 'PUT', body }),
  },
  reminders: {
    vapidPublicKey: () => request('/reminders/vapid-public-key'),
    saveSubscription: (body) => request('/reminders/subscriptions', { method: 'POST', body }),
    removeSubscription: (body) => request('/reminders/subscriptions', { method: 'DELETE', body }),
  },
  ai: {
    chat: (messages) => request('/ai/chat', { method: 'POST', body: { messages } }),
    analyze: () => request('/ai/analyze', { method: 'POST', body: {} }),
    weeklyReport: () => request('/ai/weekly-report', { method: 'POST', body: {} }),
  },
  reset: () => request('/data/reset', { method: 'DELETE', body: { confirm: true } }),
};
