// Model types for Exxede.diy

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  contextLength: number;
  supportsStreaming: boolean;
  supportsImages: boolean;
  costPer1kTokens?: {
    input: number;
    output: number;
  };
  description?: string;
  maxOutputTokens?: number;
}

export interface ModelProvider {
  id: string;
  name: string;
  displayName: string;
  apiKeyRequired: boolean;
  baseUrl?: string;
  models: ModelInfo[];
  supportsCustomModels?: boolean;
  description?: string;
  website?: string;
  documentation?: string;
}

export interface ModelConfig {
  provider: string;
  model: string;
  apiKey?: string;
  baseUrl?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stream?: boolean;
}

export type ModelCapability =
  | 'text-generation'
  | 'code-generation'
  | 'image-analysis'
  | 'function-calling'
  | 'json-mode'
  | 'streaming';

export interface LocalProvider {
  id: string;
  name: string;
  baseUrl: string;
  models: string[];
  enabled: boolean;
  type: 'ollama' | 'lmstudio' | 'custom';
}

// Legacy types for compatibility with existing components
export interface ProviderInfo {
  name: string;
  models?: string[];
}

export interface IProviderSetting {
  [key: string]: any;
}

export interface IProviderConfig {
  name: string;
  apiKey?: string;
  baseUrl?: string;
}
