import {
  AuthSessionResponse,
  AuthStatusResponse,
  Book,
  BookPayload,
  CreateUserPayload,
  CreatedUserResponse,
  DashboardResponse,
  PublicUser,
} from './types';

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

export const api = {
  authStatus: () => request<AuthStatusResponse>('/api/auth/status'),
  setupAdmin: (payload: { name: string; email: string; password: string }) =>
    request<AuthSessionResponse>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { loginId: string; password: string }) =>
    request<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request<{ user: PublicUser }>('/api/auth/me'),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  dashboard: () => request<DashboardResponse>('/api/dashboard'),

  listBooks: (q = '', category = 'all') => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category && category !== 'all') params.set('category', category);
    const qs = params.toString();
    return request<{ books: Book[] }>(`/api/books${qs ? `?${qs}` : ''}`);
  },
  createBook: (payload: BookPayload) =>
    request<{ book: Book }>('/api/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBook: (id: string, payload: BookPayload) =>
    request<{ book: Book }>(`/api/books/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteBook: (id: string) =>
    request<{ ok: boolean }>(`/api/books/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  listUsers: () => request<{ users: PublicUser[] }>('/api/users'),
  createUser: (payload: CreateUserPayload) =>
    request<CreatedUserResponse>('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resetUserPassword: (id: string, newPassword: string) =>
    request<{ ok: boolean; loginId: string }>(`/api/users/${encodeURIComponent(id)}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),
  deleteUser: (id: string) =>
    request<{ ok: boolean }>(`/api/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateProfile: (payload: { name: string; email: string; phone: string; dept: string }) =>
    request<{ user: PublicUser }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean; token: string }>('/api/profile/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteOwnAccount: () =>
    request<{ ok: boolean }>('/api/profile', {
      method: 'DELETE',
    }),

  resetLibraryData: () =>
    request<{ ok: boolean }>('/api/admin/reset-data', {
      method: 'POST',
    }),
};
