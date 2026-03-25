import { useEffect, useRef, useState, useCallback } from 'react';
import { useStore } from '@nanostores/react';
import {
  performanceStore,
  getPerformanceMonitor,
  type PerformanceMetrics,
  type PerformanceReport,
} from '~/lib/performance/performance-monitor';
import { PerformanceTimer } from '~/lib/performance/performance-utils';

// Hook for tracking component performance
export function useComponentPerformance(componentName: string) {
  const renderStartTime = useRef<number>(performance.now());
  const renderCount = useRef<number>(0);
  const [renderTime, setRenderTime] = useState<number>(0);

  useEffect(() => {
    renderCount.current++;

    const endTime = performance.now();
    const duration = endTime - renderStartTime.current;
    setRenderTime(duration);

    if (duration > 16) {
      // Warn if render takes longer than 16ms (60fps)
      console.warn(`Component ${componentName} render took ${duration.toFixed(2)}ms (render #${renderCount.current})`);
    }
  });

  // Reset render start time for next render
  renderStartTime.current = performance.now();

  return {
    renderTime,
    renderCount: renderCount.current,
  };
}

// Hook for performance monitoring
export function usePerformance() {
  const metrics = useStore(performanceStore);
  const monitor = getPerformanceMonitor();
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);

  const generateReport = useCallback(() => {
    const newReport = monitor.generatePerformanceReport();
    setReport(newReport);

    return newReport;
  }, [monitor]);

  const startMonitoring = useCallback(() => {
    setIsMonitoring(true);
    generateReport();
  }, [generateReport]);

  const stopMonitoring = useCallback(() => {
    setIsMonitoring(false);
  }, []);

  // Track custom metrics
  const trackChatResponse = useCallback(
    (responseTime: number) => {
      monitor.trackChatResponse(responseTime);
    },
    [monitor],
  );

  const trackFileOperation = useCallback(
    (operationTime: number) => {
      monitor.trackFileOperation(operationTime);
    },
    [monitor],
  );

  const trackAIProvider = useCallback(
    (provider: string, latency: number) => {
      monitor.trackAIProvider(provider, latency);
    },
    [monitor],
  );

  const trackWebContainerBoot = useCallback(
    (bootTime: number) => {
      monitor.trackWebContainerBoot(bootTime);
    },
    [monitor],
  );

  // Auto-update report when monitoring
  useEffect(() => {
    if (!isMonitoring) {
      return;
    }

    const interval = setInterval(() => {
      generateReport();
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [isMonitoring, generateReport]);

  return {
    metrics,
    report,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    generateReport,
    trackChatResponse,
    trackFileOperation,
    trackAIProvider,
    trackWebContainerBoot,
  };
}

// Hook for timing operations
export function usePerformanceTimer() {
  const timer = useRef<PerformanceTimer>(new PerformanceTimer());

  const startTimer = useCallback((name: string) => {
    timer.current.start(name);
  }, []);

  const endTimer = useCallback((name: string) => {
    return timer.current.end(name);
  }, []);

  const measureSync = useCallback((name: string, fn: () => any) => {
    return timer.current.measure(name, fn);
  }, []);

  const measureAsync = useCallback((name: string, fn: () => Promise<any>) => {
    return timer.current.measureAsync(name, fn);
  }, []);

  return {
    startTimer,
    endTimer,
    measureSync,
    measureAsync,
  };
}

// Hook for lazy loading with performance tracking
export function useLazyLoad<T>(
  importFn: () => Promise<T>,
  dependencies: any[] = [],
): {
  component: T | null;
  loading: boolean;
  error: Error | null;
  loadTime: number;
} {
  const [component, setComponent] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [loadTime, setLoadTime] = useState(0);

  useEffect(() => {
    if (component) {
      return;
    } // Already loaded

    setLoading(true);
    setError(null);

    const startTime = performance.now();

    importFn()
      .then((loadedComponent) => {
        const endTime = performance.now();
        const duration = endTime - startTime;
        setLoadTime(duration);
        setComponent(loadedComponent);
        console.debug(`Lazy loaded component in ${duration.toFixed(2)}ms`);
      })
      .catch((err) => {
        setError(err);
        console.error('Failed to lazy load component:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, dependencies);

  return {
    component,
    loading,
    error,
    loadTime,
  };
}

// Hook for memory usage monitoring
export function useMemoryMonitoring(intervalMs: number = 30000) {
  const [memoryUsage, setMemoryUsage] = useState<{
    used: number;
    total: number;
    limit: number;
    percentage: number;
  }>({
    used: 0,
    total: 0,
    limit: 0,
    percentage: 0,
  });

  useEffect(() => {
    const updateMemoryUsage = () => {
      if (!('memory' in performance)) {
        return;
      }

      const memory = (performance as any).memory;
      const used = memory.usedJSHeapSize;
      const total = memory.totalJSHeapSize;
      const limit = memory.jsHeapSizeLimit;
      const percentage = (used / limit) * 100;

      setMemoryUsage({
        used,
        total,
        limit,
        percentage,
      });
    };

    updateMemoryUsage();

    const interval = setInterval(updateMemoryUsage, intervalMs);

    return () => clearInterval(interval);
  }, [intervalMs]);

  return memoryUsage;
}

// Hook for network performance monitoring
export function useNetworkMonitoring() {
  const [networkInfo, setNetworkInfo] = useState<{
    effectiveType: string;
    downlink: number;
    rtt: number;
    saveData: boolean;
  } | null>(null);

  useEffect(() => {
    const updateNetworkInfo = () => {
      if (!('connection' in navigator)) {
        return;
      }

      const connection = (navigator as any).connection;
      setNetworkInfo({
        effectiveType: connection.effectiveType || 'unknown',
        downlink: connection.downlink || 0,
        rtt: connection.rtt || 0,
        saveData: connection.saveData || false,
      });
    };

    updateNetworkInfo();

    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      connection.addEventListener('change', updateNetworkInfo);

      return () => {
        connection.removeEventListener('change', updateNetworkInfo);
      };
    }
  }, []);

  return networkInfo;
}

// Hook for intersection observer with performance tracking
export function useIntersectionObserver(ref: React.RefObject<Element>, options: IntersectionObserverInit = {}) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [loadTime, setLoadTime] = useState(0);

  useEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    const startTime = performance.now();
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !isIntersecting) {
        const endTime = performance.now();
        setLoadTime(endTime - startTime);
      }

      setIsIntersecting(entry.isIntersecting);
    }, options);

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [ref, options, isIntersecting]);

  return {
    isIntersecting,
    loadTime,
  };
}

// Hook for scroll performance optimization
export function useScrollPerformance(callback: (scrollY: number) => void, throttleMs: number = 16) {
  const lastScrollY = useRef(0);
  const ticking = useRef(false);

  const updateScrollY = useCallback(() => {
    callback(lastScrollY.current);
    ticking.current = false;
  }, [callback]);

  const handleScroll = useCallback(() => {
    lastScrollY.current = window.scrollY;

    if (!ticking.current) {
      requestAnimationFrame(updateScrollY);
      ticking.current = true;
    }
  }, [updateScrollY]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);
}

// Hook for detecting performance issues
export function usePerformanceAlerts() {
  const [alerts, setAlerts] = useState<
    Array<{
      id: string;
      type: 'warning' | 'error';
      message: string;
      timestamp: Date;
    }>
  >([]);

  const addAlert = useCallback((type: 'warning' | 'error', message: string) => {
    const alert = {
      id: Date.now().toString(),
      type,
      message,
      timestamp: new Date(),
    };
    setAlerts((prev) => [...prev, alert].slice(-10)); // Keep last 10 alerts
  }, []);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  const removeAlert = useCallback((id: string) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  }, []);

  // Monitor for performance issues
  useEffect(() => {
    const checkPerformance = () => {
      const monitor = getPerformanceMonitor();
      const report = monitor.generatePerformanceReport();

      if (report.score < 60) {
        addAlert('error', `Performance score is low (${report.score}/100)`);
      } else if (report.score < 80) {
        addAlert('warning', `Performance score needs improvement (${report.score}/100)`);
      }

      const metrics = report.metrics;

      if (metrics.memoryUsage.usedJSHeapSize > 0) {
        const memoryPercent = (metrics.memoryUsage.usedJSHeapSize / metrics.memoryUsage.jsHeapSizeLimit) * 100;

        if (memoryPercent > 80) {
          addAlert('warning', `High memory usage (${memoryPercent.toFixed(1)}%)`);
        }
      }

      if (metrics.errorRate > 5) {
        addAlert('error', `High error rate (${metrics.errorRate} errors/min)`);
      }
    };

    const interval = setInterval(checkPerformance, 60000);

    // Check every minute
    return () => clearInterval(interval);
  }, [addAlert]);

  return {
    alerts,
    addAlert,
    clearAlerts,
    removeAlert,
  };
}
