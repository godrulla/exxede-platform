// API Client for Exxede.diy
import { logDebug, logError, logInfo, logNetwork } from '~/lib/services/logService';
import type { ApiResponse } from '~/lib/types/index';

export interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  retries?: number;
  signal?: AbortSignal;
}

export class APIClient {
  private static instance: APIClient;
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;
  private defaultTimeout: number = 30000;

  private constructor(baseUrl: string = '/api') {
    this.baseUrl = baseUrl;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    };
    logDebug('system', 'APIClient initialized', { baseUrl });
  }

  static getInstance(baseUrl?: string): APIClient {
    if (!APIClient.instance) {
      APIClient.instance = new APIClient(baseUrl);
    }

    return APIClient.instance;
  }

  async request<T = any>(endpoint: string, config: RequestConfig = {}): Promise<ApiResponse<T>> {
    const { method = 'GET', headers = {}, body, timeout = this.defaultTimeout, retries = 3, signal } = config;

    const url = `${this.baseUrl}${endpoint}`;
    const requestHeaders = { ...this.defaultHeaders, ...headers };

    logNetwork('API request starting', {
      method,
      url,
      hasBody: !!body,
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        method,
        headers: requestHeaders,
        body: body ? JSON.stringify(body) : undefined,
        signal: signal || controller.signal,
      });

      clearTimeout(timeoutId);

      const data = (await response.json()) as any;

      if (!response.ok) {
        logNetwork('API request failed', {
          method,
          url,
          status: response.status,
          statusText: response.statusText,
          data,
        });

        return {
          success: false,
          error: data?.error || `HTTP ${response.status}: ${response.statusText}`,
          message: data?.message,
          timestamp: new Date(),
        };
      }

      logNetwork('API request completed', {
        method,
        url,
        status: response.status,
      });

      return {
        success: true,
        data: data as T,
        timestamp: new Date(),
      };
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error && error.name === 'AbortError') {
        logNetwork('API request aborted', { method, url });
        return {
          success: false,
          error: 'Request timeout',
          timestamp: new Date(),
        };
      }

      logNetwork('API request error', { method, url, error });

      if (retries > 0) {
        logNetwork('Retrying API request', { method, url, retriesLeft: retries - 1 });
        await new Promise((resolve) => setTimeout(resolve, 1000));

        return this.request(endpoint, { ...config, retries: retries - 1 });
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date(),
      };
    }
  }

  async get<T = any>(endpoint: string, config?: Omit<RequestConfig, 'method'>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'GET' });
  }

  async post<T = any>(
    endpoint: string,
    body?: any,
    config?: Omit<RequestConfig, 'method' | 'body'>,
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'POST', body });
  }

  async put<T = any>(
    endpoint: string,
    body?: any,
    config?: Omit<RequestConfig, 'method' | 'body'>,
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'PUT', body });
  }

  async delete<T = any>(endpoint: string, config?: Omit<RequestConfig, 'method'>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'DELETE' });
  }

  async patch<T = any>(
    endpoint: string,
    body?: any,
    config?: Omit<RequestConfig, 'method' | 'body'>,
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'PATCH', body });
  }

  setBaseUrl(baseUrl: string): void {
    this.baseUrl = baseUrl;
    logNetwork('API base URL updated', { baseUrl });
  }

  setDefaultHeaders(headers: Record<string, string>): void {
    this.defaultHeaders = { ...this.defaultHeaders, ...headers };
    logNetwork('Default headers updated', { headers });
  }

  setDefaultTimeout(timeout: number): void {
    this.defaultTimeout = timeout;
    logNetwork('Default timeout updated', { timeout });
  }
}

// Export singleton instance
export const apiClient = APIClient.getInstance();
