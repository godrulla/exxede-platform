import { useState, useEffect, useCallback } from 'react';

export interface BreakpointConfig {
  name: string;
  minWidth: number;
  maxWidth?: number;
}

export const DEFAULT_BREAKPOINTS: BreakpointConfig[] = [
  { name: 'mobile', minWidth: 0, maxWidth: 767 },
  { name: 'tablet', minWidth: 768, maxWidth: 1023 },
  { name: 'desktop', minWidth: 1024, maxWidth: 1439 },
  { name: 'wide', minWidth: 1440 },
];

export interface ResponsiveLayoutConfig {
  mobile: {
    leftSidebarCollapsed: boolean;
    rightSidebarCollapsed: boolean;
    showMobileChatOverlay: boolean;
    panelOrder: string[];
  };
  tablet: {
    leftSidebarCollapsed: boolean;
    rightSidebarCollapsed: boolean;
    leftSidebarWidth: number;
    rightSidebarWidth: number;
    panelOrder: string[];
  };
  desktop: {
    leftSidebarCollapsed: boolean;
    rightSidebarCollapsed: boolean;
    leftSidebarWidth: number;
    rightSidebarWidth: number;
    panelOrder: string[];
  };
  wide: {
    leftSidebarCollapsed: boolean;
    rightSidebarCollapsed: boolean;
    leftSidebarWidth: number;
    rightSidebarWidth: number;
    panelOrder: string[];
  };
}

export const DEFAULT_RESPONSIVE_CONFIG: ResponsiveLayoutConfig = {
  mobile: {
    leftSidebarCollapsed: true,
    rightSidebarCollapsed: true,
    showMobileChatOverlay: false,
    panelOrder: ['main', 'chat'],
  },
  tablet: {
    leftSidebarCollapsed: false,
    rightSidebarCollapsed: false,
    leftSidebarWidth: 240,
    rightSidebarWidth: 320,
    panelOrder: ['sidebar', 'main', 'chat'],
  },
  desktop: {
    leftSidebarCollapsed: false,
    rightSidebarCollapsed: false,
    leftSidebarWidth: 280,
    rightSidebarWidth: 384,
    panelOrder: ['sidebar', 'main', 'chat'],
  },
  wide: {
    leftSidebarCollapsed: false,
    rightSidebarCollapsed: false,
    leftSidebarWidth: 320,
    rightSidebarWidth: 420,
    panelOrder: ['sidebar', 'main', 'chat'],
  },
};

export interface UseResponsiveLayoutOptions {
  breakpoints?: BreakpointConfig[];
  config?: Partial<ResponsiveLayoutConfig>;
  persistKey?: string;
}

export interface ResponsiveLayoutState {
  currentBreakpoint: string;
  windowSize: { width: number; height: number };
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isWide: boolean;
  config: ResponsiveLayoutConfig;
}

export function useResponsiveLayout(options: UseResponsiveLayoutOptions = {}) {
  const {
    breakpoints = DEFAULT_BREAKPOINTS,
    config: customConfig = {},
    persistKey = 'exxede-responsive-layout',
  } = options;

  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });
  const [config, setConfig] = useState<ResponsiveLayoutConfig>(() => {
    // Load persisted config
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(persistKey);

        if (saved) {
          const parsed = JSON.parse(saved);
          return { ...DEFAULT_RESPONSIVE_CONFIG, ...parsed, ...customConfig };
        }
      } catch (error) {
        console.warn('Failed to load responsive layout config:', error);
      }
    }

    return { ...DEFAULT_RESPONSIVE_CONFIG, ...customConfig };
  });

  // Get current breakpoint
  const getCurrentBreakpoint = useCallback(
    (width: number) => {
      for (const breakpoint of breakpoints) {
        if (width >= breakpoint.minWidth && (!breakpoint.maxWidth || width <= breakpoint.maxWidth)) {
          return breakpoint.name;
        }
      }
      return breakpoints[breakpoints.length - 1]?.name || 'desktop';
    },
    [breakpoints],
  );

  const currentBreakpoint = getCurrentBreakpoint(windowSize.width);

  // Update window size
  useEffect(() => {
    const updateSize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    updateSize();
    window.addEventListener('resize', updateSize);

    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Persist config changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(persistKey, JSON.stringify(config));
      } catch (error) {
        console.warn('Failed to save responsive layout config:', error);
      }
    }
  }, [config, persistKey]);

  const updateConfig = useCallback(
    (
      breakpoint: keyof ResponsiveLayoutConfig,
      updates: Partial<ResponsiveLayoutConfig[keyof ResponsiveLayoutConfig]>,
    ) => {
      setConfig((prev) => ({
        ...prev,
        [breakpoint]: {
          ...prev[breakpoint],
          ...updates,
        },
      }));
    },
    [],
  );

  const getCurrentConfig = useCallback(() => {
    return config[currentBreakpoint as keyof ResponsiveLayoutConfig] || config.desktop;
  }, [config, currentBreakpoint]);

  const resetToDefaults = useCallback(() => {
    setConfig(DEFAULT_RESPONSIVE_CONFIG);
  }, []);

  const state: ResponsiveLayoutState = {
    currentBreakpoint,
    windowSize,
    isMobile: currentBreakpoint === 'mobile',
    isTablet: currentBreakpoint === 'tablet',
    isDesktop: currentBreakpoint === 'desktop',
    isWide: currentBreakpoint === 'wide',
    config,
  };

  return {
    ...state,
    getCurrentConfig,
    updateConfig,
    resetToDefaults,
    breakpoints,
  };
}

// Hook for managing panel persistence
export function usePanelPersistence(key: string) {
  const [sizes, setSizes] = useState<Record<string, number>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(`panel-sizes-${key}`);
        return saved ? JSON.parse(saved) : {};
      } catch {
        return {};
      }
    }

    return {};
  });

  const updateSize = useCallback(
    (panelId: string, size: number) => {
      setSizes((prev) => {
        const newSizes = { ...prev, [panelId]: size };

        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(`panel-sizes-${key}`, JSON.stringify(newSizes));
          } catch (error) {
            console.warn('Failed to save panel sizes:', error);
          }
        }

        return newSizes;
      });
    },
    [key],
  );

  const getSize = useCallback(
    (panelId: string, defaultSize: number) => {
      return sizes[panelId] ?? defaultSize;
    },
    [sizes],
  );

  const resetSizes = useCallback(() => {
    setSizes({});

    if (typeof window !== 'undefined') {
      localStorage.removeItem(`panel-sizes-${key}`);
    }
  }, [key]);

  return {
    sizes,
    updateSize,
    getSize,
    resetSizes,
  };
}
