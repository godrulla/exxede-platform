import { atom } from 'nanostores';

// Subscription Store for Exxede.diy
export type PlanType = 'free' | 'pro' | 'enterprise';

export interface AIModelLimits {
  'claude-3-sonnet': boolean;
  'claude-3-haiku': boolean;
  'gpt-4': boolean;
  'gpt-4-turbo': boolean;
  'gpt-3.5-turbo': boolean;
  'gemini-pro': boolean;
  'gemini-pro-vision': boolean;
  'mistral-large': boolean;
  'mistral-medium': boolean;
  'mixtral-8x7b': boolean;
  'deepseek-coder': boolean;
  codellama: boolean;
  'llama-2': boolean;
  'local-models': boolean;
  'custom-endpoints': boolean;
}

export interface PlanFeatures {
  aiModels: AIModelLimits;
  monthlyTokens: number;
  concurrentProjects: number;
  storageGB: number;
  collaborators: number;
  privateProjects: boolean;
  prioritySupport: boolean;
  advancedFeatures: boolean;
  customBranding: boolean;
  apiAccess: boolean;
  ssoIntegration: boolean;
  auditLogs: boolean;
}

export const PLAN_FEATURES: Record<PlanType, PlanFeatures> = {
  free: {
    aiModels: {
      'claude-3-sonnet': false,
      'claude-3-haiku': true,
      'gpt-4': false,
      'gpt-4-turbo': false,
      'gpt-3.5-turbo': true,
      'gemini-pro': true,
      'gemini-pro-vision': false,
      'mistral-large': false,
      'mistral-medium': true,
      'mixtral-8x7b': true,
      'deepseek-coder': true,
      codellama: true,
      'llama-2': true,
      'local-models': true,
      'custom-endpoints': false,
    },
    monthlyTokens: 50000,
    concurrentProjects: 3,
    storageGB: 1,
    collaborators: 0,
    privateProjects: false,
    prioritySupport: false,
    advancedFeatures: false,
    customBranding: false,
    apiAccess: false,
    ssoIntegration: false,
    auditLogs: false,
  },
  pro: {
    aiModels: {
      'claude-3-sonnet': true,
      'claude-3-haiku': true,
      'gpt-4': true,
      'gpt-4-turbo': true,
      'gpt-3.5-turbo': true,
      'gemini-pro': true,
      'gemini-pro-vision': true,
      'mistral-large': true,
      'mistral-medium': true,
      'mixtral-8x7b': true,
      'deepseek-coder': true,
      codellama: true,
      'llama-2': true,
      'local-models': true,
      'custom-endpoints': true,
    },
    monthlyTokens: 500000,
    concurrentProjects: 10,
    storageGB: 10,
    collaborators: 5,
    privateProjects: true,
    prioritySupport: true,
    advancedFeatures: true,
    customBranding: false,
    apiAccess: true,
    ssoIntegration: false,
    auditLogs: true,
  },
  enterprise: {
    aiModels: {
      'claude-3-sonnet': true,
      'claude-3-haiku': true,
      'gpt-4': true,
      'gpt-4-turbo': true,
      'gpt-3.5-turbo': true,
      'gemini-pro': true,
      'gemini-pro-vision': true,
      'mistral-large': true,
      'mistral-medium': true,
      'mixtral-8x7b': true,
      'deepseek-coder': true,
      codellama: true,
      'llama-2': true,
      'local-models': true,
      'custom-endpoints': true,
    },
    monthlyTokens: -1, // Unlimited
    concurrentProjects: -1, // Unlimited
    storageGB: 100,
    collaborators: -1, // Unlimited
    privateProjects: true,
    prioritySupport: true,
    advancedFeatures: true,
    customBranding: true,
    apiAccess: true,
    ssoIntegration: true,
    auditLogs: true,
  },
};

export interface SubscriptionState {
  plan: PlanType;
  userId?: string;
  customerId?: string;
  subscriptionId?: string;
  status: 'active' | 'inactive' | 'cancelled' | 'past_due' | 'trialing';
  billingPeriod: 'monthly' | 'yearly';
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  cancelAtPeriodEnd: boolean;
  trialEnd?: Date;

  // Usage tracking
  tokensUsed: number;
  tokensLimit: number;
  projectsUsed: number;
  storageUsed: number; // in bytes

  // Features
  features: PlanFeatures;

  // Billing
  amount?: number;
  currency: string;
  lastPayment?: Date;
  nextPayment?: Date;

  // Trial
  isTrialing: boolean;
  trialDaysLeft: number;
}

// Default subscription state (free plan)
const defaultSubscriptionState: SubscriptionState = {
  plan: 'free',
  status: 'active',
  billingPeriod: 'monthly',
  cancelAtPeriodEnd: false,
  tokensUsed: 0,
  tokensLimit: PLAN_FEATURES.free.monthlyTokens,
  projectsUsed: 0,
  storageUsed: 0,
  features: PLAN_FEATURES.free,
  currency: 'USD',
  isTrialing: false,
  trialDaysLeft: 0,
};

// Store atom
export const subscriptionStore = atom<SubscriptionState>(defaultSubscriptionState);

// Actions
export function updateSubscription(updates: Partial<SubscriptionState>): void {
  const state = subscriptionStore.get();
  const newState = { ...state, ...updates };

  // Update features based on plan
  if (updates.plan) {
    newState.features = PLAN_FEATURES[updates.plan];
    newState.tokensLimit = PLAN_FEATURES[updates.plan].monthlyTokens;
  }

  subscriptionStore.set(newState);
}

export function setPlan(plan: PlanType): void {
  updateSubscription({
    plan,
    features: PLAN_FEATURES[plan],
    tokensLimit: PLAN_FEATURES[plan].monthlyTokens,
  });
}

export function updateTokenUsage(tokensUsed: number): void {
  const state = subscriptionStore.get();
  subscriptionStore.set({
    ...state,
    tokensUsed: Math.max(0, tokensUsed),
  });
}

export function addTokenUsage(tokens: number): void {
  const state = subscriptionStore.get();
  updateTokenUsage(state.tokensUsed + tokens);
}

export function updateProjectUsage(projectsUsed: number): void {
  const state = subscriptionStore.get();
  subscriptionStore.set({
    ...state,
    projectsUsed: Math.max(0, projectsUsed),
  });
}

export function updateStorageUsage(storageUsed: number): void {
  const state = subscriptionStore.get();
  subscriptionStore.set({
    ...state,
    storageUsed: Math.max(0, storageUsed),
  });
}

// Feature checks
export function hasAIModel(modelId: string): boolean {
  const state = subscriptionStore.get();
  const modelKey = modelId as keyof AIModelLimits;

  return state.features.aiModels[modelKey] || false;
}

export function canCreateProject(): boolean {
  const state = subscriptionStore.get();
  const limit = state.features.concurrentProjects;

  return limit === -1 || state.projectsUsed < limit;
}

export function canUseTokens(tokens: number): boolean {
  const state = subscriptionStore.get();
  const limit = state.tokensLimit;

  return limit === -1 || state.tokensUsed + tokens <= limit;
}

export function getRemainingTokens(): number {
  const state = subscriptionStore.get();
  const limit = state.tokensLimit;

  return limit === -1 ? Infinity : Math.max(0, limit - state.tokensUsed);
}

export function getRemainingProjects(): number {
  const state = subscriptionStore.get();
  const limit = state.features.concurrentProjects;

  return limit === -1 ? Infinity : Math.max(0, limit - state.projectsUsed);
}

export function getRemainingStorage(): number {
  const state = subscriptionStore.get();
  const limitBytes = state.features.storageGB * 1024 * 1024 * 1024;

  return Math.max(0, limitBytes - state.storageUsed);
}

export function getUsagePercentage(type: 'tokens' | 'projects' | 'storage'): number {
  const state = subscriptionStore.get();

  switch (type) {
    case 'tokens':
      const tokenLimit = state.tokensLimit;
      return tokenLimit === -1 ? 0 : (state.tokensUsed / tokenLimit) * 100;

    case 'projects':
      const projectLimit = state.features.concurrentProjects;
      return projectLimit === -1 ? 0 : (state.projectsUsed / projectLimit) * 100;

    case 'storage':
      const storageLimit = state.features.storageGB * 1024 * 1024 * 1024;
      return (state.storageUsed / storageLimit) * 100;

    default:
      return 0;
  }
}

export function isUsageCritical(type: 'tokens' | 'projects' | 'storage'): boolean {
  return getUsagePercentage(type) >= 90;
}

export function isUsageWarning(type: 'tokens' | 'projects' | 'storage'): boolean {
  return getUsagePercentage(type) >= 75;
}

// Trial management
export function startTrial(daysLeft: number): void {
  const state = subscriptionStore.get();
  const trialEnd = new Date();
  trialEnd.setDate(trialEnd.getDate() + daysLeft);

  subscriptionStore.set({
    ...state,
    isTrialing: true,
    trialDaysLeft: daysLeft,
    trialEnd,
    status: 'trialing',
  });
}

export function updateTrialDays(): void {
  const state = subscriptionStore.get();

  if (!state.isTrialing || !state.trialEnd) {
    return;
  }

  const now = new Date();
  const trialEnd = new Date(state.trialEnd);
  const daysLeft = Math.ceil((trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (daysLeft <= 0) {
    // Trial ended
    subscriptionStore.set({
      ...state,
      isTrialing: false,
      trialDaysLeft: 0,
      status: 'inactive',
      plan: 'free',
      features: PLAN_FEATURES.free,
      tokensLimit: PLAN_FEATURES.free.monthlyTokens,
    });
  } else {
    subscriptionStore.set({
      ...state,
      trialDaysLeft: daysLeft,
    });
  }
}

// Plan comparison
export function getPlanComparison(currentPlan: PlanType, targetPlan: PlanType) {
  const current = PLAN_FEATURES[currentPlan];
  const target = PLAN_FEATURES[targetPlan];

  return {
    tokensIncrease: target.monthlyTokens === -1 ? 'Unlimited' : target.monthlyTokens - current.monthlyTokens,
    projectsIncrease:
      target.concurrentProjects === -1 ? 'Unlimited' : target.concurrentProjects - current.concurrentProjects,
    storageIncrease: target.storageGB - current.storageGB,
    newFeatures: Object.entries(target)
      .filter(([key, value]) => typeof value === 'boolean' && value && !current[key as keyof PlanFeatures])
      .map(([key]) => key),
  };
}

// Initialize subscription
export function initializeSubscription(): void {
  // Load any persisted subscription state
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('exxede_subscription');

      if (saved) {
        const parsed = JSON.parse(saved);
        subscriptionStore.set({
          ...defaultSubscriptionState,
          ...parsed,

          // Ensure dates are properly parsed
          currentPeriodStart: parsed.currentPeriodStart ? new Date(parsed.currentPeriodStart) : undefined,
          currentPeriodEnd: parsed.currentPeriodEnd ? new Date(parsed.currentPeriodEnd) : undefined,
          trialEnd: parsed.trialEnd ? new Date(parsed.trialEnd) : undefined,
          lastPayment: parsed.lastPayment ? new Date(parsed.lastPayment) : undefined,
          nextPayment: parsed.nextPayment ? new Date(parsed.nextPayment) : undefined,
        });

        // Update trial days if trialing
        updateTrialDays();
      }
    } catch (error) {
      console.warn('Failed to load subscription state:', error);
    }
  }
}

// Save subscription state
export function saveSubscriptionState(): void {
  if (typeof window !== 'undefined') {
    try {
      const state = subscriptionStore.get();
      localStorage.setItem('exxede_subscription', JSON.stringify(state));
    } catch (error) {
      console.warn('Failed to save subscription state:', error);
    }
  }
}

// Subscribe to changes to auto-save
if (typeof window !== 'undefined') {
  subscriptionStore.subscribe(saveSubscriptionState);
}
