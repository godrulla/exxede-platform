// LLM Provider and Config interfaces - created fresh to avoid caching issues
export interface LLMProvider {
  name: string;
  apiKeyRequired: boolean;
  models: string[];
  supportsStreaming: boolean;

  generateResponse(params: {
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
    model: string;
    apiKey?: string;
    stream?: boolean;
    onStream?: (chunk: string) => void;
    signal?: AbortSignal;
  }): Promise<string>;
}

export interface LLMConfig {
  provider: string;
  model: string;
  apiKey?: string;
  temperature?: number;
  maxTokens?: number;
}

// Base provider abstract class
export abstract class BaseLLMProvider implements LLMProvider {
  abstract name: string;
  abstract apiKeyRequired: boolean;
  abstract models: string[];
  abstract supportsStreaming: boolean;

  protected validateApiKey(apiKey?: string): void {
    if (this.apiKeyRequired && !apiKey) {
      throw new Error(`API key required for ${this.name} provider`);
    }
  }

  abstract generateResponse(params: {
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
    model: string;
    apiKey?: string;
    stream?: boolean;
    onStream?: (chunk: string) => void;
    signal?: AbortSignal;
  }): Promise<string>;
}
