import { subscriptionStore, hasAIModel, type PlanType } from '~/lib/stores/subscription';
import type { ModelInfo } from '~/lib/modules/llm/types';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('ModelAccessControl');

// Model tier mappings based on provider and model capabilities
const MODEL_TIERS: Record<string, keyof typeof import('~/lib/stores/subscription').PLAN_FEATURES.free.aiModels> = {
  // Basic models (free tier) - Google and DeepSeek
  'gemini-1.5-flash-latest': 'basic',
  'gemini-1.5-flash-002': 'basic',
  'gemini-1.5-flash-8b-latest': 'basic',
  'gemini-2.0-flash': 'basic',
  'deepseek-chat': 'basic',
  'deepseek-coder': 'basic',

  // Advanced models (pro tier) - Advanced Google models
  'gemini-2.5-pro': 'advanced',
  'gemini-2.5-flash': 'advanced',
  'gemini-2.5-flash-preview-05-20': 'basic',
  'gemini-2.0-pro': 'advanced',
  'gemini-1.5-pro-latest': 'advanced',
  'gemini-1.5-pro-002': 'advanced',
  'gemini-2.0-flash-exp': 'advanced',
  'gemini-exp-1206': 'advanced',
  'learnlm-1.5-pro-experimental': 'advanced',

  // Premium models (pro+ tier) - Anthropic Claude
  'claude-4-opus-latest': 'premium',
  'claude-4-sonnet-latest': 'premium',
  'claude-3-7-sonnet-20250219': 'premium',
  'claude-3-5-sonnet-latest': 'premium',
  'claude-3-5-sonnet-20241022': 'premium',
  'claude-3-5-sonnet-20240620': 'premium',
  'claude-3-5-haiku-latest': 'premium',
  'claude-3-5-haiku-20241022': 'premium',
  'claude-3-opus-20240229': 'premium',
  'claude-3-sonnet-20240229': 'premium',
  'claude-3-haiku-20240307': 'premium',
};

// Provider-based access control
const PROVIDER_TIER_MAPPING: Record<
  string,
  keyof typeof import('~/lib/stores/subscription').PLAN_FEATURES.free.aiModels
> = {
  Google: 'basic', // Most Google models are basic, some are advanced
  DeepSeek: 'basic', // DeepSeek is basic tier
  Anthropic: 'premium', // All Anthropic models are premium
  Ollama: 'basic', // Local models are always available
};

/**
 * Check if a model is accessible based on current subscription
 */
export function isModelAccessible(model: ModelInfo): boolean {
  try {
    const subscription = subscriptionStore.get();

    // Development mode - allow all models
    const isDevelopment =

      // Client-side checks
      (typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1' ||
          window.location.hostname.includes('localhost') ||
          window.location.port === '5173')) || // Vite dev server
      // Server-side checks
      (typeof window === 'undefined' &&
        (process.env.NODE_ENV === 'development' ||
          process.env.VITE_LOG_LEVEL === 'debug' || // Development indicator
          !process.env.CLOUDFLARE_ACCOUNT_ID)); // Not in production

    if (isDevelopment) {
      logger.debug(`Development mode detected for ${model.name}, granting access`);
      return true;
    }

    // Check specific model tier first
    const modelTier = MODEL_TIERS[model.name];

    if (modelTier) {
      const hasAccess = hasAIModel(modelTier);
      logger.debug(`Model ${model.name} (${modelTier}) access: ${hasAccess}`);

      return hasAccess;
    }

    // Fall back to provider-based access control
    const providerTier = PROVIDER_TIER_MAPPING[model.provider];

    if (providerTier) {
      const hasAccess = hasAIModel(providerTier);
      logger.debug(`Provider ${model.provider} (${providerTier}) access: ${hasAccess}`);

      return hasAccess;
    }

    // Default to basic tier if not specified
    logger.warn(`Model ${model.name} from ${model.provider} not categorized, defaulting to basic`);

    return hasAIModel('basic');
  } catch (error) {
    logger.error('Error checking model access:', error);

    // In case of error, default to basic tier
    return hasAIModel('basic');
  }
}

/**
 * Filter models based on subscription access
 */
export function filterAccessibleModels(models: ModelInfo[]): ModelInfo[] {
  const accessibleModels = models.filter(isModelAccessible);

  logger.info(`Filtered ${models.length} models to ${accessibleModels.length} accessible models`);

  return accessibleModels;
}

/**
 * Get upgrade message for blocked models
 */
export function getUpgradeMessage(model: ModelInfo): string {
  const modelTier = MODEL_TIERS[model.name];
  const providerTier = PROVIDER_TIER_MAPPING[model.provider];
  const tier = modelTier || providerTier || 'basic';

  switch (tier) {
    case 'advanced':
      return 'Upgrade to Pro to access advanced Google models';
    case 'premium':
      return 'Upgrade to Pro to access Anthropic Claude models';
    case 'customModels':
      return 'Upgrade to Enterprise to access custom models';
    default:
      return 'Upgrade to access this model';
  }
}

/**
 * Check if a provider is accessible based on subscription
 */
export function isProviderAccessible(providerName: string): boolean {
  const providerTier = PROVIDER_TIER_MAPPING[providerName];

  if (!providerTier) {
    return true; // Unknown providers are allowed
  }

  return hasAIModel(providerTier);
}

/**
 * Get the appropriate tier for a model
 */
export function getModelTier(
  model: ModelInfo,
): keyof typeof import('~/lib/stores/subscription').PLAN_FEATURES.free.aiModels {
  return MODEL_TIERS[model.name] || PROVIDER_TIER_MAPPING[model.provider] || 'basic';
}
