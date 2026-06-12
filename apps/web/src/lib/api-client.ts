export type QueryParamPrimitive = string | number | boolean | Date | null | undefined;
export type QueryParamValue = QueryParamPrimitive | QueryParamPrimitive[];

export interface ApiClientOptions extends Omit<RequestInit, 'body' | 'method'> {
  headers?: HeadersInit;
  params?: Record<string, QueryParamValue>;
  skipAuthRefresh?: boolean;
}

interface RequestOptions extends ApiClientOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  payload?: unknown;
  retried?: boolean;
}

type RequestInterceptor = (input: RequestInfo | URL, init: RequestInit) => Promise<[RequestInfo | URL, RequestInit]> | [RequestInfo | URL, RequestInit];
type ResponseInterceptor = (response: Response) => Promise<Response> | Response;
type RefreshTokenFn = () => Promise<string | null>;
type PendingRequest = {
  resolve: (token: string | null) => void;
  reject: (error: unknown) => void;
};

class ApiClient {
  private readonly baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  private refreshTokenFn: RefreshTokenFn | null = null;
  private refreshing = false;
  private pendingQueue: PendingRequest[] = [];

  constructor() {
    this.useRequest(async (input, init) => {
      const headers = new Headers(init.headers);
      const token = this.getToken();
      if (token) {
        headers.set('Authorization', ['Bearer', token].join(' '));
      }
      headers.set('Accept', 'application/json');
      return [input, { ...init, headers }];
    });

    this.useResponse(async (response) => {
      if (!response.ok) {
        const payload = await response.text();
        throw new Error(payload || `Request failed with status ${response.status}`);
      }
      return response;
    });
  }

  useRequest(interceptor: RequestInterceptor) {
    this.requestInterceptors.push(interceptor);
  }

  useResponse(interceptor: ResponseInterceptor) {
    this.responseInterceptors.push(interceptor);
  }

  setRefreshTokenFn(refreshTokenFn: RefreshTokenFn | null) {
    this.refreshTokenFn = refreshTokenFn;
  }

  async get<T>(path: string, options?: ApiClientOptions) {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  async post<T>(path: string, body?: unknown, options?: ApiClientOptions) {
    return this.request<T>(path, { ...options, method: 'POST', payload: body });
  }

  async put<T>(path: string, body?: unknown, options?: ApiClientOptions) {
    return this.request<T>(path, { ...options, method: 'PUT', payload: body });
  }

  async patch<T>(path: string, body?: unknown, options?: ApiClientOptions) {
    return this.request<T>(path, { ...options, method: 'PATCH', payload: body });
  }

  async delete<T>(path: string, body?: unknown, options?: ApiClientOptions) {
    return this.request<T>(path, { ...options, method: 'DELETE', payload: body });
  }

  private async request<T>(path: string, init: RequestOptions) {
    const { payload, params, skipAuthRefresh = false, retried = false, ...requestOptions } = init;
    const body = this.prepareBody(payload);
    const headers = new Headers(requestOptions.headers);

    if (body !== undefined && !(body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    let input: RequestInfo | URL = this.buildUrl(path, params);
    let requestInit: RequestInit = {
      ...requestOptions,
      method: init.method,
      headers,
      body,
      credentials: requestOptions.credentials ?? 'include',
    };

    for (const interceptor of this.requestInterceptors) {
      [input, requestInit] = await interceptor(input, requestInit);
    }

    let response = await this.fetchWithAuthRetry(input, requestInit, { skipAuthRefresh, retried });
    for (const interceptor of this.responseInterceptors) {
      response = await interceptor(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return (await response.text()) as T;
    }

    return (await response.json()) as T;
  }

  private async fetchWithAuthRetry(
    input: RequestInfo | URL,
    requestInit: RequestInit,
    options: { skipAuthRefresh: boolean; retried: boolean },
  ) {
    const response = await fetch(input, requestInit);

    if (response.status !== 401 || options.skipAuthRefresh || options.retried || !this.refreshTokenFn) {
      return response;
    }

    try {
      const refreshedToken = await this.refreshAccessToken();
      const headers = new Headers(requestInit.headers);
      if (refreshedToken) {
        headers.set('Authorization', `******;
      } else {
        headers.delete('Authorization');
      }

      return await fetch(input, {
        ...requestInit,
        headers,
      });
    } catch {
      return response;
    }
  }

  private async refreshAccessToken() {
    if (!this.refreshTokenFn) {
      return null;
    }

    if (this.refreshing) {
      return await new Promise<string | null>((resolve, reject) => {
        this.pendingQueue.push({ resolve, reject });
      });
    }

    this.refreshing = true;

    try {
      const nextToken = await this.refreshTokenFn();
      this.flushPendingQueue(null, nextToken);
      return nextToken;
    } catch (error) {
      this.flushPendingQueue(error, null);
      throw error;
    } finally {
      this.refreshing = false;
    }
  }

  private flushPendingQueue(error: unknown, token: string | null) {
    this.pendingQueue.forEach(({ resolve, reject }) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(token);
    });
    this.pendingQueue = [];
  }

  private buildUrl(path: string, params?: Record<string, QueryParamValue>) {
    const base = path.startsWith('http://') || path.startsWith('https://') ? path : `${this.baseUrl}${path}`;
    const url = new URL(base);

    if (!params) {
      return url.toString();
    }

    Object.entries(params).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((entry) => this.appendQueryParam(url, key, entry));
        return;
      }

      this.appendQueryParam(url, key, value);
    });

    return url.toString();
  }

  private appendQueryParam(url: URL, key: string, value: QueryParamPrimitive) {
    if (value === null || value === undefined) {
      return;
    }

    url.searchParams.append(key, value instanceof Date ? value.toISOString() : String(value));
  }

  private prepareBody(payload: unknown) {
    if (payload === undefined) {
      return undefined;
    }

    if (
      payload instanceof FormData ||
      payload instanceof Blob ||
      payload instanceof URLSearchParams ||
      typeof payload === 'string'
    ) {
      return payload;
    }

    return JSON.stringify(payload);
  }

  private getToken() {
    if (typeof window === 'undefined') {
      return null;
    }

    const persisted = window.sessionStorage.getItem('gp-ecsaams-auth') ?? window.localStorage.getItem('gp-ecsaams-auth');
    if (!persisted) {
      return null;
    }

    try {
      const parsed = JSON.parse(persisted) as { state?: { accessToken?: string } };
      return parsed.state?.accessToken ?? null;
    } catch {
      return null;
    }
  }
}

export const apiClient = new ApiClient();
