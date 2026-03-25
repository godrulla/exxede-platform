import React from 'react';
import { getPerformanceMonitor } from './performance-monitor';

// Performance optimization utilities
export class PerformanceOptimizer {
  private static instance: PerformanceOptimizer;
  private imageCache = new Map<string, HTMLImageElement>();
  private scriptCache = new Map<string, Promise<any>>();
  private observerCache = new Map<string, IntersectionObserver>();

  static getInstance(): PerformanceOptimizer {
    if (!PerformanceOptimizer.instance) {
      PerformanceOptimizer.instance = new PerformanceOptimizer();
    }

    return PerformanceOptimizer.instance;
  }

  // Lazy loading utilities
  createIntersectionObserver(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ): IntersectionObserver {
    const key = JSON.stringify(options);

    if (!this.observerCache.has(key)) {
      this.observerCache.set(key, new IntersectionObserver(callback, options));
    }

    return this.observerCache.get(key)!;
  }

  // Image optimization
  async preloadImage(src: string): Promise<HTMLImageElement> {
    if (this.imageCache.has(src)) {
      return this.imageCache.get(src)!;
    }

    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => {
        this.imageCache.set(src, img);
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  // Script loading optimization
  async loadScript(src: string): Promise<void> {
    if (this.scriptCache.has(src)) {
      return this.scriptCache.get(src)!;
    }

    const promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = reject;
      document.head.appendChild(script);
    });

    this.scriptCache.set(src, promise);

    return promise;
  }

  // Memory optimization
  clearImageCache(): void {
    this.imageCache.clear();
  }

  clearScriptCache(): void {
    this.scriptCache.clear();
  }

  // Component performance tracking
  trackComponentRender(componentName: string, renderTime: number): void {
    const monitor = getPerformanceMonitor();

    // Track component render performance
    console.debug(`Component ${componentName} rendered in ${renderTime}ms`);
  }

  // Bundle size optimization
  async loadChunk(chunkId: string): Promise<any> {
    const startTime = performance.now();

    try {
      const chunk = await import(/* @vite-ignore */ chunkId);
      const loadTime = performance.now() - startTime;
      console.debug(`Chunk ${chunkId} loaded in ${loadTime}ms`);

      return chunk;
    } catch (error) {
      console.error(`Failed to load chunk ${chunkId}:`, error);
      throw error;
    }
  }
}

// React performance hooks
export function usePerformanceMonitor(componentName: string) {
  const startTime = performance.now();

  React.useEffect(() => {
    const endTime = performance.now();
    const renderTime = endTime - startTime;
    PerformanceOptimizer.getInstance().trackComponentRender(componentName, renderTime);
  }, [componentName, startTime]);
}

// Web Workers utilities
export class WebWorkerManager {
  private workers = new Map<string, Worker>();

  createWorker(name: string, script: string): Worker {
    if (this.workers.has(name)) {
      return this.workers.get(name)!;
    }

    const blob = new Blob([script], { type: 'application/javascript' });
    const worker = new Worker(URL.createObjectURL(blob));
    this.workers.set(name, worker);

    return worker;
  }

  terminateWorker(name: string): void {
    const worker = this.workers.get(name);

    if (worker) {
      worker.terminate();
      this.workers.delete(name);
    }
  }

  terminateAllWorkers(): void {
    this.workers.forEach((worker, name) => {
      worker.terminate();
    });
    this.workers.clear();
  }
}

// Debouncing and throttling utilities
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number,
  immediate?: boolean,
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;

      if (!immediate) {
        func(...args);
      }
    };

    const callNow = immediate && !timeout;

    if (timeout) {
      clearTimeout(timeout);
    }

    timeout = setTimeout(later, wait);

    if (callNow) {
      func(...args);
    }
  };
}

export function throttle<T extends (...args: any[]) => any>(func: T, limit: number): (...args: Parameters<T>) => void {
  let inThrottle: boolean;

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// Memory leak detection
export class MemoryLeakDetector {
  private static instance: MemoryLeakDetector;
  private checkInterval: NodeJS.Timeout | null = null;
  private memoryHistory: Array<{ timestamp: number; usage: number }> = [];

  static getInstance(): MemoryLeakDetector {
    if (!MemoryLeakDetector.instance) {
      MemoryLeakDetector.instance = new MemoryLeakDetector();
    }

    return MemoryLeakDetector.instance;
  }

  startMonitoring(intervalMs: number = 30000): void {
    if (this.checkInterval) {
      return;
    }

    this.checkInterval = setInterval(() => {
      this.checkMemoryUsage();
    }, intervalMs);
  }

  stopMonitoring(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  private checkMemoryUsage(): void {
    if (!('memory' in performance)) {
      return;
    }

    const memory = (performance as any).memory;
    const usage = memory.usedJSHeapSize;
    const timestamp = Date.now();

    this.memoryHistory.push({ timestamp, usage });

    // Keep only last 10 minutes of data
    const tenMinutesAgo = timestamp - 10 * 60 * 1000;
    this.memoryHistory = this.memoryHistory.filter((entry) => entry.timestamp > tenMinutesAgo);

    // Detect potential memory leaks
    if (this.memoryHistory.length > 10) {
      const trend = this.calculateMemoryTrend();

      if (trend > 1000000) {
        // 1MB/minute increase
        console.warn('Potential memory leak detected:', {
          trend: `${(trend / 1000000).toFixed(2)}MB/min`,
          currentUsage: `${(usage / 1000000).toFixed(2)}MB`,
          history: this.memoryHistory.slice(-5),
        });
      }
    }
  }

  private calculateMemoryTrend(): number {
    if (this.memoryHistory.length < 2) {
      return 0;
    }

    const recent = this.memoryHistory.slice(-5);
    const oldest = recent[0];
    const newest = recent[recent.length - 1];

    const timeDiff = newest.timestamp - oldest.timestamp;
    const usageDiff = newest.usage - oldest.usage;

    return (usageDiff / timeDiff) * 60000; // bytes per minute
  }

  getMemoryReport(): {
    current: number;
    trend: number;
    history: Array<{ timestamp: number; usage: number }>;
  } {
    return {
      current: this.memoryHistory.length > 0 ? this.memoryHistory[this.memoryHistory.length - 1].usage : 0,
      trend: this.calculateMemoryTrend(),
      history: [...this.memoryHistory],
    };
  }
}

// Resource loading strategies
export class ResourceLoader {
  private static instance: ResourceLoader;

  static getInstance(): ResourceLoader {
    if (!ResourceLoader.instance) {
      ResourceLoader.instance = new ResourceLoader();
    }

    return ResourceLoader.instance;
  }

  // Preload critical resources
  async preloadCriticalResources(resources: string[]): Promise<void> {
    const promises = resources.map((resource) => {
      if (resource.endsWith('.js')) {
        return this.preloadScript(resource);
      } else if (resource.endsWith('.css')) {
        return this.preloadStylesheet(resource);
      } else if (resource.match(/\.(png|jpg|jpeg|gif|svg|webp)$/)) {
        return this.preloadImage(resource);
      }

      return Promise.resolve();
    });

    await Promise.all(promises);
  }

  private preloadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'script';
      link.href = src;
      link.onload = () => resolve();
      link.onerror = reject;
      document.head.appendChild(link);
    });
  }

  private preloadStylesheet(href: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'style';
      link.href = href;
      link.onload = () => resolve();
      link.onerror = reject;
      document.head.appendChild(link);
    });
  }

  private preloadImage(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = src;
      link.onload = () => resolve();
      link.onerror = reject;
      document.head.appendChild(link);
    });
  }

  // Lazy load non-critical resources
  lazyLoadModule(moduleId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = moduleId;
      script.async = true;
      script.onload = () => resolve(window);
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
}

// Performance timing utilities
export class PerformanceTimer {
  private timers = new Map<string, number>();

  start(name: string): void {
    this.timers.set(name, performance.now());
  }

  end(name: string): number {
    const startTime = this.timers.get(name);

    if (!startTime) {
      console.warn(`Timer ${name} was not started`);
      return 0;
    }

    const endTime = performance.now();
    const duration = endTime - startTime;
    this.timers.delete(name);

    return duration;
  }

  measure(name: string, fn: () => any): any {
    this.start(name);

    try {
      const result = fn();
      const duration = this.end(name);
      console.debug(`${name} took ${duration.toFixed(2)}ms`);

      return result;
    } catch (error) {
      this.end(name);
      throw error;
    }
  }

  async measureAsync(name: string, fn: () => Promise<any>): Promise<any> {
    this.start(name);

    try {
      const result = await fn();
      const duration = this.end(name);
      console.debug(`${name} took ${duration.toFixed(2)}ms`);

      return result;
    } catch (error) {
      this.end(name);
      throw error;
    }
  }
}

// Initialize performance utilities
export function initializePerformanceUtils(): void {
  // Start memory leak detection
  MemoryLeakDetector.getInstance().startMonitoring();

  // Initialize performance optimizer
  PerformanceOptimizer.getInstance();

  // Initialize resource loader
  ResourceLoader.getInstance();
}

// Cleanup performance utilities
export function cleanupPerformanceUtils(): void {
  MemoryLeakDetector.getInstance().stopMonitoring();
  PerformanceOptimizer.getInstance().clearImageCache();
  PerformanceOptimizer.getInstance().clearScriptCache();
}
