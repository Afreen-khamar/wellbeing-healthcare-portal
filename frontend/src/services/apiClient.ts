import { appConfig } from '../config/appConfig';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

let csrfTokenMemory: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setCsrfToken(token: string | null): void {
  csrfTokenMemory = token;
}

export function getCsrfToken(): string | null {
  return csrfTokenMemory;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export interface ApiRequestOptions extends RequestInit {
  /** Skip triggering global session-expired redirect (e.g., on /auth/login or /auth/me) */
  skipAuthRedirect?: boolean;
}

/**
 * HTTP client configured for HTTP-only JWT cookies + X-CSRF-Token protection.
 * GET requests do not send CSRF headers.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { skipAuthRedirect, headers: customHeaders, body, ...rest } = options;
  const method = (rest.method ?? 'GET').toUpperCase();
  const url = `${appConfig.apiBaseUrl}${path}`;

  const headers = new Headers(customHeaders);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (STATE_CHANGING_METHODS.has(method) && csrfTokenMemory) {
    headers.set('X-CSRF-Token', csrfTokenMemory);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      method,
      body,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(
      'Unable to reach the backend server. Please ensure the backend is running.',
      0,
    );
  }

  const text = await response.text().catch(() => '');
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect && unauthorizedHandler) {
      csrfTokenMemory = null;
      unauthorizedHandler();
    }

    const message =
      parsed &&
      typeof parsed === 'object' &&
      'message' in parsed &&
      typeof (parsed as { message?: unknown }).message === 'string'
        ? (parsed as { message: string }).message
        : text || `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status);
  }

  return (parsed ?? {}) as T;
}
