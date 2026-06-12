export interface ApiClientOptions {
  headers?: HeadersInit;
}

interface RequestOptions extends RequestInit, ApiClientOptions {
  payload?: unknown;
}

type RequestInterceptor = (input: RequestInfo | URL, init: RequestInit) => Promise<[RequestInfo | URL, RequestInit]> | [RequestInfo | URL, RequestInit];
type ResponseInterceptor = (response: Response) => Promise<Response> | Response;

class ApiClient {
  private readonly baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];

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

  async get<T>(path: string, options?: ApiClientOptions) {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  async post<T>(path: string, body?: unknown, options?: ApiClientOptions) {
    return this.request<T>(path, { ...options, method: 'POST', payload: body });
  }

  private async request<T>(path: string, init: RequestOptions) {
    let input: RequestInfo | URL = `${this.baseUrl}${path}`;
    let requestInit: RequestInit = {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
      body: init.payload !== undefined ? JSON.stringify(init.payload) : undefined,
    };

    for (const interceptor of this.requestInterceptors) {
      [input, requestInit] = await interceptor(input, requestInit);
    }

    let response = await fetch(input, requestInit);
    for (const interceptor of this.responseInterceptors) {
      response = await interceptor(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  private getToken() {
    if (typeof window === 'undefined') {
      return null;
    }

    const persisted = window.localStorage.getItem('gp-ecsaams-auth');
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
