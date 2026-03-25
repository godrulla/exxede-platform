import { atom } from 'nanostores';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ContrastLevel = 'normal' | 'high' | 'higher';
export type AnimationPreference = 'full' | 'reduced' | 'none';

export interface AccessibilityPreferences {
  prefersReducedMotion: boolean;
  prefersHighContrast: boolean;
  prefersMoreContrast: boolean;
  forceFocusVisible: boolean;
  announceChanges: boolean;
  largeText: boolean;
  underlineLinks: boolean;
  colorBlindFriendly: boolean;
}

export interface ThemeConfig {
  mode: ThemeMode;
  contrast: ContrastLevel;
  animation: AnimationPreference;
  accessibility: AccessibilityPreferences;
  customColors?: {
    primary?: string;
    secondary?: string;
    accent?: string;
    background?: string;
    surface?: string;
    text?: string;
  };
}

export interface ThemeColors {
  // Core Colors
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;

  // Semantic Colors
  background: string;
  foreground: string;
  surface: string;
  surfaceForeground: string;
  muted: string;
  mutedForeground: string;

  // Interactive Colors
  border: string;
  borderFocus: string;
  borderHover: string;
  input: string;
  inputForeground: string;

  // Status Colors
  success: string;
  successForeground: string;
  warning: string;
  warningForeground: string;
  error: string;
  errorForeground: string;
  info: string;
  infoForeground: string;

  // Accessibility Colors
  focusRing: string;
  selection: string;
  selectionForeground: string;

  // Component-specific colors
  chatUserBg: string;
  chatUserText: string;
  chatAiBg: string;
  chatAiText: string;
  codeBackground: string;
  codeText: string;
  terminalBackground: string;
  terminalForeground: string;
}

// Default accessibility preferences
const defaultAccessibilityPreferences: AccessibilityPreferences = {
  prefersReducedMotion: false,
  prefersHighContrast: false,
  prefersMoreContrast: false,
  forceFocusVisible: false,
  announceChanges: true,
  largeText: false,
  underlineLinks: false,
  colorBlindFriendly: false,
};

// Default theme configuration
const defaultThemeConfig: ThemeConfig = {
  mode: 'system',
  contrast: 'normal',
  animation: 'full',
  accessibility: defaultAccessibilityPreferences,
};

// Theme store
export const themeStore = atom<ThemeConfig>(defaultThemeConfig);

// Color contrast calculation utilities
export function getContrastRatio(color1: string, color2: string): number {
  const luminance1 = getLuminance(color1);
  const luminance2 = getLuminance(color2);
  const brighter = Math.max(luminance1, luminance2);
  const darker = Math.min(luminance1, luminance2);

  return (brighter + 0.05) / (darker + 0.05);
}

export function getLuminance(color: string): number {
  const rgb = hexToRgb(color);

  if (!rgb) {
    return 0;
  }

  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((c) => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

export function isWCAGCompliant(foreground: string, background: string, level: 'AA' | 'AAA' = 'AA'): boolean {
  const contrast = getContrastRatio(foreground, background);
  return level === 'AA' ? contrast >= 4.5 : contrast >= 7;
}

// Enhanced color palette with accessibility compliance
export const lightThemeColors: ThemeColors = {
  primary: '#0066cc',
  primaryForeground: '#ffffff',
  secondary: '#6c757d',
  secondaryForeground: '#ffffff',
  accent: '#7c3aed',
  accentForeground: '#ffffff',

  background: '#ffffff',
  foreground: '#1a1a1a',
  surface: '#f8f9fa',
  surfaceForeground: '#1a1a1a',
  muted: '#f1f3f4',
  mutedForeground: '#5f6368',

  border: '#e0e0e0',
  borderFocus: '#0066cc',
  borderHover: '#cccccc',
  input: '#ffffff',
  inputForeground: '#1a1a1a',

  success: '#137d2e',
  successForeground: '#ffffff',
  warning: '#ed6c02',
  warningForeground: '#ffffff',
  error: '#d32f2f',
  errorForeground: '#ffffff',
  info: '#0288d1',
  infoForeground: '#ffffff',

  focusRing: '#0066cc',
  selection: '#b3d9ff',
  selectionForeground: '#1a1a1a',

  chatUserBg: '#0066cc',
  chatUserText: '#ffffff',
  chatAiBg: '#f1f3f4',
  chatAiText: '#1a1a1a',
  codeBackground: '#f8f9fa',
  codeText: '#1a1a1a',
  terminalBackground: '#ffffff',
  terminalForeground: '#1a1a1a',
};

export const darkThemeColors: ThemeColors = {
  primary: '#4d9fff',
  primaryForeground: '#000000',
  secondary: '#8e949e',
  secondaryForeground: '#000000',
  accent: '#a855f7',
  accentForeground: '#000000',

  background: '#0d1117',
  foreground: '#f0f6fc',
  surface: '#161b22',
  surfaceForeground: '#f0f6fc',
  muted: '#21262d',
  mutedForeground: '#8b949e',

  border: '#30363d',
  borderFocus: '#4d9fff',
  borderHover: '#484f58',
  input: '#0d1117',
  inputForeground: '#f0f6fc',

  success: '#3fb950',
  successForeground: '#000000',
  warning: '#d29922',
  warningForeground: '#000000',
  error: '#f85149',
  errorForeground: '#000000',
  info: '#58a6ff',
  infoForeground: '#000000',

  focusRing: '#4d9fff',
  selection: '#264f78',
  selectionForeground: '#f0f6fc',

  chatUserBg: '#4d9fff',
  chatUserText: '#000000',
  chatAiBg: '#21262d',
  chatAiText: '#f0f6fc',
  codeBackground: '#161b22',
  codeText: '#f0f6fc',
  terminalBackground: '#0d1117',
  terminalForeground: '#f0f6fc',
};

// High contrast theme colors
export const highContrastLightColors: ThemeColors = {
  ...lightThemeColors,
  primary: '#0000ff',
  background: '#ffffff',
  foreground: '#000000',
  border: '#000000',
  success: '#008000',
  error: '#ff0000',
  warning: '#ff8c00',
  info: '#0000ff',
};

export const highContrastDarkColors: ThemeColors = {
  ...darkThemeColors,
  primary: '#ffffff',
  background: '#000000',
  foreground: '#ffffff',
  border: '#ffffff',
  success: '#00ff00',
  error: '#ff0000',
  warning: '#ffff00',
  info: '#00ffff',
};

// Theme utilities
export function getThemeColors(config: ThemeConfig): ThemeColors {
  const { mode, contrast, accessibility } = config;

  // Determine base colors
  let baseColors: ThemeColors;

  if (mode === 'system') {
    const prefersDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
    baseColors = prefersDark ? darkThemeColors : lightThemeColors;
  } else {
    baseColors = mode === 'dark' ? darkThemeColors : lightThemeColors;
  }

  // Apply contrast adjustments
  if (contrast === 'high' || accessibility.prefersHighContrast) {
    baseColors = mode === 'dark' ? highContrastDarkColors : highContrastLightColors;
  }

  // Apply accessibility modifications
  if (accessibility.colorBlindFriendly) {
    baseColors = {
      ...baseColors,
      success: '#0066cc', // Blue instead of green
      error: '#ff3300', // More distinct red
      warning: '#ff6600', // More distinct orange
    };
  }

  // Apply custom colors if provided
  if (config.customColors) {
    baseColors = {
      ...baseColors,
      ...config.customColors,
    };
  }

  return baseColors;
}

export function applyTheme(config: ThemeConfig): void {
  const colors = getThemeColors(config);
  const root = document.documentElement;

  // Apply theme mode
  root.setAttribute(
    'data-theme',
    config.mode === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : config.mode,
  );

  // Apply contrast level
  root.setAttribute('data-contrast', config.contrast);

  // Apply animation preference
  root.setAttribute('data-animation', config.animation);

  // Apply accessibility preferences
  const { accessibility } = config;
  root.setAttribute('data-reduced-motion', accessibility.prefersReducedMotion.toString());
  root.setAttribute('data-high-contrast', accessibility.prefersHighContrast.toString());
  root.setAttribute('data-large-text', accessibility.largeText.toString());
  root.setAttribute('data-underline-links', accessibility.underlineLinks.toString());
  root.setAttribute('data-color-blind-friendly', accessibility.colorBlindFriendly.toString());

  // Set CSS custom properties
  Object.entries(colors).forEach(([key, value]) => {
    root.style.setProperty(`--theme-${key}`, value);
  });

  // Apply reduced motion if preferred
  if (accessibility.prefersReducedMotion) {
    root.style.setProperty('--motion-duration', '0.01ms');
    root.style.setProperty('--motion-scale', '1');
  }

  // Apply large text if preferred
  if (accessibility.largeText) {
    root.style.setProperty('--base-font-size', '18px');
    root.style.setProperty('--base-line-height', '1.6');
  }

  // Force focus visible if preferred
  if (accessibility.forceFocusVisible) {
    root.style.setProperty('--focus-ring-width', '3px');
    root.style.setProperty('--focus-ring-offset', '2px');
  }
}

export function saveThemeConfig(config: ThemeConfig): void {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('exxede_theme_config', JSON.stringify(config));
      themeStore.set(config);
      applyTheme(config);
    } catch (error) {
      console.warn('Failed to save theme config:', error);
    }
  }
}

export function loadThemeConfig(): ThemeConfig {
  if (typeof window === 'undefined') {
    return defaultThemeConfig;
  }

  try {
    const saved = localStorage.getItem('exxede_theme_config');

    if (saved) {
      const config = JSON.parse(saved);
      return { ...defaultThemeConfig, ...config };
    }
  } catch (error) {
    console.warn('Failed to load theme config:', error);
  }

  // Detect system preferences
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prefersHighContrast = window.matchMedia('(prefers-contrast: high)').matches;
  const prefersMoreContrast = window.matchMedia('(prefers-contrast: more)').matches;

  return {
    ...defaultThemeConfig,
    mode: prefersDark ? 'dark' : 'light',
    accessibility: {
      ...defaultAccessibilityPreferences,
      prefersReducedMotion,
      prefersHighContrast,
      prefersMoreContrast,
    },
  };
}

export function updateThemeConfig(updates: Partial<ThemeConfig>): void {
  const current = themeStore.get();
  const updated = { ...current, ...updates };
  saveThemeConfig(updated);
}

export function updateAccessibilityPreferences(updates: Partial<AccessibilityPreferences>): void {
  const current = themeStore.get();
  const updated = {
    ...current,
    accessibility: { ...current.accessibility, ...updates },
  };
  saveThemeConfig(updated);
}

// Initialize theme system
export function initializeTheme(): void {
  const config = loadThemeConfig();
  themeStore.set(config);
  applyTheme(config);

  // Listen for system theme changes
  if (typeof window !== 'undefined') {
    const darkMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const motionMediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const contrastMediaQuery = window.matchMedia('(prefers-contrast: high)');

    darkMediaQuery.addEventListener('change', () => {
      const current = themeStore.get();

      if (current.mode === 'system') {
        applyTheme(current);
      }
    });

    motionMediaQuery.addEventListener('change', (e) => {
      updateAccessibilityPreferences({ prefersReducedMotion: e.matches });
    });

    contrastMediaQuery.addEventListener('change', (e) => {
      updateAccessibilityPreferences({ prefersHighContrast: e.matches });
    });
  }
}

// Utility functions for components
export function useTheme() {
  return themeStore.get();
}

export function getThemeValue(key: keyof ThemeColors): string {
  if (typeof window === 'undefined') {
    return '';
  }

  return getComputedStyle(document.documentElement).getPropertyValue(`--theme-${key}`);
}

export function announceThemeChange(message: string): void {
  const config = themeStore.get();

  if (!config.accessibility.announceChanges) {
    return;
  }

  if (typeof window !== 'undefined') {
    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.setAttribute('aria-atomic', 'true');
    announcer.className = 'sr-only';
    announcer.textContent = message;

    document.body.appendChild(announcer);

    setTimeout(() => {
      document.body.removeChild(announcer);
    }, 1000);
  }
}
