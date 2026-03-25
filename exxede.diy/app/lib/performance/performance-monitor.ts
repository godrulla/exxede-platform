import { atom } from 'nanostores';

export interface PerformanceMetrics {
  // Core Web Vitals
  fcp: number; // First Contentful Paint
  lcp: number; // Largest Contentful Paint
  fid: number; // First Input Delay
  cls: number; // Cumulative Layout Shift
  inp: number; // Interaction to Next Paint
  ttfb: number; // Time to First Byte

  // Custom Metrics
  domLoad: number;
  windowLoad: number;

  // Memory Usage
  memoryUsage: {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  };

  // Navigation Timing
  navigationTiming: {
    domContentLoaded: number;
    loadComplete: number;
    ttfb: number;
    domInteractive: number;
    domComplete: number;
  };

  // Resource Timing
  resourceTiming: Array<{
    name: string;
    duration: number;
    size: number;
    type: string;
  }>;

  // Application Specific
  chatResponseTime: number[];
  fileOperationTime: number[];
  aiProviderLatency: { [provider: string]: number[] };
  webContainerBootTime: number;

  // Error Tracking
  errorRate: number;
  errorCount: number;
  lastErrors: Array<{
    message: string;
    stack: string;
    timestamp: Date;
    url: string;
  }>;
}

export interface PerformanceThresholds {
  fcp: { good: number; poor: number };
  lcp: { good: number; poor: number };
  fid: { good: number; poor: number };
  cls: { good: number; poor: number };
  inp: { good: number; poor: number };
  ttfb: { good: number; poor: number };
}

export interface PerformanceRecommendation {
  id: string;
  type: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  effort: 'low' | 'medium' | 'high';
  category: 'loading' | 'interactivity' | 'memory' | 'network' | 'accessibility';
  action: string;
  resources?: string[];
}

// Performance thresholds based on Core Web Vitals
const DEFAULT_THRESHOLDS: PerformanceThresholds = {
  fcp: { good: 1800, poor: 3000 },
  lcp: { good: 2500, poor: 4000 },
  fid: { good: 100, poor: 300 },
  cls: { good: 0.1, poor: 0.25 },
  inp: { good: 200, poor: 500 },
  ttfb: { good: 800, poor: 1800 },
};

// Performance metrics store
export const performanceStore = atom<PerformanceMetrics>({
  fcp: 0,
  lcp: 0,
  fid: 0,
  cls: 0,
  inp: 0,
  ttfb: 0,
  domLoad: 0,
  windowLoad: 0,
  memoryUsage: {
    usedJSHeapSize: 0,
    totalJSHeapSize: 0,
    jsHeapSizeLimit: 0,
  },
  navigationTiming: {
    domContentLoaded: 0,
    loadComplete: 0,
    ttfb: 0,
    domInteractive: 0,
    domComplete: 0,
  },
  resourceTiming: [],
  chatResponseTime: [],
  fileOperationTime: [],
  aiProviderLatency: {},
  webContainerBootTime: 0,
  errorRate: 0,
  errorCount: 0,
  lastErrors: [],
});

// Performance monitoring class
export class PerformanceMonitor {
  private observer: PerformanceObserver | null = null;
  private metrics: PerformanceMetrics;
  private thresholds: PerformanceThresholds;
  private isInitialized = false;

  constructor(customThresholds?: Partial<PerformanceThresholds>) {
    this.metrics = performanceStore.get();
    this.thresholds = { ...DEFAULT_THRESHOLDS, ...customThresholds };
    this.initialize();
  }

  private initialize() {
    if (typeof window === 'undefined' || this.isInitialized) {
      return;
    }

    this.isInitialized = true;

    // Initialize Core Web Vitals tracking
    this.initializeCoreWebVitals();

    // Initialize navigation timing
    this.initializeNavigationTiming();

    // Initialize resource timing
    this.initializeResourceTiming();

    // Initialize memory monitoring
    this.initializeMemoryMonitoring();

    // Initialize error tracking
    this.initializeErrorTracking();

    // Start periodic monitoring
    this.startPeriodicMonitoring();
  }

  private initializeCoreWebVitals() {
    if (!('PerformanceObserver' in window)) {
      return;
    }

    try {
      // First Contentful Paint
      const fcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fcpEntry = entries.find((entry) => entry.name === 'first-contentful-paint');

        if (fcpEntry) {
          this.updateMetric('fcp', fcpEntry.startTime);
        }
      });
      fcpObserver.observe({ entryTypes: ['paint'] });

      // Largest Contentful Paint
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];

        if (lastEntry) {
          this.updateMetric('lcp', lastEntry.startTime);
        }
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

      // First Input Delay
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (entry.name === 'first-input') {
            this.updateMetric('fid', entry.processingStart - entry.startTime);
          }
        });
      });
      fidObserver.observe({ entryTypes: ['first-input'] });

      // Cumulative Layout Shift
      const clsObserver = new PerformanceObserver((list) => {
        let clsValue = 0;
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        });
        this.updateMetric('cls', clsValue);
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });
    } catch (error) {
      console.warn('Performance monitoring initialization failed:', error);
    }
  }

  private initializeNavigationTiming() {
    if (!performance.timing) {
      return;
    }

    const timing = performance.timing;

    this.updateMetric('navigationTiming', {
      domContentLoaded: timing.domContentLoadedEventEnd - timing.navigationStart,
      loadComplete: timing.loadEventEnd - timing.navigationStart,
      ttfb: timing.responseStart - timing.navigationStart,
      domInteractive: timing.domInteractive - timing.navigationStart,
      domComplete: timing.domComplete - timing.navigationStart,
    });

    this.updateMetric('ttfb', timing.responseStart - timing.navigationStart);
  }

  private initializeResourceTiming() {
    if (!performance.getEntriesByType) {
      return;
    }

    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const resourceData = resources.map((resource) => ({
      name: resource.name,
      duration: resource.duration,
      size: resource.transferSize || 0,
      type: this.getResourceType(resource.name),
    }));

    this.updateMetric('resourceTiming', resourceData);
  }

  private initializeMemoryMonitoring() {
    if (!('memory' in performance)) {
      return;
    }

    const memory = (performance as any).memory;
    this.updateMetric('memoryUsage', {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
    });
  }

  private initializeErrorTracking() {
    window.addEventListener('error', (event) => {
      this.trackError({
        message: event.message,
        stack: event.error?.stack || '',
        timestamp: new Date(),
        url: event.filename || '',
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      this.trackError({
        message: event.reason?.message || 'Unhandled promise rejection',
        stack: event.reason?.stack || '',
        timestamp: new Date(),
        url: window.location.href,
      });
    });
  }

  private startPeriodicMonitoring() {
    // Update memory usage every 30 seconds
    setInterval(() => {
      this.updateMemoryUsage();
    }, 30000);

    // Generate performance report every 5 minutes
    setInterval(() => {
      this.generatePerformanceReport();
    }, 300000);
  }

  private updateMemoryUsage() {
    if (!('memory' in performance)) {
      return;
    }

    const memory = (performance as any).memory;
    this.updateMetric('memoryUsage', {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
    });
  }

  private updateMetric(key: keyof PerformanceMetrics, value: any) {
    this.metrics = {
      ...this.metrics,
      [key]: value,
    };
    performanceStore.set(this.metrics);
  }

  private getResourceType(url: string): string {
    if (url.includes('.css')) {
      return 'css';
    }

    if (url.includes('.js')) {
      return 'js';
    }

    if (url.includes('.png') || url.includes('.jpg') || url.includes('.svg')) {
      return 'image';
    }

    if (url.includes('.woff') || url.includes('.ttf')) {
      return 'font';
    }

    return 'other';
  }

  private trackError(error: { message: string; stack: string; timestamp: Date; url: string }) {
    const currentErrors = this.metrics.lastErrors;
    const newErrors = [error, ...currentErrors].slice(0, 10); // Keep last 10 errors

    this.updateMetric('lastErrors', newErrors);
    this.updateMetric('errorCount', this.metrics.errorCount + 1);

    // Calculate error rate (errors per minute)
    const oneMinuteAgo = new Date(Date.now() - 60000);
    const recentErrors = newErrors.filter((e) => e.timestamp > oneMinuteAgo);
    this.updateMetric('errorRate', recentErrors.length);
  }

  // Public methods for tracking custom metrics
  trackChatResponse(responseTime: number) {
    const responses = [...this.metrics.chatResponseTime, responseTime].slice(-100);
    this.updateMetric('chatResponseTime', responses);
  }

  trackFileOperation(operationTime: number) {
    const operations = [...this.metrics.fileOperationTime, operationTime].slice(-100);
    this.updateMetric('fileOperationTime', operations);
  }

  trackAIProvider(provider: string, latency: number) {
    const providerLatency = { ...this.metrics.aiProviderLatency };

    if (!providerLatency[provider]) {
      providerLatency[provider] = [];
    }

    providerLatency[provider] = [...providerLatency[provider], latency].slice(-50);
    this.updateMetric('aiProviderLatency', providerLatency);
  }

  trackWebContainerBoot(bootTime: number) {
    this.updateMetric('webContainerBootTime', bootTime);
  }

  // Generate performance score
  getPerformanceScore(): number {
    const metrics = this.metrics;
    let score = 100;

    // FCP scoring
    if (metrics.fcp > this.thresholds.fcp.poor) {
      score -= 15;
    } else if (metrics.fcp > this.thresholds.fcp.good) {
      score -= 7;
    }

    // LCP scoring
    if (metrics.lcp > this.thresholds.lcp.poor) {
      score -= 20;
    } else if (metrics.lcp > this.thresholds.lcp.good) {
      score -= 10;
    }

    // FID scoring
    if (metrics.fid > this.thresholds.fid.poor) {
      score -= 15;
    } else if (metrics.fid > this.thresholds.fid.good) {
      score -= 7;
    }

    // CLS scoring
    if (metrics.cls > this.thresholds.cls.poor) {
      score -= 20;
    } else if (metrics.cls > this.thresholds.cls.good) {
      score -= 10;
    }

    // Memory usage scoring
    const memoryUsage = metrics.memoryUsage;

    if (memoryUsage.usedJSHeapSize > 0) {
      const memoryRatio = memoryUsage.usedJSHeapSize / memoryUsage.jsHeapSizeLimit;

      if (memoryRatio > 0.9) {
        score -= 15;
      } else if (memoryRatio > 0.7) {
        score -= 7;
      }
    }

    // Error rate scoring
    if (metrics.errorRate > 5) {
      score -= 20;
    } else if (metrics.errorRate > 1) {
      score -= 10;
    }

    return Math.max(0, Math.min(100, score));
  }

  // Generate performance recommendations
  getRecommendations(): PerformanceRecommendation[] {
    const recommendations: PerformanceRecommendation[] = [];
    const metrics = this.metrics;

    // LCP recommendations
    if (metrics.lcp > this.thresholds.lcp.poor) {
      recommendations.push({
        id: 'lcp-optimization',
        type: 'critical',
        title: 'Optimize Largest Contentful Paint',
        description: 'LCP is slower than recommended. This affects user experience.',
        impact: 'high',
        effort: 'medium',
        category: 'loading',
        action: 'Optimize images, reduce server response time, eliminate render-blocking resources',
        resources: ['https://web.dev/lcp/'],
      });
    }

    // FCP recommendations
    if (metrics.fcp > this.thresholds.fcp.poor) {
      recommendations.push({
        id: 'fcp-optimization',
        type: 'warning',
        title: 'Improve First Contentful Paint',
        description: 'FCP could be faster to improve perceived performance.',
        impact: 'medium',
        effort: 'medium',
        category: 'loading',
        action: 'Reduce server response time, eliminate render-blocking resources',
        resources: ['https://web.dev/fcp/'],
      });
    }

    // CLS recommendations
    if (metrics.cls > this.thresholds.cls.poor) {
      recommendations.push({
        id: 'cls-optimization',
        type: 'critical',
        title: 'Reduce Cumulative Layout Shift',
        description: 'High CLS causes visual instability and poor user experience.',
        impact: 'high',
        effort: 'low',
        category: 'loading',
        action: 'Set dimensions for images and videos, avoid dynamic content insertion',
        resources: ['https://web.dev/cls/'],
      });
    }

    // Memory recommendations
    const memoryUsage = metrics.memoryUsage;

    if (memoryUsage.usedJSHeapSize > 0) {
      const memoryRatio = memoryUsage.usedJSHeapSize / memoryUsage.jsHeapSizeLimit;

      if (memoryRatio > 0.8) {
        recommendations.push({
          id: 'memory-optimization',
          type: 'warning',
          title: 'High Memory Usage',
          description: `Memory usage is at ${(memoryRatio * 100).toFixed(1)}% of available heap.`,
          impact: 'medium',
          effort: 'medium',
          category: 'memory',
          action: 'Review for memory leaks, optimize data structures, implement cleanup',
          resources: ['https://developer.mozilla.org/en-US/docs/Web/API/Performance/memory'],
        });
      }
    }

    // Error rate recommendations
    if (metrics.errorRate > 1) {
      recommendations.push({
        id: 'error-rate-optimization',
        type: metrics.errorRate > 5 ? 'critical' : 'warning',
        title: 'High Error Rate',
        description: `${metrics.errorRate} errors per minute detected.`,
        impact: 'high',
        effort: 'high',
        category: 'interactivity',
        action: 'Review recent errors, implement better error handling, add monitoring',
        resources: ['https://web.dev/monitoring/'],
      });
    }

    // Chat response time recommendations
    if (metrics.chatResponseTime.length > 0) {
      const avgResponseTime = metrics.chatResponseTime.reduce((a, b) => a + b, 0) / metrics.chatResponseTime.length;

      if (avgResponseTime > 5000) {
        recommendations.push({
          id: 'chat-performance',
          type: 'warning',
          title: 'Slow Chat Response Time',
          description: `Average chat response time is ${(avgResponseTime / 1000).toFixed(1)}s.`,
          impact: 'medium',
          effort: 'medium',
          category: 'network',
          action: 'Optimize AI provider connections, implement response caching',
        });
      }
    }

    return recommendations;
  }

  // Generate comprehensive performance report
  generatePerformanceReport(): PerformanceReport {
    const score = this.getPerformanceScore();
    const recommendations = this.getRecommendations();

    return {
      timestamp: new Date(),
      score,
      grade: this.getGrade(score),
      metrics: this.metrics,
      recommendations,
      summary: this.generateSummary(score, recommendations),
    };
  }

  private getGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
    if (score >= 90) {
      return 'A';
    }

    if (score >= 80) {
      return 'B';
    }

    if (score >= 70) {
      return 'C';
    }

    if (score >= 60) {
      return 'D';
    }

    return 'F';
  }

  private generateSummary(score: number, recommendations: PerformanceRecommendation[]): string {
    const critical = recommendations.filter((r) => r.type === 'critical').length;
    const warnings = recommendations.filter((r) => r.type === 'warning').length;

    if (score >= 90) {
      return 'Excellent performance! Your application is running optimally.';
    } else if (score >= 80) {
      return `Good performance with ${warnings} area${warnings !== 1 ? 's' : ''} for improvement.`;
    } else if (score >= 70) {
      return `Acceptable performance with ${critical + warnings} optimization${critical + warnings !== 1 ? 's' : ''} needed.`;
    } else {
      return `Poor performance detected. ${critical} critical issue${critical !== 1 ? 's' : ''} require immediate attention.`;
    }
  }
}

export interface PerformanceReport {
  timestamp: Date;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  metrics: PerformanceMetrics;
  recommendations: PerformanceRecommendation[];
  summary: string;
}

// Global performance monitor instance
let performanceMonitor: PerformanceMonitor | null = null;

export function getPerformanceMonitor(): PerformanceMonitor {
  if (!performanceMonitor) {
    performanceMonitor = new PerformanceMonitor();
  }

  return performanceMonitor;
}

// Utility functions
export function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return '0 Bytes';
  }

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms.toFixed(0)}ms`;
  }

  if (ms < 60000) {
    return `${(ms / 1000).toFixed(1)}s`;
  }

  return `${(ms / 60000).toFixed(1)}m`;
}

export function getMetricStatus(
  value: number,
  thresholds: { good: number; poor: number },
): 'good' | 'needs-improvement' | 'poor' {
  if (value <= thresholds.good) {
    return 'good';
  }

  if (value <= thresholds.poor) {
    return 'needs-improvement';
  }

  return 'poor';
}
