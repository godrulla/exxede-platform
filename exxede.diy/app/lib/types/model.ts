// AI Model Types for Exxede.diy

export interface AIModel {
  id: string;
  name: string;
  provider: string;
  description: string;
  contextLength: number;
  maxTokens: number;
  supportsStreaming: boolean;
  supportsImages: boolean;
  supportsFunctions: boolean;
  pricing?: {
    input: number; // per 1K tokens
    output: number; // per 1K tokens
    currency: string;
  };
  capabilities: {
    textGeneration: boolean;
    codeGeneration: boolean;
    imageAnalysis: boolean;
    functionCalling: boolean;
    multiModal: boolean;
  };
  limitations?: string[];
  tags: string[];
  category: 'gpt' | 'claude' | 'gemini' | 'mistral' | 'local' | 'custom';
  status: 'active' | 'deprecated' | 'beta' | 'experimental';
  releaseDate?: Date;
  lastUpdated: Date;
}

export interface ModelProvider {
  id: string;
  name: string;
  description: string;
  website: string;
  apiEndpoint: string;
  requiresApiKey: boolean;
  authType: 'apikey' | 'bearer' | 'oauth' | 'none';
  rateLimits: {
    requestsPerMinute: number;
    tokensPerMinute: number;
    dailyLimit?: number;
  };
  models: string[]; // Model IDs available from this provider
  status: 'active' | 'maintenance' | 'deprecated';
  documentation: string;
  supportedFeatures: {
    streaming: boolean;
    functions: boolean;
    images: boolean;
    embeddings: boolean;
    fineTuning: boolean;
  };
}

export interface ModelConfiguration {
  modelId: string;
  providerId: string;
  parameters: {
    temperature: number;
    maxTokens: number;
    topP?: number;
    topK?: number;
    frequencyPenalty?: number;
    presencePenalty?: number;
    stop?: string[];
  };
  systemPrompt?: string;
  customInstructions?: string;
  safetySettings?: {
    filterLevel: 'none' | 'low' | 'medium' | 'high';
    categories: string[];
  };
}

export interface ModelUsage {
  modelId: string;
  providerId: string;
  timestamp: Date;
  tokensUsed: {
    input: number;
    output: number;
    total: number;
  };
  cost?: {
    amount: number;
    currency: string;
  };
  latency: number; // in milliseconds
  success: boolean;
  errorCode?: string;
  errorMessage?: string;
}

export interface ModelPerformance {
  modelId: string;
  averageLatency: number;
  successRate: number;
  totalRequests: number;
  errorCount: number;
  lastError?: {
    message: string;
    timestamp: Date;
    code?: string;
  };
  tokensPerSecond: number;
  costPerRequest: number;
  qualityScore?: number; // User-rated quality 1-5
  uptime: number; // Percentage
}

export interface ModelComparison {
  models: string[];
  criteria: {
    speed: number; // 1-5 rating
    quality: number; // 1-5 rating
    cost: number; // 1-5 rating (5 = cheapest)
    features: number; // 1-5 rating
  };
  recommendation?: string;
  bestFor: string[];
  limitations: string[];
}

export interface ModelAvailability {
  modelId: string;
  providerId: string;
  available: boolean;
  reason?: string;
  estimatedDowntime?: number;
  lastChecked: Date;
  alternatives?: string[];
}

// Model Categories
export type ModelCategory =
  | 'text-generation'
  | 'code-generation'
  | 'chat-completion'
  | 'image-analysis'
  | 'embeddings'
  | 'fine-tuned'
  | 'multimodal';

// Model Status Types
export type ModelStatus = 'available' | 'unavailable' | 'rate-limited' | 'quota-exceeded' | 'error' | 'maintenance';

// API Response Types
export interface ModelResponse {
  success: boolean;
  data?: {
    content: string;
    tokens: {
      input: number;
      output: number;
      total: number;
    };
    model: string;
    provider: string;
    finishReason: 'stop' | 'length' | 'content_filter' | 'function_call';
    timestamp: Date;
  };
  error?: {
    code: string;
    message: string;
    type: 'rate_limit' | 'quota_exceeded' | 'invalid_request' | 'server_error';
    retryAfter?: number;
  };
}

export interface StreamingResponse {
  chunk: string;
  isComplete: boolean;
  tokens?: number;
  error?: string;
}

// Model Selection Types
export interface ModelSelectionCriteria {
  task: 'coding' | 'writing' | 'analysis' | 'general';
  priority: 'speed' | 'quality' | 'cost' | 'balanced';
  complexity: 'simple' | 'moderate' | 'complex';
  budget?: {
    maxCost: number;
    currency: string;
  };
  requirements?: {
    streaming: boolean;
    functions: boolean;
    images: boolean;
    contextLength: number;
  };
}

export interface ModelRecommendation {
  modelId: string;
  providerId: string;
  score: number;
  reasoning: string[];
  estimatedCost: number;
  estimatedTime: number;
  alternatives: Array<{
    modelId: string;
    providerId: string;
    score: number;
    reason: string;
  }>;
}

// Utility Types
export type ModelIdentifier = `${string}/${string}`; // provider/model format

export interface ModelRegistry {
  models: Map<string, AIModel>;
  providers: Map<string, ModelProvider>;
  configurations: Map<string, ModelConfiguration>;
  usage: ModelUsage[];
  performance: Map<string, ModelPerformance>;
}

// Type Guards
export function isValidModel(model: any): model is AIModel {
  return (
    typeof model === 'object' &&
    typeof model.id === 'string' &&
    typeof model.name === 'string' &&
    typeof model.provider === 'string' &&
    typeof model.contextLength === 'number' &&
    typeof model.capabilities === 'object'
  );
}

export function isValidProvider(provider: any): provider is ModelProvider {
  return (
    typeof provider === 'object' &&
    typeof provider.id === 'string' &&
    typeof provider.name === 'string' &&
    typeof provider.apiEndpoint === 'string' &&
    Array.isArray(provider.models)
  );
}

// Constants
export const DEFAULT_MODEL_PARAMETERS = {
  temperature: 0.7,
  maxTokens: 4000,
  topP: 0.9,
  frequencyPenalty: 0,
  presencePenalty: 0,
} as const;

export const MODEL_CATEGORIES: Record<ModelCategory, string> = {
  'text-generation': 'Text Generation',
  'code-generation': 'Code Generation',
  'chat-completion': 'Chat Completion',
  'image-analysis': 'Image Analysis',
  embeddings: 'Embeddings',
  'fine-tuned': 'Fine-tuned',
  multimodal: 'Multimodal',
} as const;

export const PROVIDER_COLORS: Record<string, string> = {
  openai: '#10a37f',
  anthropic: '#d97941',
  google: '#4285f4',
  mistral: '#ff7000',
  groq: '#f55036',
  local: '#6b7280',
  custom: '#8b5cf6',
} as const;
