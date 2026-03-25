import { LLMProvider, LLMConfig } from './interfaces';
import { providerRegistry, ProviderRegistry } from './registry';
import { Orchestrator } from './orchestrator';
import { logDebug, logInfo, logError, logWarn } from '~/lib/services/logService';

export class LLMManager {
  private static instance: LLMManager;
  private registry: ProviderRegistry;
  private orchestrator: Orchestrator;
  private performanceMetrics: Record<string, { totalTime: number; callCount: number }>;
  private initialized: boolean = false;

  private constructor() {
    logDebug('LLMManager constructor called');
    this.registry = providerRegistry;
    this.orchestrator = new Orchestrator();
    this.performanceMetrics = {};

    // Initialize performance metrics for all providers
    this.registry.getProviderNames().forEach((name) => {
      this.performanceMetrics[name] = { totalTime: 0, callCount: 0 };
    });

    logInfo('Enhanced LLMManager initialized with provider registry', {
      providerCount: this.registry.getProviderNames().length,
      providers: this.registry.getProviderNames(),
      healthyProviders: this.registry.getHealthyProviders(),
    });
  }

  static async getInstance(): Promise<LLMManager> {
    if (!LLMManager.instance) {
      LLMManager.instance = new LLMManager();
      await LLMManager.instance.initialize();
    }

    return LLMManager.instance;
  }

  private async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      await this.orchestrator.init();
      this.initialized = true;
      logInfo('LLMManager initialization complete');
    } catch (error) {
      logError('Failed to initialize LLMManager', { error });
      throw error;
    }
  }

  getProvider(name: string): LLMProvider | undefined {
    return this.registry.getProvider(name.toLowerCase());
  }

  getAllProviders(): LLMProvider[] {
    return this.registry.getAllProviders();
  }

  getProviderNames(): string[] {
    return this.registry.getProviderNames();
  }

  getHealthyProviders(): string[] {
    return this.registry.getHealthyProviders();
  }

  getBestProvider(requirements?: {
    needsCodeGeneration?: boolean;
    needsImageAnalysis?: boolean;
    needsJsonMode?: boolean;
    needsFunctionCalling?: boolean;
    prioritizeSpeed?: boolean;
    prioritizeQuality?: boolean;
    maxCost?: number;
  }): string | null {
    return this.registry.getBestProvider(requirements);
  }

  getProviderHealthStatus() {
    return this.registry.getAllHealthStatus();
  }

  getProviderStats() {
    return this.registry.getProviderStats();
  }

  async generateResponse(
    config: LLMConfig,
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    options?: {
      stream?: boolean;
      onStream?: (chunk: string) => void;
      signal?: AbortSignal;
      useIntelligentRouting?: boolean;
    },
  ): Promise<string> {
    let providerName = config.provider;
    let model = config.model;

    // Use intelligent routing if enabled
    if (options?.useIntelligentRouting) {
      const requirements = this.analyzeRequirements(messages);
      const bestProvider = this.getBestProvider(requirements);

      if (bestProvider) {
        providerName = bestProvider;

        const providerConfig = this.registry.getProviderConfig(bestProvider);
        model = providerConfig?.model || model;

        logInfo('Intelligent routing selected provider', {
          originalProvider: config.provider,
          selectedProvider: bestProvider,
          requirements,
        });
      }
    }

    const startTime = Date.now();
    const providerConfig = this.registry.getProviderConfig(providerName);
    const maxRetries = providerConfig?.maxRetries || 3;
    const timeout = providerConfig?.timeout || 30000;

    // Get fallback chain
    const fallbackChain = this.registry.getFallbackChain(providerName);

    const executeWithProvider = async (
      currentProviderName: string,
      retriesLeft: number,
      backoff: number = 1000,
    ): Promise<string> => {
      const provider = this.getProvider(currentProviderName);

      if (!provider) {
        throw new Error(`Provider ${currentProviderName} not found`);
      }

      // Check if provider is available
      if (!this.registry.isProviderAvailable(currentProviderName)) {
        throw new Error(`Provider ${currentProviderName} is not available`);
      }

      logDebug('Executing LLM request', {
        provider: currentProviderName,
        model,
        retriesLeft,
        timeout,
      });

      try {
        const apiKey = globalThis.process?.env?.[`${currentProviderName.toUpperCase()}_API_KEY`] || '';

        // Create timeout controller
        const timeoutController = new AbortController();
        const timeoutId = setTimeout(() => timeoutController.abort(), timeout);

        // Combine user signal with timeout signal
        const combinedSignal = options?.signal
          ? AbortSignal.any([options.signal, timeoutController.signal])
          : timeoutController.signal;

        const response = await provider.generateResponse({
          messages,
          model,
          apiKey,
          stream: options?.stream,
          onStream: options?.onStream,
          signal: combinedSignal,
        });

        clearTimeout(timeoutId);

        const endTime = Date.now();
        const duration = endTime - startTime;

        // Update metrics
        this.updatePerformanceMetrics(currentProviderName, duration);
        this.registry.updateProviderMetrics(currentProviderName, duration, true);

        logInfo('LLM call completed successfully', {
          provider: currentProviderName,
          model,
          duration,
        });

        return response;
      } catch (error) {
        const duration = Date.now() - startTime;
        this.registry.updateProviderMetrics(currentProviderName, duration, false);

        logError('LLM provider error', {
          provider: currentProviderName,
          retriesLeft,
          error,
        });

        if (retriesLeft > 0) {
          logDebug('Retrying LLM call', {
            provider: currentProviderName,
            retriesLeft,
            backoff,
          });
          await new Promise((resolve) => setTimeout(resolve, backoff));

          return executeWithProvider(currentProviderName, retriesLeft - 1, backoff * 2);
        } else {
          throw error;
        }
      }
    };

    // Try primary provider first
    try {
      return await executeWithProvider(providerName, maxRetries);
    } catch (primaryError) {
      logWarn('Primary provider failed, attempting fallback', {
        primaryProvider: providerName,
        fallbackChain,
        error: primaryError,
      });

      // Try fallback providers
      for (const fallbackProvider of fallbackChain) {
        try {
          const fallbackConfig = this.registry.getProviderConfig(fallbackProvider);
          const fallbackModel = fallbackConfig?.model || model;

          logInfo('Attempting fallback provider', {
            provider: fallbackProvider,
            model: fallbackModel,
          });

          return await executeWithProvider(fallbackProvider, fallbackConfig?.maxRetries || 2);
        } catch (fallbackError) {
          logWarn('Fallback provider failed', {
            provider: fallbackProvider,
            error: fallbackError,
          });
          continue;
        }
      }

      // If all fallbacks failed, throw the original error
      throw new Error(
        `All providers failed. Primary error: ${primaryError instanceof Error ? primaryError.message : 'Unknown error'}`,
      );
    }
  }

  private analyzeRequirements(messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>): {
    needsCodeGeneration?: boolean;
    needsImageAnalysis?: boolean;
    needsJsonMode?: boolean;
    needsFunctionCalling?: boolean;
    prioritizeSpeed?: boolean;
    prioritizeQuality?: boolean;
  } {
    const lastMessage = messages[messages.length - 1]?.content.toLowerCase() || '';
    const allMessages = messages.map((m) => m.content.toLowerCase()).join(' ');

    return {
      needsCodeGeneration: /\b(code|program|function|class|debug|refactor|implement)\b/.test(allMessages),
      needsImageAnalysis: /\b(image|photo|picture|analyze|describe|visual)\b/.test(allMessages),
      needsJsonMode: /\b(json|format|structure|parse|api)\b/.test(allMessages),
      needsFunctionCalling: /\b(function|call|tool|api|execute)\b/.test(allMessages),
      prioritizeSpeed: /\b(quick|fast|urgent|immediate)\b/.test(lastMessage),
      prioritizeQuality: /\b(detailed|thorough|comprehensive|analysis|review)\b/.test(lastMessage),
    };
  }

  isProviderAvailable(providerName: string, apiKey?: string): boolean {
    return this.registry.isProviderAvailable(providerName);
  }

  getDefaultConfig(): LLMConfig {
    // Get the best available provider
    const bestProvider = this.getBestProvider();
    const providerConfig = bestProvider ? this.registry.getProviderConfig(bestProvider) : null;

    return {
      provider: bestProvider || 'anthropic',
      model: providerConfig?.model || 'claude-3-5-sonnet-20241022',
      temperature: 0.7,
      maxTokens: 4096,
    };
  }

  getAvailableModels(providerName: string): string[] {
    const provider = this.getProvider(providerName);
    return provider ? provider.models : [];
  }

  // New methods for enhanced functionality
  async switchProvider(newProvider: string, model?: string): Promise<LLMConfig> {
    if (!this.registry.isProviderAvailable(newProvider)) {
      throw new Error(`Provider ${newProvider} is not available`);
    }

    const providerConfig = this.registry.getProviderConfig(newProvider);
    const selectedModel = model || providerConfig?.model || 'default';

    logInfo('Switching to provider', {
      provider: newProvider,
      model: selectedModel,
    });

    return {
      provider: newProvider,
      model: selectedModel,
      temperature: 0.7,
      maxTokens: 4096,
    };
  }

  async testProvider(providerName: string): Promise<{ success: boolean; responseTime: number; error?: string }> {
    const startTime = Date.now();

    try {
      const provider = this.getProvider(providerName);

      if (!provider) {
        throw new Error(`Provider ${providerName} not found`);
      }

      const apiKey = globalThis.process?.env?.[`${providerName.toUpperCase()}_API_KEY`] || '';

      await provider.generateResponse({
        messages: [{ role: 'user', content: 'Hello, this is a test message.' }],
        model: this.registry.getProviderConfig(providerName)?.model || 'default',
        apiKey,
      });

      const responseTime = Date.now() - startTime;

      return { success: true, responseTime };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      return {
        success: false,
        responseTime,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private updatePerformanceMetrics(providerName: string, duration: number): void {
    const metrics = this.performanceMetrics[providerName.toLowerCase()];

    if (metrics) {
      metrics.totalTime += duration;
      metrics.callCount++;
      logDebug('Performance metrics updated', {
        provider: providerName,
        duration,
        totalCalls: metrics.callCount,
        averageDuration: metrics.totalTime / metrics.callCount,
      });
    }
  }

  getPerformanceMetrics(): Record<string, { totalTime: number; callCount: number }> {
    return this.performanceMetrics;
  }

  // Cleanup method
  dispose(): void {
    this.registry.dispose();
    logInfo('LLMManager disposed');
  }
}
