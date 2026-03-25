// Features API stub for Exxede.diy

export interface Feature {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: string;
  experimental?: boolean;
}

// Default features
const defaultFeatures: Feature[] = [
  {
    id: 'ai-assistant',
    name: 'AI Assistant',
    description: 'Intelligent code assistance and generation',
    enabled: true,
    category: 'ai',
  },
  {
    id: 'git-integration',
    name: 'Git Integration',
    description: 'Version control integration',
    enabled: true,
    category: 'development',
  },
  {
    id: 'live-preview',
    name: 'Live Preview',
    description: 'Real-time preview of changes',
    enabled: true,
    category: 'development',
  },
  {
    id: 'collaborative-editing',
    name: 'Collaborative Editing',
    description: 'Real-time collaborative code editing',
    enabled: false,
    category: 'collaboration',
    experimental: true,
  },
];

// Get all available features
export function getAvailableFeatures(): Feature[] {
  return [...defaultFeatures];
}

// Get enabled features only
export function getEnabledFeatures(): Feature[] {
  return defaultFeatures.filter((feature) => feature.enabled);
}

// Check if a feature is enabled
export function isFeatureEnabled(featureId: string): boolean {
  const feature = defaultFeatures.find((f) => f.id === featureId);
  return feature?.enabled || false;
}

// Toggle a feature
export function toggleFeature(featureId: string): boolean {
  const feature = defaultFeatures.find((f) => f.id === featureId);
  if (feature) {
    feature.enabled = !feature.enabled;
    return feature.enabled;
  }
  return false;
}

// Get feature by ID
export function getFeature(featureId: string): Feature | undefined {
  return defaultFeatures.find((f) => f.id === featureId);
}

// Get feature flags (alias for getAvailableFeatures)
export function getFeatureFlags(): Feature[] {
  return getAvailableFeatures();
}

// Mark feature as viewed
export function markFeatureViewed(featureId: string): void {
  console.log('Feature viewed:', featureId);
}