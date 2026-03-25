import { useState, useEffect, useRef } from 'react';
import { webContainerManager } from '~/lib/web-container/manager';

interface PerformanceMetrics {
  bootTime: number;
  fileOperationTime: number;
  memoryUsage: number;
  cacheHitRatio: number;
  operationCount: number;
  lastOperationTime: number;
}

interface WebContainerPerformanceState {
  metrics: PerformanceMetrics;
  isMonitoring: boolean;
  recommendations: string[];
}

export function useWebContainerPerformance() {
  const [performanceState, setPerformanceState] = useState<WebContainerPerformanceState>({
    metrics: {
      bootTime: 0,
      fileOperationTime: 0,
      memoryUsage: 0,
      cacheHitRatio: 0,
      operationCount: 0,
      lastOperationTime: 0,
    },
    isMonitoring: false,
    recommendations: [],
  });

  const metricsInterval = useRef<NodeJS.Timeout | null>(null);
  const operationTimesRef = useRef<number[]>([]);
  const bootStartTime = useRef<number | null>(null);

  // Start performance monitoring
  const startMonitoring = () => {
    if (performanceState.isMonitoring) {
      return;
    }

    setPerformanceState((prev) => ({ ...prev, isMonitoring: true }));
    bootStartTime.current = Date.now();

    // Monitor performance every 5 seconds
    metricsInterval.current = setInterval(() => {
      updateMetrics();
    }, 5000);
  };

  // Stop performance monitoring
  const stopMonitoring = () => {
    if (metricsInterval.current) {
      clearInterval(metricsInterval.current);
      metricsInterval.current = null;
    }

    setPerformanceState((prev) => ({ ...prev, isMonitoring: false }));
  };

  // Update performance metrics
  const updateMetrics = async () => {
    try {
      const containerStats = webContainerManager.getPerformanceStats();
      const debugInfo = webContainerManager.getDebugInfo();

      const newMetrics: PerformanceMetrics = {
        bootTime: bootStartTime.current ? Date.now() - bootStartTime.current : 0,
        fileOperationTime: calculateAverageOperationTime(),
        memoryUsage: getMemoryUsage(),
        cacheHitRatio: containerStats.cacheHitRatio,
        operationCount: operationTimesRef.current.length,
        lastOperationTime: operationTimesRef.current[operationTimesRef.current.length - 1] || 0,
      };

      const recommendations = generateRecommendations(newMetrics, containerStats);

      setPerformanceState((prev) => ({
        ...prev,
        metrics: newMetrics,
        recommendations,
      }));
    } catch (error) {
      console.error('Failed to update performance metrics:', error);
    }
  };

  // Calculate average operation time
  const calculateAverageOperationTime = (): number => {
    if (operationTimesRef.current.length === 0) {
      return 0;
    }

    const sum = operationTimesRef.current.reduce((acc, time) => acc + time, 0);

    return sum / operationTimesRef.current.length;
  };

  // Get memory usage (approximation)
  const getMemoryUsage = (): number => {
    if (typeof window !== 'undefined' && 'performance' in window && 'memory' in window.performance) {
      const memory = (window.performance as any).memory;
      return memory.usedJSHeapSize / 1024 / 1024; // Convert to MB
    }

    return 0;
  };

  // Generate performance recommendations
  const generateRecommendations = (metrics: PerformanceMetrics, containerStats: any): string[] => {
    const recommendations: string[] = [];

    if (metrics.bootTime > 10000) {
      // 10 seconds
      recommendations.push('WebContainer boot time is high. Consider optimizing initialization.');
    }

    if (metrics.fileOperationTime > 1000) {
      // 1 second
      recommendations.push('File operations are slow. Consider implementing better caching.');
    }

    if (metrics.memoryUsage > 100) {
      // 100 MB
      recommendations.push('High memory usage detected. Consider clearing unused resources.');
    }

    if (containerStats.cacheSize > 80) {
      // 80% of max cache
      recommendations.push('File cache is nearly full. Consider increasing cache size or TTL.');
    }

    if (containerStats.processingQueueSize > 10) {
      recommendations.push('Many concurrent operations detected. Consider implementing rate limiting.');
    }

    if (recommendations.length === 0) {
      recommendations.push('Performance looks good! No optimizations needed.');
    }

    return recommendations;
  };

  // Record operation time
  const recordOperationTime = (operationTime: number) => {
    operationTimesRef.current.push(operationTime);

    // Keep only last 100 operations
    if (operationTimesRef.current.length > 100) {
      operationTimesRef.current.shift();
    }
  };

  // Clear performance data
  const clearMetrics = () => {
    operationTimesRef.current = [];
    bootStartTime.current = null;
    setPerformanceState((prev) => ({
      ...prev,
      metrics: {
        bootTime: 0,
        fileOperationTime: 0,
        memoryUsage: 0,
        cacheHitRatio: 0,
        operationCount: 0,
        lastOperationTime: 0,
      },
      recommendations: [],
    }));
  };

  // Optimize WebContainer performance
  const optimizePerformance = async () => {
    try {
      // Clear cache if it's getting too large
      const containerStats = webContainerManager.getPerformanceStats();

      if (containerStats.cacheSize > 50) {
        webContainerManager.clearCache();
      }

      // Force garbage collection if available
      if (typeof window !== 'undefined' && 'gc' in window) {
        (window as any).gc();
      }

      // Clear old operation times
      if (operationTimesRef.current.length > 50) {
        operationTimesRef.current = operationTimesRef.current.slice(-25);
      }

      await updateMetrics();
    } catch (error) {
      console.error('Failed to optimize performance:', error);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMonitoring();
    };
  }, []);

  return {
    ...performanceState,
    startMonitoring,
    stopMonitoring,
    updateMetrics,
    recordOperationTime,
    clearMetrics,
    optimizePerformance,
  };
}
