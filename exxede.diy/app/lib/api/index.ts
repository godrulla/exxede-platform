/*
 * API Integration Layer for Exxede.diy
 * Central export point for all API-related functionality
 */

export * from './client';
export { APIClient, apiClient, type RequestConfig } from './client';
import { apiClient } from './client';

// Re-export types for convenience
export type { ApiResponse, NetworkRequest, NetworkResponse } from '~/lib/types/index';

// API endpoint constants
export const API_ENDPOINTS = {
  // AI/LLM endpoints
  CHAT: '/chat',
  MODELS: '/models',
  PROVIDERS: '/providers',

  // Project endpoints
  PROJECTS: '/projects',
  PROJECT_EXPORT: '/project.zip',

  // System endpoints
  HEALTH: '/health',
  STATUS: '/status',

  // WebContainer endpoints
  WEBCONTAINER_CONNECT: '/webcontainer/connect',

  // User/Auth endpoints
  USER: '/user',
  AUTH: '/auth',
  SUBSCRIPTION: '/subscription',
} as const;

// API utilities
export function buildEndpoint(base: string, params?: Record<string, string | number>): string {
  if (!params) {
    return base;
  }

  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    query.append(key, String(value));
  });

  return `${base}?${query.toString()}`;
}

export function isApiError(response: any): response is { success: false; error: string } {
  return response && typeof response === 'object' && response.success === false && typeof response.error === 'string';
}

export function extractErrorMessage(response: any): string {
  if (isApiError(response)) {
    return response.error;
  }

  if (response instanceof Error) {
    return response.message;
  }

  return 'Unknown error occurred';
}

// Response handlers
export async function handleApiResponse<T>(responsePromise: Promise<any>): Promise<T> {
  try {
    const response = await responsePromise;

    if (isApiError(response)) {
      throw new Error(response.error);
    }

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error('Invalid API response format');
  } catch (error) {
    throw error instanceof Error ? error : new Error('API request failed');
  }
}

// Specialized API clients for different domains
export class ChatAPI {
  private client = apiClient;

  async sendMessage(messages: any[], config: any) {
    return this.client.post(API_ENDPOINTS.CHAT, { messages, ...config });
  }

  async getModels() {
    return this.client.get(API_ENDPOINTS.MODELS);
  }

  async getProviders() {
    return this.client.get(API_ENDPOINTS.PROVIDERS);
  }
}

export class ProjectAPI {
  private client = apiClient;

  async getProjects() {
    return this.client.get(API_ENDPOINTS.PROJECTS);
  }

  async createProject(projectData: any) {
    return this.client.post(API_ENDPOINTS.PROJECTS, projectData);
  }

  async updateProject(id: string, projectData: any) {
    return this.client.put(`${API_ENDPOINTS.PROJECTS}/${id}`, projectData);
  }

  async deleteProject(id: string) {
    return this.client.delete(`${API_ENDPOINTS.PROJECTS}/${id}`);
  }

  async exportProject(id: string) {
    return this.client.get(`${API_ENDPOINTS.PROJECT_EXPORT}/${id}`);
  }
}

export class SystemAPI {
  private client = apiClient;

  async getHealth() {
    return this.client.get(API_ENDPOINTS.HEALTH);
  }

  async getStatus() {
    return this.client.get(API_ENDPOINTS.STATUS);
  }
}

// Export API instances
export const chatAPI = new ChatAPI();
export const projectAPI = new ProjectAPI();
export const systemAPI = new SystemAPI();
