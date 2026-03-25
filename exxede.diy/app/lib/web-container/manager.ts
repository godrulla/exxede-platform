import { WebContainer } from '@webcontainer/api';
import type { WebContainerProcess } from '@webcontainer/api';

class WebContainerManager {
  private static instance: WebContainerManager;
  private container: WebContainer | null = null;
  private bootPromise: Promise<WebContainer> | null = null;
  private fileCache: Map<string, { content: string; timestamp: number }> = new Map();
  private processingQueue: Map<string, Promise<any>> = new Map();
  private readonly CACHE_TTL = 5000; // 5 seconds cache TTL
  private readonly MAX_CACHE_SIZE = 100; // Maximum cached files

  private constructor() {}

  private setupSESErrorSuppression(): void {
    // Add comprehensive SES error suppression for WebContainer
    if (typeof window !== 'undefined') {
      // Suppress console errors from SES
      const originalConsoleError = console.error;
      const originalConsoleWarn = console.warn;
      const originalConsoleLog = console.log;

      console.error = function (...args) {
        const firstArg = args[0];

        if (typeof firstArg === 'string' && firstArg.includes('SES_UNCAUGHT_EXCEPTION')) {
          return; // Silently ignore SES exceptions
        }

        originalConsoleError.apply(console, args);
      };

      console.warn = function (...args) {
        const firstArg = args[0];

        if (typeof firstArg === 'string' && firstArg.includes('SES_UNCAUGHT_EXCEPTION')) {
          return; // Silently ignore SES warnings
        }

        originalConsoleWarn.apply(console, args);
      };

      console.log = function (...args) {
        const firstArg = args[0];

        if (typeof firstArg === 'string' && firstArg.includes('SES_UNCAUGHT_EXCEPTION')) {
          return; // Silently ignore SES logs
        }

        originalConsoleLog.apply(console, args);
      };

      // Add global error handler for SES exceptions from WebContainer
      if (window.addEventListener) {
        const handleGlobalError = (event: ErrorEvent) => {
          const error = event.error;
          const message = event.message || '';

          // Check if this is a SES null exception from WebContainer operations
          if (
            error === null ||
            message.includes('SES_UNCAUGHT_EXCEPTION') ||
            event.filename?.includes('lockdown-install.js')
          ) {
            /*
             * These are harmless SES security boundary errors from WebContainer
             * Prevent them from being logged as they don't affect functionality
             */
            event.preventDefault();
            event.stopPropagation();

            return false;
          }

          // Allow other errors to bubble up normally
          return true;
        };

        // Add error handler with low priority (capture phase)
        window.addEventListener('error', handleGlobalError, true);

        // Also handle unhandled promise rejections that might be SES-related
        window.addEventListener('unhandledrejection', (event) => {
          const reason = event.reason;

          if (reason === null || (typeof reason === 'string' && reason.includes('SES_UNCAUGHT_EXCEPTION'))) {
            event.preventDefault();
            return false;
          }

          return true;
        });
      }
    }
  }

  static getInstance(): WebContainerManager {
    if (!WebContainerManager.instance) {
      WebContainerManager.instance = new WebContainerManager();
    }

    return WebContainerManager.instance;
  }

  private async boot(): Promise<WebContainer> {
    if (this.container) {
      return this.container;
    }

    if (this.bootPromise) {
      return this.bootPromise;
    }

    this.bootPromise = (async () => {
      try {
        // Enhanced environment checks for SES compatibility
        if (typeof window === 'undefined') {
          throw new Error('WebContainer can only be booted in a browser environment');
        }

        // Check for SharedArrayBuffer support (required for WebContainer)
        if (typeof SharedArrayBuffer === 'undefined') {
          throw new Error('SharedArrayBuffer is not available. WebContainer requires Cross-Origin isolation.');
        }

        // Add timeout to prevent hanging boot process
        const bootTimeout = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('WebContainer boot timeout after 30 seconds')), 30000);
        });

        console.log('Booting WebContainer (singleton instance)...');

        const bootContainer = WebContainer.boot({
          coep: 'credentialless',
        });

        const container = (await Promise.race([bootContainer, bootTimeout])) as WebContainer;

        // Verify container is properly initialized
        if (!container || typeof container.spawn !== 'function') {
          throw new Error('WebContainer failed to initialize properly');
        }

        // Add SES error suppression for WebContainer internal operations
        this.setupSESErrorSuppression();

        this.container = container;
        console.log('WebContainer booted successfully (singleton instance established)');

        return container;
      } catch (error) {
        this.bootPromise = null;

        const errorMessage = error instanceof Error ? error.message : 'Unknown WebContainer error';
        console.error('WebContainer boot failed:', errorMessage);
        throw new Error(`Failed to boot WebContainer: ${errorMessage}`);
      }
    })();

    return this.bootPromise;
  }

  async getContainer(): Promise<WebContainer> {
    if (this.container) {
      return this.container;
    }

    return await this.boot();
  }

  isInitialized(): boolean {
    return this.container !== null;
  }

  async healthCheck(): Promise<{ healthy: boolean; error?: string }> {
    try {
      if (!this.container) {
        return { healthy: false, error: 'WebContainer not initialized' };
      }

      // Test basic container functionality
      await this.container.fs.readdir('/');

      // Test that spawn function exists and is callable
      if (typeof this.container.spawn !== 'function') {
        throw new Error('Container spawn function not available');
      }

      return { healthy: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown health check error';
      return { healthy: false, error: errorMessage };
    }
  }

  async getStatus(): Promise<{
    initialized: boolean;
    healthy: boolean;
    version: string;
    capabilities: string[];
    error?: string;
  }> {
    try {
      const healthy = await this.healthCheck();

      return {
        initialized: this.isInitialized(),
        healthy: healthy.healthy,
        version: '1.6.1', // WebContainer API version
        capabilities: ['filesystem', 'spawn', 'nodejs', 'npm'],
        error: healthy.error,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown status error';
      return {
        initialized: false,
        healthy: false,
        version: 'unknown',
        capabilities: [],
        error: errorMessage,
      };
    }
  }

  async writeFile(path: string, content: string): Promise<void> {
    try {
      const container = await this.getContainer();

      // Validate inputs to prevent SES security issues
      if (!path || typeof path !== 'string') {
        throw new Error('Invalid file path provided');
      }

      if (typeof content !== 'string') {
        throw new Error('Content must be a string');
      }

      // Check if we're already processing this file
      const processingKey = `write:${path}`;

      if (this.processingQueue.has(processingKey)) {
        return await this.processingQueue.get(processingKey);
      }

      // Create processing promise
      const processPromise = this.performFileWrite(container, path, content);
      this.processingQueue.set(processingKey, processPromise);

      try {
        await processPromise;

        // Update cache
        this.fileCache.set(path, { content, timestamp: Date.now() });
        this.cleanupCache();
      } finally {
        this.processingQueue.delete(processingKey);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown file write error';
      console.error(`Failed to write file ${path}:`, errorMessage);
      throw new Error(`File write failed: ${errorMessage}`);
    }
  }

  private async performFileWrite(container: WebContainer, path: string, content: string): Promise<void> {
    const dir = path.substring(0, path.lastIndexOf('/'));

    if (dir) {
      await container.fs.mkdir(dir, { recursive: true });
    }

    await container.fs.writeFile(path, content);
  }

  async readFile(path: string): Promise<string> {
    try {
      // Validate path to prevent SES security issues
      if (!path || typeof path !== 'string') {
        throw new Error('Invalid file path provided');
      }

      // Check cache first
      const cached = this.fileCache.get(path);

      if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
        return cached.content;
      }

      // Check if we're already processing this file
      const processingKey = `read:${path}`;

      if (this.processingQueue.has(processingKey)) {
        return await this.processingQueue.get(processingKey);
      }

      // Create processing promise
      const processPromise = this.performFileRead(path);
      this.processingQueue.set(processingKey, processPromise);

      try {
        const content = await processPromise;

        // Update cache
        this.fileCache.set(path, { content, timestamp: Date.now() });
        this.cleanupCache();

        return content;
      } finally {
        this.processingQueue.delete(processingKey);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown file read error';
      console.error(`Failed to read file ${path}:`, errorMessage);
      throw new Error(`File read failed: ${errorMessage}`);
    }
  }

  private async performFileRead(path: string): Promise<string> {
    const container = await this.getContainer();
    return await container.fs.readFile(path, 'utf8');
  }

  async spawn(command: string, args: string[] = [], options?: any): Promise<WebContainerProcess> {
    try {
      const container = await this.getContainer();

      // Validate command to prevent SES security issues
      if (!command || typeof command !== 'string') {
        throw new Error('Invalid command provided');
      }

      if (!Array.isArray(args)) {
        throw new Error('Arguments must be an array');
      }

      return await container.spawn(command, args, options);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown spawn error';
      console.error(`Failed to spawn command ${command}:`, errorMessage);
      throw new Error(`Command spawn failed: ${errorMessage}`);
    }
  }

  async generateProject(files: Record<string, string>): Promise<{ success: boolean; error?: string }> {
    try {
      const container = await this.getContainer();

      for (const filePath in files) {
        await this.writeFile(filePath, files[filePath]);
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Reset the WebContainer instance (for debugging duplicate instances)
   * This should only be used in development or when explicitly needed
   */
  async reset(): Promise<void> {
    console.log('Resetting WebContainer instance...');
    this.container = null;
    this.bootPromise = null;
    this.fileCache.clear();
    this.processingQueue.clear();
  }

  /**
   * Clean up cache when it exceeds maximum size
   */
  private cleanupCache(): void {
    if (this.fileCache.size > this.MAX_CACHE_SIZE) {
      // Remove oldest entries
      const entries = Array.from(this.fileCache.entries()).sort((a, b) => a[1].timestamp - b[1].timestamp);

      const toRemove = entries.slice(0, entries.length - this.MAX_CACHE_SIZE);
      toRemove.forEach(([path]) => this.fileCache.delete(path));
    }
  }

  /**
   * Clear file cache
   */
  clearCache(): void {
    this.fileCache.clear();
  }

  /**
   * Get performance statistics
   */
  getPerformanceStats(): {
    cacheSize: number;
    cacheHitRatio: number;
    processingQueueSize: number;
  } {
    return {
      cacheSize: this.fileCache.size,
      cacheHitRatio: 0, // TODO: Implement hit ratio tracking
      processingQueueSize: this.processingQueue.size,
    };
  }

  /**
   * Get debug information about the WebContainer instance
   */
  getDebugInfo(): {
    hasContainer: boolean;
    hasBootPromise: boolean;
    instanceId: string;
    cacheSize: number;
    processingQueueSize: number;
  } {
    return {
      hasContainer: this.container !== null,
      hasBootPromise: this.bootPromise !== null,
      instanceId: this.container ? 'active' : 'inactive',
      cacheSize: this.fileCache.size,
      processingQueueSize: this.processingQueue.size,
    };
  }
}

export const webContainerManager = WebContainerManager.getInstance();
