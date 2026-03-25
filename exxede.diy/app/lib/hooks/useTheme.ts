import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { 
  themeStore, 
  updateThemeConfig, 
  updateAccessibilityPreferences, 
  announceThemeChange,
  getThemeColors,
  getThemeValue,
  type ThemeConfig,
  type ThemeMode,
  type ContrastLevel,
  type AccessibilityPreferences,
  type ThemeColors
} from '~/lib/theme/theme-system';
import { useLanguage } from './useLanguage';

export interface UseThemeReturn {
  // Current theme state
  themeConfig: ThemeConfig;
  colors: ThemeColors;
  isDark: boolean;
  isLight: boolean;
  isSystem: boolean;
  
  // Theme mode control
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  
  // Contrast control
  contrast: ContrastLevel;
  setContrast: (level: ContrastLevel) => void;
  
  // Accessibility preferences
  accessibility: AccessibilityPreferences;
  updateAccessibility: (updates: Partial<AccessibilityPreferences>) => void;
  
  // Utilities
  getColor: (key: keyof ThemeColors) => string;
  getCSSProperty: (property: string) => string;
  announceChange: (message: string) => void;
  
  // Spanish-first theme utilities
  getSpanishOptimizedColors: () => ThemeColors;
  isSpanishTheme: boolean;
  toggleSpanishTheme: () => void;
  
  // Responsive theme utilities
  getResponsiveTheme: (breakpoint: string) => Partial<ThemeConfig>;
  applyResponsiveTheme: (breakpoint: string) => void;
}

export function useTheme(): UseThemeReturn {
  const { t } = useLanguage();
  const themeConfig = useStore(themeStore);
  const [isClient, setIsClient] = useState(false);
  
  // Track if we're on the client side
  useEffect(() => {
    setIsClient(true);
  }, []);
  
  // Get current theme colors
  const colors = getThemeColors(themeConfig);
  
  // Theme mode utilities
  const isDark = isClient && (
    themeConfig.mode === 'dark' || 
    (themeConfig.mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );
  
  const isLight = isClient && (
    themeConfig.mode === 'light' || 
    (themeConfig.mode === 'system' && !window.matchMedia('(prefers-color-scheme: dark)').matches)
  );
  
  const isSystem = themeConfig.mode === 'system';
  
  // Mode control functions
  const setMode = (mode: ThemeMode) => {
    updateThemeConfig({ mode });
    announceThemeChange(t('theme.switched_to') + ' ' + getModeLabel(mode));
  };
  
  const toggleMode = () => {
    const modes: ThemeMode[] = ['light', 'dark', 'system'];
    const currentIndex = modes.indexOf(themeConfig.mode);
    const nextIndex = (currentIndex + 1) % modes.length;
    setMode(modes[nextIndex]);
  };
  
  // Contrast control
  const setContrast = (level: ContrastLevel) => {
    updateThemeConfig({ contrast: level });
    announceThemeChange(t('theme.contrast_changed') + ' ' + level);
  };
  
  // Accessibility control
  const updateAccessibility = (updates: Partial<AccessibilityPreferences>) => {
    updateAccessibilityPreferences(updates);
    
    // Announce changes
    Object.entries(updates).forEach(([key, value]) => {
      if (typeof value === 'boolean') {
        announceThemeChange(
          `${t(`theme.accessibility.${key}`)} ${value ? t('theme.enabled') : t('theme.disabled')}`
        );
      }
    });
  };
  
  // Utility functions
  const getColor = (key: keyof ThemeColors): string => {
    return colors[key] || '';
  };
  
  const getCSSProperty = (property: string): string => {
    if (!isClient) return '';
    return getComputedStyle(document.documentElement).getPropertyValue(property);
  };
  
  const announceChange = (message: string) => {
    announceThemeChange(message);
  };
  
  // Spanish-first theme utilities
  const getSpanishOptimizedColors = (): ThemeColors => {
    // Colors optimized for Spanish-speaking users based on cultural preferences
    const spanishColors: Partial<ThemeColors> = {
      // Warm, welcoming colors preferred in Hispanic cultures
      primary: isDark ? '#FF8C42' : '#FF6B35', // Vibrant orange
      secondary: isDark ? '#4A90E2' : '#0066CC', // Professional blue
      accent: isDark ? '#7C3AED' : '#6B46C1', // Purple for sophistication
      
      // Success colors that work well in Spanish contexts
      success: '#27AE60', // Green that's culturally positive
      warning: '#F39C12', // Orange-yellow for attention
      error: '#E74C3C', // Red for alerts
      info: '#3498DB', // Blue for information
      
      // Chat colors optimized for Spanish conversations
      chatUserBg: isDark ? '#FF8C42' : '#FF6B35',
      chatUserText: isDark ? '#000000' : '#FFFFFF',
      chatAiBg: isDark ? '#2C2C2C' : '#F5F5F5',
      chatAiText: isDark ? '#FFFFFF' : '#1A1A1A',
    };
    
    return { ...colors, ...spanishColors };
  };
  
  const isSpanishTheme = themeConfig.customColors?.primary === (isDark ? '#FF8C42' : '#FF6B35');
  
  const toggleSpanishTheme = () => {
    const spanishColors = getSpanishOptimizedColors();
    const customColors = isSpanishTheme ? undefined : {
      primary: spanishColors.primary,
      secondary: spanishColors.secondary,
      accent: spanishColors.accent,
    };
    
    updateThemeConfig({ customColors });
    announceChange(
      isSpanishTheme 
        ? t('theme.spanish_theme_disabled') 
        : t('theme.spanish_theme_enabled')
    );
  };
  
  // Responsive theme utilities
  const getResponsiveTheme = (breakpoint: string): Partial<ThemeConfig> => {
    const responsiveConfigs: Record<string, Partial<ThemeConfig>> = {
      mobile: {
        accessibility: {
          ...themeConfig.accessibility,
          largeText: true, // Larger text for mobile
          forceFocusVisible: true, // Better focus indicators
        },
      },
      tablet: {
        accessibility: {
          ...themeConfig.accessibility,
          largeText: false,
          forceFocusVisible: false,
        },
      },
      desktop: {
        accessibility: {
          ...themeConfig.accessibility,
          largeText: false,
          forceFocusVisible: false,
        },
      },
      wide: {
        accessibility: {
          ...themeConfig.accessibility,
          largeText: false,
          forceFocusVisible: false,
        },
      },
    };
    
    return responsiveConfigs[breakpoint] || {};
  };
  
  const applyResponsiveTheme = (breakpoint: string) => {
    const responsiveConfig = getResponsiveTheme(breakpoint);
    if (Object.keys(responsiveConfig).length > 0) {
      updateThemeConfig(responsiveConfig);
    }
  };
  
  // Helper function for mode labels
  const getModeLabel = (mode: ThemeMode): string => {
    switch (mode) {
      case 'light':
        return t('theme.light');
      case 'dark':
        return t('theme.dark');
      case 'system':
        return t('theme.system');
      default:
        return mode;
    }
  };
  
  // Listen for responsive changes
  useEffect(() => {
    if (!isClient) return;
    
    const handleResize = () => {
      const width = window.innerWidth;
      let breakpoint = 'desktop';
      
      if (width < 768) {
        breakpoint = 'mobile';
      } else if (width < 1024) {
        breakpoint = 'tablet';
      } else if (width >= 1440) {
        breakpoint = 'wide';
      }
      
      applyResponsiveTheme(breakpoint);
    };
    
    // Initial check
    handleResize();
    
    // Listen for changes
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [isClient]);
  
  // Listen for system theme changes
  useEffect(() => {
    if (!isClient || themeConfig.mode !== 'system') return;
    
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      // Force re-render when system theme changes
      setIsClient(false);
      requestAnimationFrame(() => setIsClient(true));
    };
    
    mediaQuery.addEventListener('change', handleChange);
    
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [isClient, themeConfig.mode]);
  
  return {
    // Current theme state
    themeConfig,
    colors,
    isDark,
    isLight,
    isSystem,
    
    // Theme mode control
    mode: themeConfig.mode,
    setMode,
    toggleMode,
    
    // Contrast control
    contrast: themeConfig.contrast,
    setContrast,
    
    // Accessibility preferences
    accessibility: themeConfig.accessibility,
    updateAccessibility,
    
    // Utilities
    getColor,
    getCSSProperty,
    announceChange,
    
    // Spanish-first theme utilities
    getSpanishOptimizedColors,
    isSpanishTheme,
    toggleSpanishTheme,
    
    // Responsive theme utilities
    getResponsiveTheme,
    applyResponsiveTheme,
  };
}

// Theme context for component tree
export interface ThemeContextValue extends UseThemeReturn {
  isInitialized: boolean;
}

// Custom hook for theme initialization
export function useThemeInitialization() {
  const [isInitialized, setIsInitialized] = useState(false);
  
  useEffect(() => {
    // Initialize theme system
    const initializeTheme = async () => {
      try {
        const { initializeTheme: init } = await import('~/lib/theme/theme-system');
        init();
        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize theme:', error);
        setIsInitialized(true); // Still mark as initialized to prevent infinite loading
      }
    };
    
    initializeTheme();
  }, []);
  
  return isInitialized;
}

// Utility hook for theme-aware animations
export function useThemeAnimations() {
  const { accessibility, isDark } = useTheme();
  
  const getAnimationConfig = (type: 'slide' | 'fade' | 'scale' | 'rotate' = 'fade') => {
    const duration = accessibility.prefersReducedMotion ? 0.01 : 0.3;
    const scale = accessibility.prefersReducedMotion ? 1 : 0.95;
    
    const configs = {
      slide: {
        initial: { x: 20, opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: -20, opacity: 0 },
        transition: { duration, ease: 'easeOut' },
      },
      fade: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration },
      },
      scale: {
        initial: { scale, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        exit: { scale, opacity: 0 },
        transition: { duration, ease: 'easeOut' },
      },
      rotate: {
        initial: { rotate: -180, opacity: 0 },
        animate: { rotate: 0, opacity: 1 },
        exit: { rotate: 180, opacity: 0 },
        transition: { duration, ease: 'easeOut' },
      },
    };
    
    return configs[type];
  };
  
  const getThemeTransition = () => ({
    duration: accessibility.prefersReducedMotion ? 0.01 : 0.3,
    ease: 'easeInOut',
  });
  
  const getHoverAnimation = () => ({
    scale: accessibility.prefersReducedMotion ? 1 : 1.05,
    transition: getThemeTransition(),
  });
  
  const getTapAnimation = () => ({
    scale: accessibility.prefersReducedMotion ? 1 : 0.95,
    transition: { duration: 0.1 },
  });
  
  return {
    getAnimationConfig,
    getThemeTransition,
    getHoverAnimation,
    getTapAnimation,
    isDark,
    prefersReducedMotion: accessibility.prefersReducedMotion,
  };
}

// Hook for theme-aware CSS classes
export function useThemeClasses() {
  const { isDark, themeConfig } = useTheme();
  
  const getThemeClass = (lightClass: string, darkClass: string) => {
    return isDark ? darkClass : lightClass;
  };
  
  const getContrastClass = (normalClass: string, highClass: string) => {
    return themeConfig.contrast === 'high' ? highClass : normalClass;
  };
  
  const getAccessibilityClass = (baseClass: string, a11yClass: string) => {
    return themeConfig.accessibility.largeText ? `${baseClass} ${a11yClass}` : baseClass;
  };
  
  const getSpanishClass = (baseClass: string, spanishClass: string) => {
    return themeConfig.customColors?.primary?.includes('FF') ? `${baseClass} ${spanishClass}` : baseClass;
  };
  
  return {
    getThemeClass,
    getContrastClass,
    getAccessibilityClass,
    getSpanishClass,
    isDark,
    isHighContrast: themeConfig.contrast === 'high',
    isLargeText: themeConfig.accessibility.largeText,
    isSpanishTheme: themeConfig.customColors?.primary?.includes('FF'),
  };
}