import { BaseLLMProvider, LLMProvider, LLMConfig } from './interfaces';
import { AnthropicProvider } from './anthropic';
import { OpenAIProvider } from './openai';
import { GroqProvider } from './groq';
import { GeminiProvider } from './gemini';
import { DeepSeekProvider } from './deepseek';
import { logDebug, logInfo, logError, logWarn } from '~/lib/services/logService';

export interface ProviderHealthStatus {
  provider: string;
  healthy: boolean;
  lastCheck: Date;
  errorCount: number;
  avgResponseTime: number;
  lastError?: string;
  consecutiveErrors: number;
}

export interface ProviderCapabilities {
  maxContextLength: number;
  supportsCodeGeneration: boolean;
  supportsImageAnalysis: boolean;
  supportsJsonMode: boolean;
  supportsFunctionCalling: boolean;
  costPerToken: number;
  speedRating: number; // 1-10
  qualityRating: number; // 1-10
}

export interface EnhancedProviderConfig extends LLMConfig {
  priority: number;
  fallbackChain: string[];
  maxRetries: number;
  timeout: number;
  capabilities: ProviderCapabilities;
}

export class ProviderRegistry {
  private static instance: ProviderRegistry;
  private providers: Map<string, LLMProvider> = new Map();
  private healthStatus: Map<string, ProviderHealthStatus> = new Map();
  private providerConfigs: Map<string, EnhancedProviderConfig> = new Map();
  private healthCheckInterval: NodeJS.Timeout | null = null;

  private constructor() {
    this.initializeProviders();
    this.initializeHealthMonitoring();
  }

  static getInstance(): ProviderRegistry {
    if (!ProviderRegistry.instance) {
      ProviderRegistry.instance = new ProviderRegistry();
    }

    return ProviderRegistry.instance;
  }

  private initializeProviders(): void {
    // Register providers with enhanced configurations
    this.registerProvider('anthropic', new AnthropicProvider(), {
      provider: 'anthropic',
      model: 'claude-3-5-sonnet-20241022',
      priority: 1,
      fallbackChain: ['deepseek', 'groq'],
      maxRetries: 3,
      timeout: 30000,
      capabilities: {
        maxContextLength: 200000,
        supportsCodeGeneration: true,
        supportsImageAnalysis: true,
        supportsJsonMode: true,
        supportsFunctionCalling: true,
        costPerToken: 0.003,
        speedRating: 7,
        qualityRating: 10,
      },
    });

    this.registerProvider('openai', new OpenAIProvider(), {
      provider: 'openai',
      model: 'gpt-4',
      priority: 2,
      fallbackChain: ['anthropic', 'deepseek'],
      maxRetries: 3,
      timeout: 30000,
      capabilities: {
        maxContextLength: 128000,
        supportsCodeGeneration: true,
        supportsImageAnalysis: true,
        supportsJsonMode: true,
        supportsFunctionCalling: true,
        costPerToken: 0.03,
        speedRating: 6,
        qualityRating: 9,
      },
    });

    this.registerProvider('deepseek', new DeepSeekProvider(), {
      provider: 'deepseek',
      model: 'deepseek-chat',
      priority: 3,
      fallbackChain: ['groq', 'anthropic'],
      maxRetries: 2,
      timeout: 25000,
      capabilities: {
        maxContextLength: 64000,
        supportsCodeGeneration: true,
        supportsImageAnalysis: false,
        supportsJsonMode: true,
        supportsFunctionCalling: false,
        costPerToken: 0.0002,
        speedRating: 8,
        qualityRating: 8,
      },
    });

    this.registerProvider('groq', new GroqProvider(), {
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      priority: 4,
      fallbackChain: ['deepseek', 'anthropic'],
      maxRetries: 2,
      timeout: 15000,
      capabilities: {
        maxContextLength: 32000,
        supportsCodeGeneration: true,
        supportsImageAnalysis: false,
        supportsJsonMode: true,
        supportsFunctionCalling: false,
        costPerToken: 0.0001,
        speedRating: 10,
        qualityRating: 7,
      },
    });

    this.registerProvider('gemini', new GeminiProvider(), {
      provider: 'gemini',
      model: 'gemini-2.0-flash-exp',
      priority: 5,
      fallbackChain: ['anthropic', 'deepseek'],
      maxRetries: 2,
      timeout: 20000,
      capabilities: {
        maxContextLength: 2000000,
        supportsCodeGeneration: true,
        supportsImageAnalysis: true,
        supportsJsonMode: true,
        supportsFunctionCalling: true,
        costPerToken: 0.0001,
        speedRating: 9,
        qualityRating: 8,
      },
    });

    logInfo('Provider registry initialized', {
      providerCount: this.providers.size,
      providers: Array.from(this.providers.keys()),
    });
  }

  private registerProvider(name: string, provider: LLMProvider, config: EnhancedProviderConfig): void {
    this.providers.set(name, provider);
    this.providerConfigs.set(name, config);

    // Initialize health status
    this.healthStatus.set(name, {
      provider: name,
      healthy: true,
      lastCheck: new Date(),
      errorCount: 0,
      avgResponseTime: 0,
      consecutiveErrors: 0,
    });
  }

  private initializeHealthMonitoring(): void {
    // Health check every 5 minutes
    this.healthCheckInterval = setInterval(
      () => {
        this.performHealthChecks();
      },
      5 * 60 * 1000,
    );
  }

  private async performHealthChecks(): Promise<void> {
    for (const [name, provider] of this.providers) {
      await this.checkProviderHealth(name, provider);
    }
  }

  private async checkProviderHealth(name: string, provider: LLMProvider): Promise<void> {
    const status = this.healthStatus.get(name);

    if (!status) {
      return;
    }

    try {
      const apiKey = this.getApiKey(name);

      if (!apiKey && provider.apiKeyRequired) {
        status.healthy = false;
        status.lastError = 'API key not available';

        return;
      }

      const startTime = Date.now();

      // Simple health check with minimal prompt
      await provider.generateResponse({
        messages: [{ role: 'user', content: 'Hello' }],
        model: this.providerConfigs.get(name)?.model || 'default',
        apiKey,
      });

      const responseTime = Date.now() - startTime;

      // Update health status
      status.healthy = true;
      status.lastCheck = new Date();
      status.avgResponseTime = (status.avgResponseTime + responseTime) / 2;
      status.consecutiveErrors = 0;
      status.lastError = undefined;

      logDebug(`Health check passed for ${name}`, { responseTime });
    } catch (error) {
      status.healthy = false;
      status.lastCheck = new Date();
      status.errorCount++;
      status.consecutiveErrors++;
      status.lastError = error instanceof Error ? error.message : 'Unknown error';

      logWarn(`Health check failed for ${name}`, { error: status.lastError });
    }
  }

  private getApiKey(providerName: string): string | undefined {
    const envKey = `${providerName.toUpperCase()}_API_KEY`;
    return globalThis.process?.env?.[envKey];
  }

  getProvider(name: string): LLMProvider | undefined {
    return this.providers.get(name);
  }

  getAllProviders(): LLMProvider[] {
    return Array.from(this.providers.values());
  }

  getProviderNames(): string[] {
    return Array.from(this.providers.keys());
  }

  getProviderConfig(name: string): EnhancedProviderConfig | undefined {
    return this.providerConfigs.get(name);
  }

  getHealthStatus(name: string): ProviderHealthStatus | undefined {
    return this.healthStatus.get(name);
  }

  getAllHealthStatus(): ProviderHealthStatus[] {
    return Array.from(this.healthStatus.values());
  }

  getHealthyProviders(): string[] {
    return Array.from(this.healthStatus.entries())
      .filter(([_, status]) => status.healthy)
      .map(([name]) => name);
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
    const healthyProviders = this.getHealthyProviders();

    if (healthyProviders.length === 0) {
      return null;
    }

    let candidates = healthyProviders.map((name) => ({
      name,
      config: this.providerConfigs.get(name)!,
      score: 0,
    }));

    // Filter by requirements
    if (requirements) {
      candidates = candidates.filter(({ config }) => {
        const caps = config.capabilities;

        if (requirements.needsCodeGeneration && !caps.supportsCodeGeneration) {
          return false;
        }

        if (requirements.needsImageAnalysis && !caps.supportsImageAnalysis) {
          return false;
        }

        if (requirements.needsJsonMode && !caps.supportsJsonMode) {
          return false;
        }

        if (requirements.needsFunctionCalling && !caps.supportsFunctionCalling) {
          return false;
        }

        if (requirements.maxCost && caps.costPerToken > requirements.maxCost) {
          return false;
        }

        return true;
      });
    }

    if (candidates.length === 0) {
      return null;
    }

    // Score candidates
    candidates.forEach((candidate) => {
      const { config } = candidate;
      const caps = config.capabilities;

      // Base score from priority (lower priority = higher score)
      candidate.score = 10 - config.priority;

      // Adjust for specific requirements
      if (requirements?.prioritizeSpeed) {
        candidate.score += caps.speedRating * 2;
      }

      if (requirements?.prioritizeQuality) {
        candidate.score += caps.qualityRating * 2;
      }

      // Factor in cost efficiency
      candidate.score += (1 / caps.costPerToken) * 10;

      // Factor in health
      const health = this.healthStatus.get(candidate.name);

      if (health) {
        candidate.score += health.consecutiveErrors > 0 ? -5 : 5;
        candidate.score += health.avgResponseTime > 10000 ? -3 : 3;
      }
    });

    // Sort by score and return best
    candidates.sort((a, b) => b.score - a.score);

    return candidates[0].name;
  }

  getFallbackChain(primaryProvider: string): string[] {
    const config = this.providerConfigs.get(primaryProvider);

    if (!config) {
      return [];
    }

    const healthyProviders = this.getHealthyProviders();

    return config.fallbackChain.filter((provider) => healthyProviders.includes(provider));
  }

  isProviderAvailable(name: string): boolean {
    const provider = this.providers.get(name);

    if (!provider) {
      return false;
    }

    const status = this.healthStatus.get(name);

    if (!status?.healthy) {
      return false;
    }

    if (provider.apiKeyRequired) {
      const apiKey = this.getApiKey(name);
      return !!apiKey;
    }

    return true;
  }

  getProviderStats(): Record<
    string,
    {
      totalCalls: number;
      successfulCalls: number;
      failedCalls: number;
      avgResponseTime: number;
      uptime: number;
    }
  > {
    const stats: Record<string, any> = {};

    for (const [name, status] of this.healthStatus) {
      const successRate = status.errorCount > 0 ? (1 - status.consecutiveErrors / status.errorCount) * 100 : 100;

      stats[name] = {
        totalCalls: status.errorCount + (status.consecutiveErrors > 0 ? 0 : 1),
        successfulCalls: Math.max(0, status.errorCount - status.consecutiveErrors),
        failedCalls: status.errorCount,
        avgResponseTime: status.avgResponseTime,
        uptime: successRate,
      };
    }

    return stats;
  }

  updateProviderMetrics(providerName: string, responseTime: number, success: boolean): void {
    const status = this.healthStatus.get(providerName);

    if (!status) {
      return;
    }

    if (success) {
      status.consecutiveErrors = 0;
      status.avgResponseTime = (status.avgResponseTime + responseTime) / 2;
    } else {
      status.errorCount++;
      status.consecutiveErrors++;
      status.healthy = status.consecutiveErrors < 3; // Mark unhealthy after 3 consecutive errors
    }

    status.lastCheck = new Date();
  }

  dispose(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }
}

// Export singleton instance
export const providerRegistry = ProviderRegistry.getInstance();
