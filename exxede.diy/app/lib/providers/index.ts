/*
 * Provider System Exports for Exxede.diy
 * Central export point for all LLM providers and related functionality
 */

// Base types and classes
export * from './base';
export { BaseLLMProvider, type LLMProvider, type LLMConfig } from './base';

// Provider implementations
export { AnthropicProvider } from './anthropic';
export { OpenAIProvider } from './openai';
export { GroqProvider } from './groq';
export { GeminiProvider } from './gemini';
export { DeepSeekProvider } from './deepseek';

/*
 * Manager and orchestrator - imported separately to avoid circular deps
 * export { LLMManager } from './manager';
 * export { Orchestrator } from './orchestrator';
 */

// Export provider types for convenience
export type { LLMProvider, LLMConfig };

// Provider factory function
export async function createLLMManager(): Promise<LLMManager> {
  return await LLMManager.getInstance();
}

// Provider constants
export const PROVIDER_NAMES = {
  ANTHROPIC: 'anthropic',
  OPENAI: 'openai',
  GROQ: 'groq',
  GEMINI: 'gemini',
  DEEPSEEK: 'deepseek',
} as const;

export const DEFAULT_MODELS = {
  [PROVIDER_NAMES.ANTHROPIC]: 'claude-3-5-sonnet-20241022',
  [PROVIDER_NAMES.OPENAI]: 'gpt-4',
  [PROVIDER_NAMES.GROQ]: 'llama-3.1-70b-versatile',
  [PROVIDER_NAMES.GEMINI]: 'gemini-pro',
  [PROVIDER_NAMES.DEEPSEEK]: 'deepseek-chat',
} as const;

// Utility functions
export function isValidProviderName(name: string): name is keyof typeof PROVIDER_NAMES {
  return Object.values(PROVIDER_NAMES).includes(name as any);
}

export function getDefaultModelForProvider(providerName: string): string | undefined {
  return DEFAULT_MODELS[providerName as keyof typeof DEFAULT_MODELS];
}

// Provider availability checker
export function getAvailableProviders(): string[] {
  const providers: string[] = [];

  // Check for API keys in environment
  if (typeof globalThis !== 'undefined' && globalThis.process?.env) {
    const env = globalThis.process.env;

    if (env.ANTHROPIC_API_KEY) {
      providers.push(PROVIDER_NAMES.ANTHROPIC);
    }

    if (env.OPENAI_API_KEY) {
      providers.push(PROVIDER_NAMES.OPENAI);
    }

    if (env.GROQ_API_KEY) {
      providers.push(PROVIDER_NAMES.GROQ);
    }

    if (env.GEMINI_API_KEY) {
      providers.push(PROVIDER_NAMES.GEMINI);
    }

    if (env.DEEPSEEK_API_KEY) {
      providers.push(PROVIDER_NAMES.DEEPSEEK);
    }
  }

  return providers;
}

// Provider configuration helpers
export interface ProviderConfig {
  name: string;
  model: string;
  apiKey?: string;
  temperature?: number;
  maxTokens?: number;
  streaming?: boolean;
}

export function createProviderConfig(providerName: string, options: Partial<ProviderConfig> = {}): LLMConfig {
  const defaultModel = getDefaultModelForProvider(providerName);

  return {
    provider: providerName,
    model: options.model || defaultModel || 'default',
    apiKey: options.apiKey,
    temperature: options.temperature ?? 0.7,
    maxTokens: options.maxTokens ?? 4096,
  };
}

// Error types
export class ProviderError extends Error {
  constructor(
    message: string,
    public provider: string,
    public code?: string,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

export class ProviderNotFoundError extends ProviderError {
  constructor(provider: string) {
    super(`Provider '${provider}' not found`, provider, 'PROVIDER_NOT_FOUND');
    this.name = 'ProviderNotFoundError';
  }
}

export class ProviderApiKeyError extends ProviderError {
  constructor(provider: string) {
    super(`API key required for provider '${provider}'`, provider, 'API_KEY_REQUIRED');
    this.name = 'ProviderApiKeyError';
  }
}

export class ProviderRateLimitError extends ProviderError {
  constructor(provider: string, retryAfter?: number) {
    super(
      `Rate limit exceeded for provider '${provider}'${retryAfter ? `. Retry after ${retryAfter}s` : ''}`,
      provider,
      'RATE_LIMITED',
    );
    this.name = 'ProviderRateLimitError';
  }
}

// Provider status types
export interface ProviderStatus {
  name: string;
  available: boolean;
  hasApiKey: boolean;
  lastError?: string;
  models: string[];
  supportsStreaming: boolean;
}

export async function getProviderStatus(): Promise<ProviderStatus[]> {
  try {
    const manager = await createLLMManager();
    const providers = manager.getAllProviders();
    const availableProviders = getAvailableProviders();

    return providers.map((provider) => ({
      name: provider.name.toLowerCase(),
      available: availableProviders.includes(provider.name.toLowerCase()),
      hasApiKey: availableProviders.includes(provider.name.toLowerCase()),
      models: provider.models,
      supportsStreaming: provider.supportsStreaming,
    }));
  } catch (error) {
    console.error('Failed to get provider status:', error);
    return [];
  }
}
