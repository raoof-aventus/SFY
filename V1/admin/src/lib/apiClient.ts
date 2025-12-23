const DEFAULT_BASE_URL = 'https://services.storiesforu.com/api';
let authToken: string | null = null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const resolveErrorMessage = (payload: unknown) => {
  if (typeof payload === 'string') {
    return payload;
  }
  if (isRecord(payload) && typeof payload.message === 'string') {
    return payload.message;
  }
  return 'API request failed';
};

export class ApiError extends Error {
  status: number;
  details: Record<string, unknown> | null;

  constructor(message: string, status: number, details: Record<string, unknown> | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export type RequestParamValue = string | number | boolean | Array<string | number | boolean>;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  params?: Record<string, RequestParamValue | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || DEFAULT_BASE_URL;

const appendParam = (url: URL, key: string, value: RequestParamValue) => {
  if (Array.isArray(value)) {
    value.forEach((item) => appendParam(url, key, item));
    return;
  }
  if (value === undefined || value === null) {
    return;
  }
  if (typeof value === 'string' && value === '') {
    return;
  }
  url.searchParams.append(key, String(value));
};

const buildUrl = (path: string, params?: RequestOptions['params']) => {
  const url = new URL(path.startsWith('http') ? path : `${apiBaseUrl}${path.startsWith('/') ? '' : '/'}${path}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        appendParam(url, key, value);
      }
    });
  }

  return url.toString();
};

export const setAuthToken = (token: string | null) => {
  authToken = token;
};

export const getApiBaseUrl = () => apiBaseUrl;

export const getAuthHeaders = (): Record<string, string> =>
  authToken ? { Authorization: `Bearer ${authToken}` } : {};

export async function request<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', params, body, headers, signal } = options;
  const url = buildUrl(path, params);
  const init: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...headers,
    },
    signal,
  };

  if (body !== undefined && method !== 'GET') {
    init.body = JSON.stringify(body);
  }

  const response = await fetch(url, init);

  let payload: unknown = null;
  const rawText = await response.text();
  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch {
      payload = rawText;
    }
  }

  if (!response.ok) {
    const errorMessage = resolveErrorMessage(payload);
    const details = isRecord(payload) ? payload : null;
    throw new ApiError(errorMessage, response.status, details);
  }

  return payload as T;
}
