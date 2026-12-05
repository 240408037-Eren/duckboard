const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const TOKEN_KEY = 'duckboard_token';

export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  const headers = {};
  const init = { method, headers, signal };
  const authToken = token || localStorage.getItem(TOKEN_KEY) || '';

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, init);

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/api/auth/login') && !path.startsWith('/api/auth/register')) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent('duckboard:unauthorized'));
    }

    const message = (data && data.error) || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.details = Array.isArray(data?.details) ? data.details : [];
    throw err;
  }

  return data;
}
