// AI Provider Service for Exxede.diy
import { logService, logError, logInfo, logDebug } from './logService';
import type { AppSettings } from '~/lib/stores/settings';

export interface AIProvider {
  id: string;
  name: string;
  description: string;
  models: AIModel[];
  apiKeyRequired: boolean;
  baseUrl?: string;
  enabled: boolean;
  category: 'openai' | 'anthropic' | 'google' | 'mistral' | 'groq' | 'local' | 'custom';
}

export interface AIModel {
  id: string;
  name: string;
  contextLength: number;
  description: string;
  capabilities: {
    textGeneration: boolean;
    codeGeneration: boolean;
    imageAnalysis: boolean;
    functionCalling: boolean;
  };
  pricing?: {
    input: number;
    output: number;
    currency: string;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  tokens?: number;
  model?: string;
  provider?: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  model: string;
  provider: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  stream?: boolean;
}

export interface ChatResponse {
  success: boolean;
  content?: string;
  tokens?: {
    input: number;
    output: number;
    total: number;
  };
  model?: string;
  provider?: string;
  error?: string;
  finishReason?: 'stop' | 'length' | 'content_filter' | 'tool_calls';
}

export const DEFAULT_PROVIDERS: AIProvider[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'GPT models by OpenAI',
    apiKeyRequired: true,
    enabled: true,
    category: 'openai',
    models: [
      {
        id: 'gpt-4',
        name: 'GPT-4',
        contextLength: 8192,
        description: 'Most capable GPT model',
        capabilities: {
          textGeneration: true,
          codeGeneration: true,
          imageAnalysis: false,
          functionCalling: true,
        },
      },
      {
        id: 'gpt-3.5-turbo',
        name: 'GPT-3.5 Turbo',
        contextLength: 4096,
        description: 'Fast and efficient GPT model',
        capabilities: {
          textGeneration: true,
          codeGeneration: true,
          imageAnalysis: false,
          functionCalling: true,
        },
      },
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    description: 'Claude models by Anthropic',
    apiKeyRequired: true,
    enabled: true,
    category: 'anthropic',
    models: [
      {
        id: 'claude-3-sonnet',
        name: 'Claude 3 Sonnet',
        contextLength: 200000,
        description: 'Balanced performance and speed',
        capabilities: {
          textGeneration: true,
          codeGeneration: true,
          imageAnalysis: true,
          functionCalling: true,
        },
      },
      {
        id: 'claude-3-haiku',
        name: 'Claude 3 Haiku',
        contextLength: 200000,
        description: 'Fast and lightweight',
        capabilities: {
          textGeneration: true,
          codeGeneration: true,
          imageAnalysis: true,
          functionCalling: false,
        },
      },
    ],
  },
];

export class AIProviderService {
  private static instance: AIProviderService;
  private providers: Map<string, AIProvider> = new Map();
  private activeConnections: Map<string, AbortController> = new Map();

  private constructor() {
    this.initializeProviders();
  }

  static getInstance(): AIProviderService {
    if (!AIProviderService.instance) {
      AIProviderService.instance = new AIProviderService();
    }

    return AIProviderService.instance;
  }

  private initializeProviders(): void {
    DEFAULT_PROVIDERS.forEach((provider) => {
      this.providers.set(provider.id, provider);
    });
    logInfo('AI providers initialized', { count: this.providers.size });
  }

  // Provider management
  getProvider(providerId: string): AIProvider | undefined {
    return this.providers.get(providerId);
  }

  getAllProviders(): AIProvider[] {
    return Array.from(this.providers.values());
  }

  getEnabledProviders(): AIProvider[] {
    return this.getAllProviders().filter((p) => p.enabled);
  }

  addProvider(provider: AIProvider): void {
    this.providers.set(provider.id, provider);
    logInfo('AI provider added', { providerId: provider.id, name: provider.name });
  }

  updateProvider(providerId: string, updates: Partial<AIProvider>): void {
    const provider = this.providers.get(providerId);

    if (provider) {
      this.providers.set(providerId, { ...provider, ...updates });
      logInfo('AI provider updated', { providerId, updates });
    }
  }

  removeProvider(providerId: string): void {
    if (this.providers.delete(providerId)) {
      logInfo('AI provider removed', { providerId });
    }
  }

  enableProvider(providerId: string): void {
    this.updateProvider(providerId, { enabled: true });
  }

  disableProvider(providerId: string): void {
    this.updateProvider(providerId, { enabled: false });
  }

  // Model management
  getModel(providerId: string, modelId: string): AIModel | undefined {
    const provider = this.getProvider(providerId);
    return provider?.models.find((m) => m.id === modelId);
  }

  getModelsForProvider(providerId: string): AIModel[] {
    const provider = this.getProvider(providerId);
    return provider?.models || [];
  }

  getAllModels(): AIModel[] {
    return this.getAllProviders().flatMap((p) => p.models);
  }

  getAvailableModels(): AIModel[] {
    return this.getEnabledProviders().flatMap((p) => p.models);
  }

  // Chat operations
  async sendChatRequest(request: ChatRequest): Promise<ChatResponse> {
    const { provider: providerId, model: modelId } = request;

    try {
      logDebug('Sending chat request', {
        provider: providerId,
        model: modelId,
        messageCount: request.messages.length,
      });

      const provider = this.getProvider(providerId);

      if (!provider) {
        throw new Error(`Provider '${providerId}' not found`);
      }

      if (!provider.enabled) {
        throw new Error(`Provider '${providerId}' is disabled`);
      }

      const model = this.getModel(providerId, modelId);

      if (!model) {
        throw new Error(`Model '${modelId}' not found for provider '${providerId}'`);
      }

      // Create abort controller for this request
      const requestId = `${providerId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const abortController = new AbortController();
      this.activeConnections.set(requestId, abortController);

      // Make API call based on provider
      const response = await this.makeProviderRequest(provider, model, request, abortController.signal);

      // Clean up connection
      this.activeConnections.delete(requestId);

      logInfo('Chat request completed', {
        provider: providerId,
        model: modelId,
        tokens: response.tokens,
        success: response.success,
      });

      return response;
    } catch (error) {
      const errorMsg = `Chat request failed: ${error}`;
      logError(errorMsg, { provider: providerId, model: modelId, error });

      return {
        success: false,
        error: errorMsg,
      };
    }
  }

  private async makeProviderRequest(
    provider: AIProvider,
    model: AIModel,
    request: ChatRequest,
    signal: AbortSignal,
  ): Promise<ChatResponse> {
    /*
     * This is a placeholder implementation
     * In real implementation, this would make actual API calls to each provider
     */

    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    if (signal.aborted) {
      throw new Error('Request aborted');
    }

    // Mock response
    return {
      success: true,
      content: 'This is a mock response from the AI provider service',
      tokens: {
        input: 50,
        output: 25,
        total: 75,
      },
      model: model.id,
      provider: provider.id,
      finishReason: 'stop',
    };
  }

  // Streaming support
  async sendStreamingChatRequest(
    request: ChatRequest,
    onChunk: (chunk: string) => void,
    onComplete: (response: ChatResponse) => void,
    onError: (error: Error) => void,
  ): Promise<void> {
    try {
      const streamRequest = { ...request, stream: true };

      /*
       * This would implement actual streaming for each provider
       * For now, simulate streaming with mock chunks
       */
      const mockResponse = 'This is a mock streaming response that will be sent in chunks.';
      const chunks = mockResponse.split(' ');

      for (let i = 0; i < chunks.length; i++) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        onChunk(chunks[i] + (i < chunks.length - 1 ? ' ' : ''));
      }

      onComplete({
        success: true,
        content: mockResponse,
        tokens: { input: 20, output: 15, total: 35 },
        model: request.model,
        provider: request.provider,
        finishReason: 'stop',
      });
    } catch (error) {
      onError(error as Error);
    }
  }

  // Connection management
  abortRequest(requestId: string): void {
    const controller = this.activeConnections.get(requestId);

    if (controller) {
      controller.abort();
      this.activeConnections.delete(requestId);
      logDebug('Chat request aborted', { requestId });
    }
  }

  abortAllRequests(): void {
    this.activeConnections.forEach((controller, requestId) => {
      controller.abort();
      logDebug('Chat request aborted', { requestId });
    });
    this.activeConnections.clear();
  }

  getActiveRequestCount(): number {
    return this.activeConnections.size;
  }

  // Provider validation
  validateProviderConfig(provider: AIProvider): string[] {
    const errors: string[] = [];

    if (!provider.id) {
      errors.push('Provider ID is required');
    }

    if (!provider.name) {
      errors.push('Provider name is required');
    }

    if (!provider.models || provider.models.length === 0) {
      errors.push('At least one model is required');
    }

    provider.models?.forEach((model, index) => {
      if (!model.id) {
        errors.push(`Model ${index}: ID is required`);
      }

      if (!model.name) {
        errors.push(`Model ${index}: Name is required`);
      }

      if (model.contextLength <= 0) {
        errors.push(`Model ${index}: Context length must be positive`);
      }
    });

    return errors;
  }

  // Settings integration
  updateFromSettings(settings: AppSettings): void {
    const { aiProvider, openaiApiKey, anthropicApiKey } = settings;

    // Update provider configurations based on settings
    if (openaiApiKey) {
      this.updateProvider('openai', { enabled: true });
    }

    if (anthropicApiKey) {
      this.updateProvider('anthropic', { enabled: true });
    }

    logDebug('AI providers updated from settings', {
      activeProvider: aiProvider,
      enabledProviders: this.getEnabledProviders().length,
    });
  }

  // Statistics
  getProviderStats(): {
    totalProviders: number;
    enabledProviders: number;
    totalModels: number;
    activeRequests: number;
  } {
    return {
      totalProviders: this.providers.size,
      enabledProviders: this.getEnabledProviders().length,
      totalModels: this.getAllModels().length,
      activeRequests: this.getActiveRequestCount(),
    };
  }

  // Export/Import
  exportProviders(): string {
    const providers = this.getAllProviders();
    return JSON.stringify(providers, null, 2);
  }

  importProviders(jsonData: string): void {
    try {
      const providers = JSON.parse(jsonData) as AIProvider[];

      providers.forEach((provider) => {
        const errors = this.validateProviderConfig(provider);

        if (errors.length === 0) {
          this.addProvider(provider);
        } else {
          logError('Failed to import provider', { providerId: provider.id, errors });
        }
      });

      logInfo('Providers imported', { count: providers.length });
    } catch (error) {
      logError('Failed to import providers', { error });
    }
  }

  // Initialize service
  initialize(): void {
    logInfo('AIProviderService initialized');
  }
}

// Export singleton instance
export const aiProviderService = AIProviderService.getInstance();
