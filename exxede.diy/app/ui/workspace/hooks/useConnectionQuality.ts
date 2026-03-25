import { useState, useEffect, useRef, useCallback } from 'react';

interface ConnectionMetrics {
  latency: number;
  throughput: number;
  errorRate: number;
  connectionStability: number;
  qualityScore: number;
}

interface ConnectionQualityState {
  metrics: ConnectionMetrics;
  status: 'excellent' | 'good' | 'fair' | 'poor' | 'disconnected';
  recommendations: string[];
  lastUpdated: Date;
}

export function useConnectionQuality() {
  const [connectionState, setConnectionState] = useState<ConnectionQualityState>({
    metrics: {
      latency: 0,
      throughput: 0,
      errorRate: 0,
      connectionStability: 100,
      qualityScore: 100,
    },
    status: 'excellent',
    recommendations: [],
    lastUpdated: new Date(),
  });

  const metricsRef = useRef({
    latencyHistory: [] as number[],
    throughputHistory: [] as number[],
    errorCount: 0,
    totalRequests: 0,
    connectionDrops: 0,
    lastConnectionTime: Date.now(),
  });

  const qualityCheckInterval = useRef<NodeJS.Timeout | null>(null);

  // Measure network latency
  const measureLatency = useCallback(async (): Promise<number> => {
    const start = performance.now();

    try {
      const response = await fetch('/api/ping', {
        method: 'HEAD',
        cache: 'no-cache',
      });

      const end = performance.now();
      const latency = end - start;

      if (response.ok) {
        return latency;
      }

      return -1; // Error indicator
    } catch (error) {
      return -1; // Error indicator
    }
  }, []);

  // Measure throughput (approximate)
  const measureThroughput = useCallback(async (): Promise<number> => {
    const testData = new Array(1000).fill('x').join(''); // 1KB test data
    const start = performance.now();

    try {
      const response = await fetch('/api/echo', {
        method: 'POST',
        body: testData,
        headers: {
          'Content-Type': 'text/plain',
        },
      });

      const end = performance.now();
      const duration = end - start;

      if (response.ok) {
        const bytesPerSecond = (testData.length * 1000) / duration;
        return bytesPerSecond;
      }

      return 0;
    } catch (error) {
      return 0;
    }
  }, []);

  // Update connection metrics
  const updateMetrics = useCallback(async () => {
    const metrics = metricsRef.current;

    // Measure latency
    const latency = await measureLatency();

    if (latency > 0) {
      metrics.latencyHistory.push(latency);

      if (metrics.latencyHistory.length > 10) {
        metrics.latencyHistory.shift();
      }
    } else {
      metrics.errorCount++;
    }

    // Measure throughput
    const throughput = await measureThroughput();

    if (throughput > 0) {
      metrics.throughputHistory.push(throughput);

      if (metrics.throughputHistory.length > 5) {
        metrics.throughputHistory.shift();
      }
    }

    metrics.totalRequests++;

    // Calculate averages
    const avgLatency =
      metrics.latencyHistory.length > 0
        ? metrics.latencyHistory.reduce((a, b) => a + b, 0) / metrics.latencyHistory.length
        : 0;

    const avgThroughput =
      metrics.throughputHistory.length > 0
        ? metrics.throughputHistory.reduce((a, b) => a + b, 0) / metrics.throughputHistory.length
        : 0;

    const errorRate = metrics.totalRequests > 0 ? (metrics.errorCount / metrics.totalRequests) * 100 : 0;

    const connectionStability = Math.max(0, 100 - metrics.connectionDrops * 10);

    // Calculate quality score (0-100)
    const latencyScore = Math.max(0, 100 - avgLatency / 10); // 1000ms = 0 score
    const throughputScore = Math.min(100, avgThroughput / 1000); // 100KB/s = 100 score
    const errorScore = Math.max(0, 100 - errorRate * 2);
    const stabilityScore = connectionStability;

    const qualityScore = (latencyScore + throughputScore + errorScore + stabilityScore) / 4;

    // Determine status
    let status: ConnectionQualityState['status'];

    if (qualityScore >= 90) {
      status = 'excellent';
    } else if (qualityScore >= 75) {
      status = 'good';
    } else if (qualityScore >= 50) {
      status = 'fair';
    } else if (qualityScore >= 25) {
      status = 'poor';
    } else {
      status = 'disconnected';
    }

    // Generate recommendations
    const recommendations: string[] = [];

    if (avgLatency > 500) {
      recommendations.push('High latency detected. Check network connection.');
    }

    if (avgThroughput < 1000) {
      recommendations.push('Low throughput. Consider switching to a faster connection.');
    }

    if (errorRate > 10) {
      recommendations.push('High error rate. Network may be unstable.');
    }

    if (connectionStability < 80) {
      recommendations.push('Connection instability detected. Try reconnecting.');
    }

    setConnectionState({
      metrics: {
        latency: avgLatency,
        throughput: avgThroughput,
        errorRate,
        connectionStability,
        qualityScore,
      },
      status,
      recommendations,
      lastUpdated: new Date(),
    });
  }, [measureLatency, measureThroughput]);

  // Record connection error
  const recordError = useCallback(() => {
    metricsRef.current.errorCount++;
    metricsRef.current.totalRequests++;
  }, []);

  // Record connection drop
  const recordConnectionDrop = useCallback(() => {
    metricsRef.current.connectionDrops++;
  }, []);

  // Record successful request
  const recordSuccess = useCallback((responseTime?: number) => {
    metricsRef.current.totalRequests++;

    if (responseTime) {
      metricsRef.current.latencyHistory.push(responseTime);

      if (metricsRef.current.latencyHistory.length > 10) {
        metricsRef.current.latencyHistory.shift();
      }
    }
  }, []);

  // Start quality monitoring
  const startMonitoring = useCallback(() => {
    if (qualityCheckInterval.current) {
      clearInterval(qualityCheckInterval.current);
    }

    qualityCheckInterval.current = setInterval(updateMetrics, 10000); // Check every 10 seconds
    updateMetrics(); // Initial check
  }, [updateMetrics]);

  // Stop quality monitoring
  const stopMonitoring = useCallback(() => {
    if (qualityCheckInterval.current) {
      clearInterval(qualityCheckInterval.current);
      qualityCheckInterval.current = null;
    }
  }, []);

  // Reset metrics
  const resetMetrics = useCallback(() => {
    metricsRef.current = {
      latencyHistory: [],
      throughputHistory: [],
      errorCount: 0,
      totalRequests: 0,
      connectionDrops: 0,
      lastConnectionTime: Date.now(),
    };

    setConnectionState({
      metrics: {
        latency: 0,
        throughput: 0,
        errorRate: 0,
        connectionStability: 100,
        qualityScore: 100,
      },
      status: 'excellent',
      recommendations: [],
      lastUpdated: new Date(),
    });
  }, []);

  // Auto-start monitoring on mount
  useEffect(() => {
    startMonitoring();

    return () => {
      stopMonitoring();
    };
  }, [startMonitoring, stopMonitoring]);

  return {
    ...connectionState,
    recordError,
    recordConnectionDrop,
    recordSuccess,
    startMonitoring,
    stopMonitoring,
    resetMetrics,
  };
}
