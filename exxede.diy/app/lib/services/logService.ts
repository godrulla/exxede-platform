// Log Service for Exxede.diy
import {
  logStore,
  addLog,
  logDebug,
  logInfo,
  logWarn,
  logError as logStoreError,
  logSystem,
  logAI,
  logContainer,
  logUser,
  logNetwork,
  logSecurity,
  type LogEntry,
} from '~/lib/stores/logs';

// Export log functions for easy use across the app
export { logDebug, logInfo, logWarn, logSystem, logAI, logContainer, logUser, logNetwork, logSecurity, type LogEntry };

// Export logError with alias to avoid naming conflict
export const logError = logStoreError;

export class LogService {
  private static instance: LogService;

  private constructor() {}

  static getInstance(): LogService {
    if (!LogService.instance) {
      LogService.instance = new LogService();
    }

    return LogService.instance;
  }

  // Structured logging with context
  log(level: LogEntry['level'], category: LogEntry['category'], message: string, context?: any, source?: string): void {
    addLog(level, category, message, context, source);
  }

  // Performance logging
  logPerformance(operation: string, duration: number, context?: any): void {
    logDebug('system', `⏱️ ${operation}: ${duration}ms`, { duration, ...context });
  }

  // User action logging
  logUserAction(action: string, details?: any): void {
    logUser(`👤 User action: ${action}`, details);
  }

  // AI interaction logging
  logAIInteraction(provider: string, model: string, tokens?: number, context?: any): void {
    logAI(`🤖 AI interaction: ${provider}/${model}`, { tokens, ...context });
  }

  // Container operation logging
  logContainerOperation(operation: string, containerId?: string, context?: any): void {
    logContainer(`📦 Container ${operation}`, { containerId, ...context });
  }

  // Network request logging
  logNetworkRequest(url: string, method: string, status: number, duration?: number): void {
    const level = status >= 400 ? 'error' : status >= 300 ? 'warn' : 'debug';
    const message = `🌐 ${method} ${url} - ${status}`;
    addLog(level, 'network', message, { url, method, status, duration });
  }

  // Security event logging
  logSecurityEvent(event: string, details?: any): void {
    logSecurity(`🔒 Security event: ${event}`, details);
  }

  // Error logging with stack trace
  logException(error: Error, context?: any, category: LogEntry['category'] = 'system'): void {
    logError(category, `❌ Exception: ${error.message}`, {
      stack: error.stack,
      name: error.name,
      ...context,
    });
  }

  // Create a timer for performance measurement
  createTimer(operation: string) {
    const start = performance.now();
    return {
      end: (context?: any) => {
        const duration = performance.now() - start;
        this.logPerformance(operation, duration, context);

        return duration;
      },
    };
  }

  // Create a logger with context
  createContextLogger(defaultContext: any) {
    return {
      debug: (message: string, context?: any) => logDebug('system', message, { ...defaultContext, ...context }),
      info: (message: string, context?: any) => logInfo('system', message, { ...defaultContext, ...context }),
      warn: (message: string, context?: any) => logWarn('system', message, { ...defaultContext, ...context }),
      error: (message: string, context?: any) => logError('system', message, { ...defaultContext, ...context }),
    };
  }

  // Batch logging for performance
  logBatch(
    entries: Array<{
      level: LogEntry['level'];
      category: LogEntry['category'];
      message: string;
      data?: any;
      source?: string;
    }>,
  ): void {
    entries.forEach((entry) => {
      addLog(entry.level, entry.category, entry.message, entry.data, entry.source);
    });
  }

  // Get current log state
  getCurrentState() {
    return logStore.get();
  }

  // Search logs
  searchLogs(query: string): LogEntry[] {
    const state = logStore.get();
    const searchTerm = query.toLowerCase();

    return state.entries.filter((entry) => {
      return (
        entry.message.toLowerCase().includes(searchTerm) ||
        entry.source?.toLowerCase().includes(searchTerm) ||
        JSON.stringify(entry.data || {})
          .toLowerCase()
          .includes(searchTerm)
      );
    });
  }

  // Get logs by category
  getLogsByCategory(category: LogEntry['category']): LogEntry[] {
    const state = logStore.get();
    return state.entries.filter((entry) => entry.category === category);
  }

  // Get logs by level
  getLogsByLevel(level: LogEntry['level']): LogEntry[] {
    const state = logStore.get();
    return state.entries.filter((entry) => entry.level === level);
  }

  // Get recent logs
  getRecentLogs(count: number = 50): LogEntry[] {
    const state = logStore.get();
    return state.entries.slice(-count);
  }

  // Get error logs only
  getErrorLogs(): LogEntry[] {
    return this.getLogsByLevel('error');
  }

  // Get performance logs
  getPerformanceLogs(): LogEntry[] {
    const state = logStore.get();
    return state.entries.filter((entry) => entry.message.includes('⏱️') || entry.data?.duration !== undefined);
  }

  // Export logs
  exportLogs(format: 'json' | 'csv' | 'txt' = 'json'): string {
    const state = logStore.get();

    switch (format) {
      case 'json':
        return JSON.stringify(state.entries, null, 2);

      case 'csv':
        const headers = 'timestamp,level,category,message,source,data\n';
        const rows = state.entries
          .map((entry) => {
            const data = entry.data ? JSON.stringify(entry.data).replace(/"/g, '""') : '';
            return `"${entry.timestamp.toISOString()}","${entry.level}","${entry.category}","${entry.message.replace(/"/g, '""')}","${entry.source || ''}","${data}"`;
          })
          .join('\n');
        return headers + rows;

      case 'txt':
        return state.entries
          .map((entry) => {
            const timestamp = entry.timestamp.toISOString();
            const data = entry.data ? ` | ${JSON.stringify(entry.data)}` : '';

            return `[${timestamp}] ${entry.level.toUpperCase()} [${entry.category}] ${entry.message}${data}`;
          })
          .join('\n');

      default:
        return JSON.stringify(state.entries, null, 2);
    }
  }

  // Clear old logs (keep only recent N entries)
  clearOldLogs(keepCount: number = 1000): void {
    const state = logStore.get();

    if (state.entries.length > keepCount) {
      const newEntries = state.entries.slice(-keepCount);
      logStore.set({
        ...state,
        entries: newEntries,
      });
    }
  }

  // Initialize log service
  initialize(): void {
    // Log service initialization
    logSystem('LogService initialized');

    // Set up periodic cleanup
    if (typeof window !== 'undefined') {
      // Clear old logs every hour
      setInterval(
        () => {
          this.clearOldLogs();
        },
        60 * 60 * 1000,
      );
    }
  }
}

// Export singleton instance
export const logService = LogService.getInstance();
