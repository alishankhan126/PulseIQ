import { env } from '@config/env';
import { API_TIMEOUT } from '@config/constants';
import NetInfo from '@react-native-community/netinfo';
import { analytics } from '@services/analytics';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
  timeout?: number;
}

class ApiClient {
  private baseURL: string;
  private defaultHeaders: Record<string, string>;
  private refreshTokenHandler: (() => Promise<string | null>) | null = null;
  private refreshPromise: Promise<string | null> | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
  }

  setAuthToken(token: string) {
    this.defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  clearAuthToken() {
    delete this.defaultHeaders['Authorization'];
  }

  setRefreshTokenHandler(handler: () => Promise<string | null>) {
    this.refreshTokenHandler = handler;
  }

  clearRefreshTokenHandler() {
    this.refreshTokenHandler = null;
    this.refreshPromise = null;
  }

  private async attemptTokenRefresh(): Promise<string | null> {
    if (!this.refreshTokenHandler) return null;
    if (this.refreshPromise) return this.refreshPromise;
    this.refreshPromise = this.refreshTokenHandler().finally(() => {
      this.refreshPromise = null;
    });
    return this.refreshPromise;
  }

  private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {}, timeout = API_TIMEOUT } = options;

    const onlineState = await NetInfo.fetch();
    if (!onlineState.isConnected || onlineState.isInternetReachable === false) {
      const offlineError = new Error('No internet connection');
      analytics.reportError(offlineError, { endpoint, method });
      throw offlineError;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    analytics.logEvent('api_request', { endpoint, method });

    const execute = async (): Promise<T> => {
      try {
        const response = await fetch(`${this.baseURL}${endpoint}`, {
          method,
          headers: { ...this.defaultHeaders, ...headers },
          body: body ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.status === 401 && this.refreshTokenHandler) {
          const newToken = await this.attemptTokenRefresh();
          if (newToken) {
            this.setAuthToken(newToken);
            const retryResponse = await fetch(`${this.baseURL}${endpoint}`, {
              method,
              headers: { ...this.defaultHeaders, ...headers },
              body: body ? JSON.stringify(body) : undefined,
            });
            if (!retryResponse.ok) {
              const retryError = await retryResponse.json().catch(() => ({ message: 'Request failed' }));
              const retryMessage = retryError.message ?? `HTTP ${retryResponse.status}`;
              const apiError = new Error(retryMessage);
              analytics.reportError(apiError, { endpoint, method, status: retryResponse.status });
              throw apiError;
            }
            return retryResponse.json();
          }
        }

        if (!response.ok) {
          const error = await response.json().catch(() => ({ message: 'Request failed' }));
          const message = error.message ?? `HTTP ${response.status}`;
          const apiError = new Error(message);
          analytics.reportError(apiError, { endpoint, method, status: response.status });
          throw apiError;
        }

        return response.json();
      } catch (error) {
        clearTimeout(timeoutId);
        if (error instanceof Error && error.message !== 'No internet connection') {
          analytics.reportError(error, { endpoint, method });
        }
        throw error;
      }
    };

    return execute();
  }

  get<T>(endpoint: string, headers?: Record<string, string>, timeout?: number) {
    return this.request<T>(endpoint, { method: 'GET', headers, timeout });
  }

  post<T>(endpoint: string, body: unknown, headers?: Record<string, string>) {
    return this.request<T>(endpoint, { method: 'POST', body, headers });
  }

  put<T>(endpoint: string, body: unknown, headers?: Record<string, string>) {
    return this.request<T>(endpoint, { method: 'PUT', body, headers });
  }

  patch<T>(endpoint: string, body: unknown, headers?: Record<string, string>) {
    return this.request<T>(endpoint, { method: 'PATCH', body, headers });
  }

  delete<T>(endpoint: string, headers?: Record<string, string>) {
    return this.request<T>(endpoint, { method: 'DELETE', headers });
  }
}

export const api = new ApiClient(env.API_BASE_URL);
